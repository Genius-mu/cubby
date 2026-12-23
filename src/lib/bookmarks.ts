// Cubby's data layer. Everything lives in the user's real Chrome bookmarks:
//
//   Other bookmarks/
//     Cubby/                  <- root (id saved in storage.local)
//       Dock/                 <- pinned sites shown in the dock
//       Recently deleted/     <- soft-deleted items, purged after 30 days
//       Home/                 <- a "space"
//         Inbox/              <- a "board"
//           link, link…
//
// Plus a built-in "Chrome" space that shows the Bookmarks bar as boards.
// Chrome Sync copies all of this between the user's devices for free.

type Node = chrome.bookmarks.BookmarkTreeNode;

export const ROOT_TITLE = 'Cubby';
export const DOCK_TITLE = 'Dock';
export const TRASH_TITLE = 'Recently deleted';
const TRASH_DAYS = 30;

export type Link = { id: string; title: string; url: string; parentId: string; index: number };
export type Board = { id: string; title: string; links: Link[]; loose?: boolean };
export type Space = { id: string; title: string; kind: 'cubby' | 'chrome' };
export type Roots = { rootId: string; dockId: string; trashId: string; barId: string; otherId: string };
type TrashEntry = { id: string; parentId: string; index: number; at: number };

const local = chrome.storage.local;

// What Cubby keeps in chrome.storage.local (typed, because newer @types/chrome returns "unknown").
type Stored = {
  rootId?: string;
  rootMissing?: boolean;
  trash?: TrashEntry[];
  snapshot?: Snap;
  snapshotAt?: number;
  lastBoardId?: string;
};
async function stored<K extends keyof Stored>(...keys: K[]): Promise<Pick<Stored, K>> {
  return (await local.get(keys)) as Pick<Stored, K>;
}

async function getNode(id: string): Promise<Node | null> {
  try {
    const [n] = await chrome.bookmarks.get(id);
    return n ?? null;
  } catch {
    return null;
  }
}

export async function chromeRoots(): Promise<{ barId: string; otherId: string }> {
  const [tree] = await chrome.bookmarks.getTree();
  const kids = tree.children ?? [];
  const typed = (t: string) => kids.find((k) => (k as Node & { folderType?: string }).folderType === t)?.id;
  return {
    barId: typed('bookmarks-bar') ?? kids[0]?.id ?? '1',
    otherId: typed('other') ?? kids[1]?.id ?? '2',
  };
}

async function ensureChildFolder(parentId: string, title: string): Promise<string> {
  const kids = await chrome.bookmarks.getChildren(parentId);
  const hit = kids.find((k) => !k.url && k.title === title);
  if (hit) return hit.id;
  return (await chrome.bookmarks.create({ parentId, title })).id;
}

/** Thrown when the Cubby folder was deleted and a backup exists, so the user can choose to restore it. */
export class RootMissingError extends Error {
  constructor() {
    super('The Cubby folder is missing. Open a new tab to restore it from the last backup.');
    this.name = 'RootMissingError';
  }
}

/**
 * Finds (or on first run creates) the Cubby folder and its special folders.
 *
 * If the folder was deleted and a backup exists, this does NOT quietly create an empty
 * replacement: that would hide the restore offer and the next daily snapshot would
 * overwrite the good backup (issue #16). It throws RootMissingError instead, and the
 * new tab page offers "Restore" or "Start fresh". Only `startFresh: true` (the user
 * choosing "Start fresh") creates a new folder in that situation.
 */
export async function ensureRoot(opts: { startFresh?: boolean } = {}): Promise<Roots> {
  const { barId, otherId } = await chromeRoots();
  const { rootId: saved, rootMissing, snapshotAt } = await stored('rootId', 'rootMissing', 'snapshotAt');
  let root = saved ? await getNode(saved) : null;

  if (!root) {
    const kids = await chrome.bookmarks.getChildren(otherId);
    root = kids.find((k) => !k.url && k.title === ROOT_TITLE) ?? null;
  }
  let firstRun = false;
  if (!root) {
    // We had a folder before (or were told it was deleted) and there is a backup to restore.
    const lost = !!snapshotAt && (!!rootMissing || !!saved);
    if (lost && !opts.startFresh) {
      await local.set({ rootMissing: true });
      throw new RootMissingError();
    }
    root = await chrome.bookmarks.create({ parentId: otherId, title: ROOT_TITLE });
    firstRun = true;
  }
  const dockId = await ensureChildFolder(root.id, DOCK_TITLE);
  const trashId = await ensureChildFolder(root.id, TRASH_TITLE);
  if (firstRun) {
    const home = await chrome.bookmarks.create({ parentId: root.id, title: 'Home' });
    await chrome.bookmarks.create({ parentId: home.id, title: 'Inbox' });
  }
  await local.set({ rootId: root.id, rootMissing: false });
  return { rootId: root.id, dockId, trashId, barId, otherId };
}

