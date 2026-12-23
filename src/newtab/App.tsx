import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import * as B from '../lib/bookmarks';
import type { Board as BoardT, Link, Roots, Space } from '../lib/bookmarks';
import { ACCENTS, accentFor, isLowEnd, loadSettings, saveSettings, type Settings, DEFAULTS } from '../lib/settings';
import { Board, Dialog, Dock, DRAG_LINK, Menu, Scene, SearchPalette, type Field, type MenuItem } from './components';
import * as I from './icons';

type Toast = { text: string; undo?: () => Promise<void> } | null;
const TOAST_MS = 6000;
const TOAST_MIN_RESUME_MS = 2000;
type DialogState = { title: string; fields: Field[]; submit: string; onSubmit: (v: Record<string, string>) => Promise<unknown> | void } | null;
type MenuState = { x: number; y: number; items: MenuItem[] } | null;

function greeting(d: Date) {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function firstUrl(dt: DataTransfer): string {
  const list = dt.getData('text/uri-list') || dt.getData('text/plain');
  return list.split(/\r?\n/).find((l) => l && !l.startsWith('#'))?.trim() ?? '';
}

export function App() {
  const [roots, setRoots] = useState<Roots | null>(null);
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [spaceId, setSpaceId] = useState<string>('');
  const [boards, setBoards] = useState<BoardT[]>([]);
  const [dock, setDock] = useState<Link[]>([]);
  const [colors, setColors] = useState<Record<string, string>>({});
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [lowBattery, setLowBattery] = useState(false);
  const [now, setNow] = useState(new Date());
  const [toast, setToast] = useState<Toast>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [menu, setMenu] = useState<MenuState>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [restoreAt, setRestoreAt] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const toastTimer = useRef<number | undefined>(undefined);
  const toastLeft = useRef(0);
  const toastStarted = useRef(0);
  const toastHold = useRef({ hover: false, focus: false });

  const space = spaces.find((s) => s.id === spaceId) ?? spaces[0];

  // Sliding highlight behind the active space tab.
  const spacesRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const nav = spacesRef.current;
    if (!nav) return;
    const measure = () => {
      const on = nav.querySelector<HTMLElement>('.space.on');
      const next = on ? { x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight } : null;
      setPill((p) => (p && next && p.x === next.x && p.y === next.y && p.w === next.w && p.h === next.h ? p : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    return () => ro.disconnect();
  }, [spaces, space?.id]);

  // ---- loading ----
  const load = useCallback(async (r?: Roots | null, wantSpace?: string) => {
    const rr = r ?? roots;
    if (!rr) return;
    const sp = await B.getSpaces(rr);
    setSpaces(sp);
    const sid = wantSpace ?? spaceId;
    const cur = sp.find((s) => s.id === sid) ?? sp[0];
    setSpaceId(cur.id);
    const [bs, dk] = await Promise.all([B.getBoards(cur), B.getDock(rr)]);
    setBoards(bs);
    setDock(dk);
    setReady(true);
  }, [roots, spaceId]);

  // Shows the "Restore your boards?" banner instead of the boards.
  const showRestore = useCallback(async () => {
    const { snapshotAt } = (await chrome.storage.local.get('snapshotAt')) as { snapshotAt?: number };
    setRoots(null);
    setSpaces([]);
    setBoards([]);
    setDock([]);
    setRestoreAt(snapshotAt ?? Date.now());
    setReady(true);
  }, []);

  const boot = useCallback(async (opts: { startFresh?: boolean } = {}) => {
    const st = (await chrome.storage.local.get(['activeSpace', 'collapsed'])) as {
      activeSpace?: string;
      collapsed?: Record<string, boolean>;
    };
    setCollapsed(st.collapsed ?? {});
    let r: Roots;
    try {
      r = await B.ensureRoot(opts);
    } catch (e) {
      // Folder deleted and a backup exists: let the user choose Restore or Start fresh.
      if (e instanceof B.RootMissingError) return showRestore();
      throw e;
    }
    setRestoreAt(null);
    setRoots(r);
    await load(r, st.activeSpace);
  }, [load, showRestore]);

  useEffect(() => {
    boot();
    loadSettings().then(setSettings);
    chrome.storage.sync.get('colors').then(({ colors: c }) => setColors((c as Record<string, string> | undefined) ?? {}));
    const tick = window.setInterval(() => setNow(new Date()), 30000);
    const vis = () => document.documentElement.classList.toggle('hidden-tab', document.hidden);
    document.addEventListener('visibilitychange', vis);
    (navigator as Navigator & { getBattery?: () => Promise<any> }).getBattery?.().then((b) => {
      const upd = () => setLowBattery(!b.charging && b.level <= 0.2);
      upd();
      b.addEventListener('levelchange', upd);
      b.addEventListener('chargingchange', upd);
    });
    return () => {
      clearInterval(tick);
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);

  // Live refresh when bookmarks change anywhere (this tab, other tabs, sync).
  useEffect(() => {
    if (!roots) return;
    let t: number | undefined;
    const refresh = () => {
      clearTimeout(t);
      t = window.setTimeout(async () => {
        // If the Cubby folder itself was deleted while this tab is open, the old IDs no
        // longer exist and loading would throw. Check first, then show the restore banner
        // (or rebuild) instead of leaving a broken page (issue #17).
        if (await B.isRootMissing()) return boot();
        try {
          await load();
        } catch {
          boot();
        }
      }, 120);
    };
    const evs = [chrome.bookmarks.onCreated, chrome.bookmarks.onRemoved, chrome.bookmarks.onChanged, chrome.bookmarks.onMoved, chrome.bookmarks.onChildrenReordered];
    evs.forEach((ev) => ev.addListener(refresh as never));
    return () => evs.forEach((ev) => ev.removeListener(refresh as never));
  }, [roots, load, boot]);

  // Keyboard: Ctrl+K or "/" opens search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest('input, textarea, [contenteditable]');
      if ((e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const selectSpace = (id: string) => {
    setSpaceId(id);
    chrome.storage.local.set({ activeSpace: id });
    load(undefined, id);
  };

  // ---- feedback ----
  // The toast hides after TOAST_MS, but the timer pauses while the toast is hovered or focused
  // so people have time to reach "Undo". On leave it resumes with whatever time was left.
  const startToastTimer = (ms: number) => {
    clearTimeout(toastTimer.current);
    toastLeft.current = ms;
    toastStarted.current = Date.now();
    toastTimer.current = window.setTimeout(() => setToast(null), ms);
  };
  const showToast = (t: Toast) => {
    setToast(t);
    toastHold.current = { hover: false, focus: false };
    startToastTimer(TOAST_MS);
  };
  const holdToast = (why: 'hover' | 'focus', on: boolean) => {
    const wasHeld = toastHold.current.hover || toastHold.current.focus;
    toastHold.current = { ...toastHold.current, [why]: on };
    const held = toastHold.current.hover || toastHold.current.focus;
    if (held && !wasHeld) {
      clearTimeout(toastTimer.current);
      toastLeft.current -= Date.now() - toastStarted.current;
    } else if (!held && wasHeld) {
      startToastTimer(Math.max(toastLeft.current, TOAST_MIN_RESUME_MS));
    }
  };
  const remember = (boardId: string) => chrome.storage.local.set({ lastBoardId: boardId });

  // ---- actions ----
  const ask = (d: NonNullable<DialogState>) => setDialog(d);

  const addSpace = () =>
    ask({
      title: 'New space',
      submit: 'Create space',
      fields: [{ name: 'name', label: 'Name', placeholder: 'e.g. School' }],
      onSubmit: async (v) => {
        const f = await B.createFolder(roots!.rootId, v.name);
        await B.createFolder(f.id, 'Inbox');
        selectSpace(f.id);
      },
    });

  const spaceMenu = (s: Space, e: MouseEvent) => {
    if (s.kind === 'chrome') return;
    e.preventDefault();
    setMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        { label: 'Rename space', onClick: () => ask({ title: 'Rename space', submit: 'Save', fields: [{ name: 'name', label: 'Name', value: s.title }], onSubmit: (v) => B.rename(s.id, v.name) }) },
        {
          label: 'Delete space',
          danger: true,
          onClick: async () => {
            const undo = await B.trash(roots!, s.id);
            selectSpace(spaces.find((x) => x.id !== s.id)?.id ?? '');
            showToast({ text: `Deleted “${s.title}”`, undo: async () => (await undo(), selectSpace(s.id)) });
          },
        },
      ],
    });
  };

  const newBoard = () =>
    ask({
      title: 'New board',
      submit: 'Create board',
      fields: [{ name: 'name', label: 'Name', placeholder: 'e.g. Reading list' }],
      onSubmit: (v) => B.createFolder(space!.id, v.name),
    });

  const addLinkTo = (b: BoardT) =>
    ask({
      title: `Add link to ${b.title}`,
      submit: 'Add link',
      fields: [
        { name: 'url', label: 'Link', placeholder: 'https://…' },
        { name: 'title', label: 'Name (optional)', placeholder: 'Leave empty to use the site name' },
      ],
      onSubmit: async (v) => {
        await B.addLink(b.id, v.url, v.title);
        remember(b.id);
      },
    });

  const editLink = (l: Link) =>
    ask({
      title: 'Edit link',
      submit: 'Save',
      fields: [
        { name: 'title', label: 'Name', value: l.title },
        { name: 'url', label: 'Link', value: l.url },
      ],
      onSubmit: (v) => B.updateLink(l.id, v.title || B.hostOf(v.url), v.url),
    });

  const deleteNode = async (id: string, label: string) => {
    const undo = await B.trash(roots!, id);
    showToast({ text: `Deleted “${label}”`, undo });
  };

  const boardMenu = (b: BoardT, e: MouseEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const items: MenuItem[] = [
      { label: 'Add link', onClick: () => addLinkTo(b) },
      {
        label: 'Change colour',
        onClick: () => {
          const cur = accentFor(b.id, colors);
          const next = { ...colors, [b.id]: ACCENTS[(ACCENTS.indexOf(cur) + 1) % ACCENTS.length] };
          setColors(next);
          chrome.storage.sync.set({ colors: next });
        },
      },
    ];
    if (!b.loose) {
      items.push({ label: 'Rename board', onClick: () => ask({ title: 'Rename board', submit: 'Save', fields: [{ name: 'name', label: 'Name', value: b.title }], onSubmit: (v) => B.rename(b.id, v.name) }) });
      items.push({ label: 'Delete board', danger: true, onClick: () => deleteNode(b.id, b.title) });
    }
    setMenu({ x: r.left - 150, y: r.bottom + 6, items });
  };

  const toggle = (id: string) => {
    const next = { ...collapsed, [id]: !collapsed[id] };
    setCollapsed(next);
    chrome.storage.local.set({ collapsed: next });
  };

  const openAll = (b: BoardT) => b.links.forEach((l) => chrome.tabs.create({ url: l.url, active: false }));

  const dropOnBoard = async (boardId: string, index: number, dt: DataTransfer) => {
    const id = dt.getData(DRAG_LINK);
    if (id) await B.moveTo(id, boardId, index);
    else {
      const url = firstUrl(dt);
      if (!url) return;
      await B.addLink(boardId, url, undefined, index);
      showToast({ text: `Saved to ${boards.find((b) => b.id === boardId)?.title ?? 'board'}` });
    }
    remember(boardId);
  };

  const dropBoard = async (dragged: string, target: string) => {
    if (dragged === target || target === space?.id) return;
    const [t] = await chrome.bookmarks.get(target);
    await B.moveTo(dragged, space!.id, t.index ?? 0);
  };

  const pinSite = () =>
    ask({
      title: 'Pin a site to the dock',
      submit: 'Pin',
      fields: [
        { name: 'url', label: 'Link', placeholder: 'https://…' },
        { name: 'title', label: 'Name (optional)' },
      ],
      onSubmit: (v) => B.addLink(roots!.dockId, v.url, v.title),
    });

  const dropOnDock = async (dt: DataTransfer) => {
    const id = dt.getData(DRAG_LINK);
    if (id) {
      const [n] = await chrome.bookmarks.get(id);
      if (n.parentId === roots!.dockId) return;
      await B.addLink(roots!.dockId, n.url!, n.title);
    } else {
      const url = firstUrl(dt);
      if (url) await B.addLink(roots!.dockId, url);
    }
    showToast({ text: 'Pinned to the dock' });
  };

  const dockMenu = (l: Link, e: MouseEvent) =>
    setMenu({
      x: e.clientX,
      y: e.clientY - 120,
      items: [
        { label: 'Open in new tab', onClick: () => chrome.tabs.create({ url: l.url }) },
        { label: 'Edit', onClick: () => editLink(l) },
        { label: 'Remove from dock', danger: true, onClick: () => deleteNode(l.id, l.title) },
      ],
    });

  const updateSettings = (s: Settings) => {
    setSettings(s);
    saveSettings(s);
  };

  const downloadBackup = async () => {
    const json = await B.exportBackup();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = `cubby-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  // ---- derived look ----
  const still = !settings.motion || settings.saver || lowBattery;
  const lite = settings.glass === 'off' || (settings.glass === 'auto' && isLowEnd());
  const sceneLabel = settings.saver || lowBattery ? (lowBattery && !settings.saver ? 'Still · battery low' : 'Still · battery saver on') : !settings.motion ? 'Paused' : 'Live';
  const dateLine = useMemo(
    () => `${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · ${now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}`,
    [now],
  );

  return (
    <div class={`app ${still ? 'still' : ''} ${lite ? 'lite' : ''}`}>
      <Scene />
      <div class="content">
        <header class="topbar glass">
          <div class="brand">
            <I.Logo />
            <span>Cubby</span>
          </div>
          <nav class="spaces" aria-label="Spaces" ref={spacesRef}>
            {pill && <span class="space-pill" aria-hidden="true" style={{ width: `${pill.w}px`, height: `${pill.h}px`, transform: `translate(${pill.x}px, ${pill.y}px)` }} />}
            {spaces.map((s) => (
              <button key={s.id} class={`space ${s.id === space?.id ? 'on' : ''}`} aria-pressed={s.id === space?.id} onClick={() => selectSpace(s.id)} onContextMenu={(e) => spaceMenu(s, e as unknown as MouseEvent)} title={s.kind === 'chrome' ? 'Your Chrome bookmarks bar' : 'Right-click to rename or delete'}>
                {s.title}
              </button>
            ))}
            <button class="icon-btn" aria-label="Add a space" title="New space" onClick={addSpace} disabled={!roots}>
              <I.Plus />
            </button>
          </nav>
          <button class="search-btn" onClick={() => setSearchOpen(true)}>
            <I.Search />
            <span>Search all your links</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button class="icon-btn md" aria-label={settings.motion ? 'Pause background' : 'Play background'} title={settings.motion ? 'Pause background' : 'Play background'} onClick={() => updateSettings({ ...settings, motion: !settings.motion })}>
            <I.Image />
          </button>
          <div class="settings-wrap">
            <button class="icon-btn md" aria-label="Settings" aria-expanded={settingsOpen} onClick={() => setSettingsOpen((o) => !o)}>
              <I.Sliders />
            </button>
            {settingsOpen && (
              <div class="settings glass-strong" role="dialog" aria-label="Settings">
                <h3>Settings</h3>
                <label class="toggle">
                  <span>Moving background</span>
                  <input type="checkbox" checked={settings.motion} onChange={() => updateSettings({ ...settings, motion: !settings.motion })} />
                </label>
                <label class="toggle">
                  <span>Battery saver (still image)</span>
                  <input type="checkbox" checked={settings.saver} onChange={() => updateSettings({ ...settings, saver: !settings.saver })} />
                </label>
                <label class="select">
                  <span>Frosted glass</span>
                  <select value={settings.glass} onChange={(e) => updateSettings({ ...settings, glass: (e.target as HTMLSelectElement).value as Settings['glass'] })}>
                    <option value="auto">Auto (off on slower laptops)</option>
                    <option value="on">On</option>
                    <option value="off">Off (fastest)</option>
                  </select>
                </label>
                <div class="settings-row">
                  <button class="btn ghost" onClick={downloadBackup} disabled={!roots}>
                    Download backup
                  </button>
                  <button class="btn ghost" onClick={() => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' })}>
                    Change shortcut
                  </button>
                </div>
                <p class="hint">Save any page with Alt+Shift+S or right-click → Save to Cubby. Your boards live in Chrome bookmarks → Other bookmarks → Cubby.</p>
              </div>
            )}
          </div>
        </header>

        <section class="hello">
          <div>
            <p class="date">{dateLine}</p>
            <h1>{greeting(now)}</h1>
          </div>
          <div class="sync glass">
            <I.Cloud />
            Stored in your Chrome bookmarks · syncs with your Google account
          </div>
        </section>

        {restoreAt !== null && (
          <div class="restore glass-strong" role="alert">
            <div>
              <strong>Your Cubby folder was deleted.</strong>
              <p>We have a backup from {new Date(restoreAt).toLocaleString()}. Restore your boards?</p>
            </div>
            <div class="dialog-actions">
              <button
                class="btn ghost"
                onClick={() => boot({ startFresh: true })}
              >
                Start fresh
              </button>
              <button
                class="btn primary"
                onClick={async () => {
                  await B.restoreSnapshot();
                  await boot();
                  const { colors: c } = (await chrome.storage.sync.get('colors')) as { colors?: Record<string, string> };
                  setColors(c ?? {});
                  showToast({ text: 'Your boards are back' });
                }}
              >
                Restore
              </button>
            </div>
          </div>
        )}

        {ready && restoreAt === null && (
          <section class="boards" aria-label="Boards">
            {boards.map((b, i) => (
              <Board
                key={b.id}
                index={i}
                board={b}
                accent={accentFor(b.id, colors)}
                collapsed={!!collapsed[b.id]}
                onToggle={() => toggle(b.id)}
                onOpenAll={() => openAll(b)}
                onMenu={(e) => boardMenu(b, e)}
                onAdd={() => addLinkTo(b)}
                onEdit={editLink}
                onDelete={(l) => deleteNode(l.id, l.title)}
                onDropData={dropOnBoard}
                onBoardDrop={dropBoard}
              />
            ))}
            <button class="ghost-board" style={{ '--i': String(Math.min(boards.length, 12)) }} onClick={newBoard}>
              <I.Plus size={22} />
              <strong>New board</strong>
              <span>or drop a link from any page here</span>
            </button>
          </section>
        )}

        {ready && restoreAt === null && space?.kind === 'cubby' && boards.every((b) => b.links.length === 0) && (
          <p class="hint-card glass">Tip: drag links in from your Chrome space, drop a link from any page onto a board, or press Alt+Shift+S on any website to save it here.</p>
        )}

        <footer class="bottom">
          <div class="scene-chip glass">
            <span>
              <strong>Alpine Lake</strong>
              <small>
                <i class={`live-dot ${still ? '' : 'on'}`} aria-hidden="true" />
                {sceneLabel}
              </small>
            </span>
            <button class="icon-btn" aria-label={settings.motion ? 'Pause background' : 'Play background'} onClick={() => updateSettings({ ...settings, motion: !settings.motion })}>
              {settings.motion ? <I.Pause /> : <I.Play />}
            </button>
            <button class="saver" aria-pressed={settings.saver} onClick={() => updateSettings({ ...settings, saver: !settings.saver })}>
              <span class={`switch ${settings.saver ? 'on' : ''}`} aria-hidden="true" />
              Battery saver
            </button>
          </div>
          {roots && <Dock links={dock} onAdd={pinSite} onContext={dockMenu} onDropData={dropOnDock} />}
          <div />
        </footer>
      </div>

      {toast && (
        <div
          class="toast glass-strong"
          role="status"
          key={toast.text}
          onMouseEnter={() => holdToast('hover', true)}
          onMouseLeave={() => holdToast('hover', false)}
          onFocusCapture={() => holdToast('focus', true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) holdToast('focus', false);
          }}
        >
          <I.Check />
          <span>{toast.text}</span>
          {toast.undo && (
            <button
              class="btn primary sm"
              onClick={async () => {
                await toast.undo!();
                setToast(null);
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
      {dialog && (
        <Dialog
          {...dialog}
          onClose={() => setDialog(null)}
          onSubmit={async (v) => {
            try {
              await dialog.onSubmit(v);
              setDialog(null);
            } catch (err) {
              alert('Sorry, that did not work: ' + (err as Error).message);
            }
          }}
        />
      )}
      {menu && <Menu {...menu} onClose={() => setMenu(null)} />}
      {searchOpen && <SearchPalette onClose={() => setSearchOpen(false)} search={B.searchAll} />}
      {settingsOpen && <div class="click-catcher" onMouseDown={() => setSettingsOpen(false)} />}
    </div>
  );
}
