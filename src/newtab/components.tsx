import { useEffect, useRef, useState } from 'preact/hooks';
import type { Board as BoardT, Link } from '../lib/bookmarks';
import { faviconUrl, hostOf } from '../lib/bookmarks';
import * as I from './icons';

export const DRAG_LINK = 'application/x-cubby-link';
export const DRAG_BOARD = 'application/x-cubby-board';

/** Opens a bookmark. chrome:// pages can't be opened by a plain link from an extension page. */
export function openUrl(url: string, e?: MouseEvent) {
  if (url.startsWith('javascript:')) return e?.preventDefault();
  if (/^(chrome|edge|about|file):/i.test(url)) {
    e?.preventDefault();
    if (e && (e.ctrlKey || e.metaKey || e.button === 1)) chrome.tabs.create({ url, active: false });
    else chrome.tabs.update({ url });
  }
}

// ---------- Live background ----------
export function Scene() {
  return (
    <div class="scene" aria-hidden="true">
      <img class="cam" src="scenes/alpine-lake.webp" alt="" />
      <div class="mist mist-a" />
      <div class="shimmer" />
      <div class="mist mist-b" />
      <img class="trees" src="scenes/alpine-pines.webp" alt="" />
      <div class="scrim" />
    </div>
  );
}

// ---------- Favicon with letter fallback ----------
const FALLBACKS = ['#2563eb', '#059669', '#b45309', '#db2777', '#7c3aed', '#0e7490', '#dc2626', '#4b5563'];
export function Favicon({ url, title, size = 22 }: { url: string; title: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const letter = (title || hostOf(url)).trim().charAt(0).toUpperCase() || '•';
  let h = 0;
  for (const ch of hostOf(url)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span class="fav" style={{ width: `${size}px`, height: `${size}px`, background: failed ? FALLBACKS[h % FALLBACKS.length] : 'rgba(255,255,255,.92)' }} aria-hidden="true">
      {failed ? letter : <img src={faviconUrl(url, 32)} width={size * 0.62} height={size * 0.62} alt="" onError={() => setFailed(true)} />}
    </span>
  );
}

// ---------- Board ----------
type BoardProps = {
  index: number;
  board: BoardT;
  accent: string;
  collapsed: boolean;
  onToggle: () => void;
  onOpenAll: () => void;
  onMenu: (e: MouseEvent) => void;
  onAdd: () => void;
  onEdit: (l: Link) => void;
  onDelete: (l: Link) => void;
  onDropData: (boardId: string, index: number, dt: DataTransfer) => void;
  onBoardDrop: (draggedId: string, targetId: string) => void;
};

export function Board(p: BoardProps) {
  const [dropAt, setDropAt] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const { board } = p;

  // Rows cascade in when the board first appears or is expanded; rows added later just fade in.
  const intro = useRef({ at: performance.now(), base: 160 + Math.min(p.index, 10) * 55 });
  const wasCollapsed = useRef(p.collapsed);
  if (wasCollapsed.current && !p.collapsed) intro.current = { at: performance.now(), base: 0 };
  wasCollapsed.current = p.collapsed;
  const fresh = performance.now() - intro.current.at < 700;
  const rowDelay = (i: number) => ({ '--d': `${fresh ? intro.current.base + Math.min(i, 12) * 30 : 0}ms` });

  const indexFromEvent = (e: DragEvent) => {
    const rows = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[data-row]') ?? []);
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i].getBoundingClientRect();
      if (e.clientY < r.top + r.height / 2) return i;
    }
    return rows.length;
  };

  const isLinkDrag = (e: DragEvent) => {
    const t = e.dataTransfer?.types ?? [];
    return t.includes(DRAG_LINK) || t.includes('text/uri-list');
  };

  return (
    <section
      class={`board glass ${dropAt !== null ? 'over' : ''}`}
      style={{ '--i': String(Math.min(p.index, 12)), '--accent': p.accent }}
      onDragOver={(e) => {
        const t = e.dataTransfer?.types ?? [];
        if (isLinkDrag(e) || t.includes(DRAG_BOARD)) {
          e.preventDefault();
          if (isLinkDrag(e)) setDropAt(p.collapsed ? board.links.length : indexFromEvent(e));
        }
      }}
      onDragLeave={(e) => {
        if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) setDropAt(null);
      }}
      onDrop={(e) => {
        e.preventDefault();
        const dt = e.dataTransfer!;
        const boardId = dt.getData(DRAG_BOARD);
        if (boardId) p.onBoardDrop(boardId, board.id);
        else p.onDropData(board.id, p.collapsed ? board.links.length : indexFromEvent(e), dt);
        setDropAt(null);
      }}
    >
      <header
        class="board-head"
        draggable={!board.loose}
        onDragStart={(e) => {
          e.dataTransfer!.setData(DRAG_BOARD, board.id);
          e.dataTransfer!.effectAllowed = 'move';
        }}
      >
        <span class="dot" />
        <h2 title={board.title}>{board.title}</h2>
        <span class="count">{board.links.length}</span>
        <button class="icon-btn sm" aria-label={`Open all links in ${board.title}`} title="Open all" onClick={p.onOpenAll} disabled={!board.links.length}>
          <I.OpenAll />
        </button>
        <button class="icon-btn sm" aria-label={p.collapsed ? 'Expand board' : 'Collapse board'} title={p.collapsed ? 'Expand' : 'Collapse'} onClick={p.onToggle}>
          <span class={`chev ${p.collapsed ? 'shut' : ''}`}>
            <I.Chevron />
          </span>
        </button>
        <button class="icon-btn sm" aria-label="Board options" title="Options" onClick={(e) => p.onMenu(e as unknown as MouseEvent)}>
          <I.Dots />
        </button>
      </header>
      {!p.collapsed && (
        <div class="links" ref={listRef}>
          {board.links.map((l, i) => (
            <div class={`row ${dropAt === i ? 'drop-before' : ''}`} style={rowDelay(i)} data-row key={l.id}>
              <a
                class="link"
                href={l.url}
                draggable
                onDragStart={(e) => {
                  const dt = e.dataTransfer!;
                  dt.setData(DRAG_LINK, l.id);
                  dt.setData('text/uri-list', l.url);
                  dt.setData('text/plain', l.url);
                  dt.effectAllowed = 'copyMove';
                }}
                onClick={(e) => openUrl(l.url, e as unknown as MouseEvent)}
              >
                <Favicon url={l.url} title={l.title} />
                <span class="link-text">
                  <span class="link-title">{l.title}</span>
                  <span class="link-host">{hostOf(l.url)}</span>
                </span>
              </a>
              <span class="row-actions">
                <button class="icon-btn xs" aria-label={`Edit ${l.title}`} title="Edit" onClick={() => p.onEdit(l)}>
                  <I.Pencil />
                </button>
                <button class="icon-btn xs" aria-label={`Delete ${l.title}`} title="Delete" onClick={() => p.onDelete(l)}>
                  <I.Close />
                </button>
              </span>
            </div>
          ))}
          <div class={`row add-row ${dropAt === board.links.length ? 'drop-before' : ''}`} style={rowDelay(board.links.length)}>
            <button class="add-link" onClick={p.onAdd}>
              <I.Plus size={14} /> Add link
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

// ---------- Dock ----------
export function Dock(p: {
  links: Link[];
  onAdd: () => void;
  onContext: (l: Link, e: MouseEvent) => void;
  onDropData: (dt: DataTransfer) => void;
}) {
  const [over, setOver] = useState(false);
  return (
    <nav
      class={`dock ${over ? 'dock-over' : ''}`}
      aria-label="Pinned sites"
      onDragOver={(e) => {
        const t = e.dataTransfer?.types ?? [];
        if (t.includes(DRAG_LINK) || t.includes('text/uri-list')) {
          e.preventDefault();
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        p.onDropData(e.dataTransfer!);
      }}
    >
      {p.links.map((l, i) => (
        <a
          class="dock-item"
          href={l.url}
          key={l.id}
          style={{ '--i': String(i) }}
          onClick={(e) => openUrl(l.url, e as unknown as MouseEvent)}
          onContextMenu={(e) => {
            e.preventDefault();
            p.onContext(l, e as unknown as MouseEvent);
          }}
        >
          <span class="tip">{l.title}</span>
          <span class="dock-icon">
            <img src={faviconUrl(l.url, 64)} width={30} height={30} alt="" />
          </span>
        </a>
      ))}
      {p.links.length > 0 && <span class="dock-sep" aria-hidden="true" />}
      <button class="dock-item dock-add" style={{ '--i': String(p.links.length) }} onClick={p.onAdd} aria-label="Pin a site to the dock">
        <span class="tip">Pin a site</span>
        <span class="dock-icon add">
          <I.Plus size={20} />
        </span>
      </button>
    </nav>
  );
}

// ---------- Dialog (small form) ----------
export type Field = { name: string; label: string; value?: string; placeholder?: string; type?: string };
export function Dialog(p: { title: string; fields: Field[]; submit: string; onSubmit: (v: Record<string, string>) => void; onClose: () => void }) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLInputElement>('input')?.select();
  }, []);
  return (
    <div class="overlay" onMouseDown={(e) => e.target === e.currentTarget && p.onClose()} onKeyDown={(e) => e.key === 'Escape' && p.onClose()}>
      <div class="dialog glass-strong" role="dialog" aria-modal="true" aria-label={p.title}>
        <form
          ref={ref}
          class="dialog-form"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget as HTMLFormElement);
            const v: Record<string, string> = {};
            p.fields.forEach((f) => (v[f.name] = String(fd.get(f.name) ?? '')));
            p.onSubmit(v);
          }}
        >
          <h3>{p.title}</h3>
          {p.fields.map((f) => (
            <label class="field" key={f.name}>
              <span>{f.label}</span>
              <input name={f.name} type={(f.type ?? 'text') as 'text'} defaultValue={f.value ?? ''} placeholder={f.placeholder} required={f.name !== 'title'} />
            </label>
          ))}
          <div class="dialog-actions">
            <button type="button" class="btn ghost" onClick={p.onClose}>
              Cancel
            </button>
            <button type="submit" class="btn primary">
              {p.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---------- Context menu ----------
export type MenuItem = { label: string; onClick: () => void; danger?: boolean };
export function Menu(p: { x: number; y: number; items: MenuItem[]; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return;
      if (e instanceof MouseEvent && ref.current?.contains(e.target as Node)) return;
      p.onClose();
    };
    window.addEventListener('mousedown', close);
    window.addEventListener('keydown', close);
    ref.current?.querySelector<HTMLButtonElement>('button')?.focus();
    return () => {
      window.removeEventListener('mousedown', close);
      window.removeEventListener('keydown', close);
    };
  }, []);
  const x = Math.min(p.x, window.innerWidth - 200);
  const y = Math.min(p.y, window.innerHeight - p.items.length * 40 - 16);
  return (
    <div ref={ref} class="menu glass-strong" role="menu" style={{ left: `${x}px`, top: `${y}px` }}>
      {p.items.map((it) => (
        <button
          role="menuitem"
          class={it.danger ? 'danger' : ''}
          key={it.label}
          onClick={() => {
            p.onClose();
            it.onClick();
          }}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

// ---------- Search palette (Ctrl+K) ----------
export function SearchPalette(p: { onClose: () => void; search: (q: string) => Promise<Link[]> }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Link[]>([]);
  const [sel, setSel] = useState(0);
  useEffect(() => {
    let live = true;
    p.search(q).then((r) => live && (setResults(r), setSel(0)));
    return () => {
      live = false;
    };
  }, [q]);
  const go = (l: Link, newTab: boolean) => {
    if (newTab) chrome.tabs.create({ url: l.url, active: false });
    else if (/^(chrome|edge|about|file):/i.test(l.url)) chrome.tabs.update({ url: l.url });
    else location.href = l.url;
  };
  return (
    <div class="overlay top" onMouseDown={(e) => e.target === e.currentTarget && p.onClose()}>
      <div class="palette glass-strong" role="dialog" aria-modal="true" aria-label="Search your links">
        <div class="palette-input">
          <I.Search />
          <input
            autoFocus
            value={q}
            placeholder="Search all your bookmarks…"
            aria-label="Search all your bookmarks"
            onInput={(e) => setQ((e.target as HTMLInputElement).value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') p.onClose();
              else if (e.key === 'ArrowDown') (e.preventDefault(), setSel((s) => Math.min(s + 1, results.length - 1)));
              else if (e.key === 'ArrowUp') (e.preventDefault(), setSel((s) => Math.max(s - 1, 0)));
              else if (e.key === 'Enter' && results[sel]) go(results[sel], e.ctrlKey || e.metaKey);
            }}
          />
          <kbd>Esc</kbd>
        </div>
        {q && (
          <ul class="results" role="listbox">
            {results.length === 0 && <li class="empty">No bookmarks match “{q}”</li>}
            {results.map((l, i) => (
              <li key={l.id} role="option" aria-selected={i === sel} class={i === sel ? 'sel' : ''} onMouseEnter={() => setSel(i)} onClick={(e) => go(l, e.ctrlKey || e.metaKey)}>
                <Favicon url={l.url} title={l.title} />
                <span class="link-text">
                  <span class="link-title">{l.title}</span>
                  <span class="link-host">{hostOf(l.url)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <div class="palette-hint">Enter to open · Ctrl+Enter for a background tab</div>
      </div>
    </div>
  );
}
