import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import * as B from '../lib/bookmarks';
import { Logo } from '../newtab/icons';
import './popup.css';

type Option = { id: string; label: string };

function Popup() {
  const [tab, setTab] = useState<chrome.tabs.Tab | null>(null);
  const [title, setTitle] = useState('');
  const [options, setOptions] = useState<Option[]>([]);
  const [target, setTarget] = useState('');
  const [roots, setRoots] = useState<B.Roots | null>(null);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  useEffect(() => {
    (async () => {
      const [t] = await chrome.tabs.query({ active: true, currentWindow: true });
      setTab(t ?? null);
      setTitle(t?.title ?? '');
      const r = await B.ensureRoot();
      setRoots(r);
      const opts: Option[] = [];
      for (const s of await B.getSpaces(r)) {
        for (const b of await B.getBoards(s)) opts.push({ id: b.id, label: `${s.title} › ${b.title}` });
      }
      setOptions(opts);
      const { lastBoardId } = await chrome.storage.local.get('lastBoardId');
      setTarget(opts.find((o) => o.id === lastBoardId)?.id ?? opts[0]?.id ?? '');
    })();
  }, []);

  const url = tab?.url ?? '';
  const canSave = /^(https?|ftp|file):/i.test(url);

  const save = async (where: string) => {
    if (!canSave) return;
    setStatus('saving');
    try {
      await B.addLink(where, url, title);
      if (where !== roots?.dockId) await chrome.storage.local.set({ lastBoardId: where });
      setStatus('saved');
      setTimeout(() => window.close(), 900);
    } catch {
      setStatus('error');
    }
  };

  return (
    <main>
      <header>
        <Logo size={24} />
        <strong>Save to Cubby</strong>
      </header>
      {!canSave ? (
        <p class="note">This page can't be saved (browser pages like the new tab or settings aren't real links).</p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(target);
          }}
        >
          <label>
            <span>Name</span>
            <input value={title} onInput={(e) => setTitle((e.target as HTMLInputElement).value)} />
          </label>
          <p class="url" title={url}>{B.hostOf(url)}</p>
          <label>
            <span>Board</span>
            <select value={target} onChange={(e) => setTarget((e.target as HTMLSelectElement).value)}>
              {options.map((o) => (
                <option value={o.id} key={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <div class="actions">
            <button type="button" class="ghost" disabled={!roots || status === 'saving'} onClick={() => roots && save(roots.dockId)}>
              Pin to dock
            </button>
            <button type="submit" class={`primary ${status === 'saved' ? 'saved' : ''}`} disabled={!target || status === 'saving'}>
              {status === 'saved' ? 'Saved ✓' : status === 'saving' ? 'Saving…' : 'Save'}
            </button>
          </div>
          {status === 'error' && <p class="note err">Something went wrong. Please try again.</p>}
        </form>
      )}
      <p class="hint">Tip: press Alt+Shift+S on any page to save it instantly.</p>
    </main>
  );
}

render(<Popup />, document.getElementById('app')!);