/** True when the Cubby folder is gone and the user hasn't chosen Restore or Start fresh yet. */
export async function isRootMissing(): Promise<boolean> {
  const { rootId, rootMissing } = await stored('rootId', 'rootMissing');
  if (rootMissing) return true;
  return !!rootId && !(await getNode(rootId));
}

export async function getSpaces(r: Roots): Promise<Space[]> {
  const kids = await chrome.bookmarks.getChildren(r.rootId);
  const spaces: Space[] = kids
    .filter((k) => !k.url && k.id !== r.dockId && k.id !== r.trashId)
    .map((k) => ({ id: k.id, title: k.title, kind: 'cubby' }));
  spaces.push({ id: r.barId, title: 'Chrome', kind: 'chrome' });
  return spaces;
}

function toLink(n: Node): Link {
  return { id: n.id, title: n.title || hostOf(n.url!), url: n.url!, parentId: n.parentId!, index: n.index ?? 0 };
}

/** Boards = sub-folders of a space. Loose links in the space become one extra board. */
export async function getBoards(space: Space): Promise<Board[]> {
  const [sub] = await chrome.bookmarks.getSubTree(space.id);
  const kids = sub.children ?? [];
  const boards: Board[] = kids
    .filter((k) => !k.url)
    .map((f) => ({ id: f.id, title: f.title, links: (f.children ?? []).filter((c) => c.url).map(toLink) }));
  const loose = kids.filter((k) => k.url).map(toLink);
  if (loose.length || space.kind === 'chrome') {
    boards.unshift({ id: space.id, title: space.kind === 'chrome' ? 'Bookmarks bar' : 'Unsorted', links: loose, loose: true });
  }
  return boards;
}

export async function getDock(r: Roots): Promise<Link[]> {
  const kids = await chrome.bookmarks.getChildren(r.dockId);
  return kids.filter((k) => k.url).map(toLink);
}

export async function searchAll(q: string): Promise<Link[]> {
  if (!q.trim()) return [];
  const found = await chrome.bookmarks.search(q);
  return found.filter((n) => n.url && !n.url.startsWith('javascript:')).slice(0, 40).map(toLink);
}

// ---------- mutations ----------

export function normalizeUrl(raw: string): string {
  const s = raw.trim();
  if (!s) return s;
  if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return s;
  return 'https://' + s;
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export async function addLink(parentId: string, url: string, title?: string, index?: number) {
  const u = normalizeUrl(url);
  return chrome.bookmarks.create({ parentId, url: u, title: (title || '').trim() || hostOf(u), index });
}

export async function updateLink(id: string, title: string, url: string) {
  return chrome.bookmarks.update(id, { title: title.trim(), url: normalizeUrl(url) });
}

export async function rename(id: string, title: string) {
  return chrome.bookmarks.update(id, { title: title.trim() });
}

export async function createFolder(parentId: string, title: string, index?: number) {
  return chrome.bookmarks.create({ parentId, title: title.trim(), index });
}

/** Moves a node, fixing Chrome's off-by-one when moving down inside the same folder. */
export async function moveTo(id: string, parentId: string, index: number) {
  const n = await getNode(id);
  if (!n) return;
  let i = index;
  if (n.parentId === parentId && n.index !== undefined && i > n.index) i += 1;
  return chrome.bookmarks.move(id, { parentId, index: i });
}

/** Soft delete: move into "Recently deleted" and remember where it came from. Returns an undo function. */
export async function trash(r: Roots, id: string): Promise<() => Promise<void>> {
  const n = await getNode(id);
  if (!n) return async () => {};
  const entry: TrashEntry = { id, parentId: n.parentId!, index: n.index ?? 0, at: Date.now() };
  await chrome.bookmarks.move(id, { parentId: r.trashId });
  const { trash: list = [] } = await stored('trash');
  await local.set({ trash: [...list.filter((e) => e.id !== id), entry] });
  return async () => {
    if (!(await getNode(entry.parentId))) return;
    await chrome.bookmarks.move(id, { parentId: entry.parentId, index: entry.index });
    const { trash: l2 = [] } = await stored('trash');
    await local.set({ trash: l2.filter((e) => e.id !== id) });
  };
}

/** Permanently removes items that have sat in "Recently deleted" for 30+ days. */
export async function purgeTrash() {
  if (await isRootMissing()) return;
  const r = await ensureRoot();
  const { trash: list = [] } = await stored('trash');
  const cutoff = Date.now() - TRASH_DAYS * 86400000;
  const known = new Map(list.map((e) => [e.id, e]));
  const keep: TrashEntry[] = [];
  for (const k of await chrome.bookmarks.getChildren(r.trashId)) {
    const e = known.get(k.id);
    if (e && e.at < cutoff) await chrome.bookmarks.removeTree(k.id);
    else keep.push(e ?? { id: k.id, parentId: r.rootId, index: 0, at: Date.now() });
  }
  await local.set({ trash: keep });
}

// ---------- backups ----------

// `id` is only kept in the local snapshot (not in exported files) so restore can carry board
// colours over: colours are saved by bookmark ID, and restoring creates new IDs.
type Snap = { id?: string; title: string; url?: string; children?: Snap[] };
const strip = (n: Node): Snap => ({ title: n.title, url: n.url, children: n.children?.map(strip) });
const stripWithIds = (n: Node): Snap => ({ id: n.id, title: n.title, url: n.url, children: n.children?.map(stripWithIds) });

/** Saves a copy of the whole Cubby folder in local storage (taken daily by the background worker). */
export async function snapshot() {
  const { rootId, rootMissing } = await stored('rootId', 'rootMissing');
  // Never back up while the folder is missing: the last good backup must survive (issue #16).
  if (rootMissing || !rootId || !(await getNode(rootId))) return;
  const [sub] = await chrome.bookmarks.getSubTree(rootId);
  await local.set({ snapshot: stripWithIds(sub), snapshotAt: Date.now() });
}

/** Recreates a snapshot under parentId. Records old ID -> new ID in `ids` for nodes that had an ID saved. */
async function rebuild(parentId: string, s: Snap, ids: Map<string, string>) {
  const made = await chrome.bookmarks.create({ parentId, title: s.title, url: s.url });
  if (s.id) ids.set(s.id, made.id);
  for (const c of s.children ?? []) await rebuild(made.id, c, ids);
  return made.id;
}

/** Copies each board colour from its old bookmark ID to the ID it got when restored. */
async function carryColours(ids: Map<string, string>) {
  const { colors } = (await chrome.storage.sync.get('colors')) as { colors?: Record<string, string> };
  if (!colors) return;
  const next = { ...colors };
  let changed = false;
  for (const [oldId, newId] of ids) {
    if (colors[oldId]) {
      next[newId] = colors[oldId];
      changed = true;
    }
  }
  if (changed) await chrome.storage.sync.set({ colors: next });
}

/** Recreates the Cubby folder from the last snapshot (used if someone deletes it by accident). */
export async function restoreSnapshot(): Promise<boolean> {
  const { snapshot: snap } = await stored('snapshot');
  if (!snap) return false;
  const { otherId } = await chromeRoots();
  const ids = new Map<string, string>();
  const id = await rebuild(otherId, snap, ids);
  await local.set({ rootId: id, rootMissing: false, trash: [] });
  await carryColours(ids);
  return true;
}

export async function exportBackup(): Promise<string> {
  const { rootId } = await stored('rootId');
  if (!rootId) throw new Error('Cubby folder not found');
  const [sub] = await chrome.bookmarks.getSubTree(rootId);
  return JSON.stringify({ app: 'Cubby', exportedAt: new Date().toISOString(), data: strip(sub) }, null, 2);
}

export function faviconUrl(pageUrl: string, size = 32) {
  const u = new URL(chrome.runtime.getURL('/_favicon/'));
  u.searchParams.set('pageUrl', pageUrl);
  u.searchParams.set('size', String(size));
  return u.toString();
}

/** Saves a link to the board the user last saved to (falls back to Home/Inbox). */
export async function quickSave(url: string, title: string): Promise<string> {
  const r = await ensureRoot();
  const { lastBoardId } = await stored('lastBoardId');
  let target = lastBoardId && (await getNode(lastBoardId)) ? lastBoardId : '';
  if (!target || (await isInside(target, r.trashId))) {
    const home = await ensureChildFolder(r.rootId, 'Home');
    target = await ensureChildFolder(home, 'Inbox');
  }
  await addLink(target, url, title);
  const n = await getNode(target);
  return n?.title ?? 'Inbox';
}

async function isInside(id: string, ancestorId: string): Promise<boolean> {
  let cur = await getNode(id);
  while (cur?.parentId) {
    if (cur.parentId === ancestorId) return true;
    cur = await getNode(cur.parentId);
  }
  return false;
}
