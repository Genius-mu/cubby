// Service worker: right-click "Save to Cubby", the Alt+Shift+S shortcut, and daily backups.
import { ensureRoot, quickSave, snapshot, purgeTrash, hostOf } from './lib/bookmarks';

const MENU_PAGE = 'cubby-save-page';
const MENU_LINK = 'cubby-save-link';

chrome.runtime.onInstalled.addListener(async () => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: MENU_PAGE, title: 'Save this page to Cubby', contexts: ['page'] });
    chrome.contextMenus.create({ id: MENU_LINK, title: 'Save link to Cubby', contexts: ['link'] });
  });
  await ensureRoot();
  await snapshot();
  chrome.alarms.create('cubby-daily', { periodInMinutes: 60 * 24 });
});

chrome.runtime.onStartup.addListener(() => {
  snapshot();
});

chrome.alarms.onAlarm.addListener(async (a) => {
  if (a.name !== 'cubby-daily') return;
  await snapshot();
  await purgeTrash();
});

async function flash(tabId: number | undefined, ok: boolean) {
  if (tabId === undefined) return;
  await chrome.action.setBadgeBackgroundColor({ color: ok ? '#059669' : '#dc2626', tabId });
  await chrome.action.setBadgeText({ text: ok ? '✓' : '!', tabId });
  setTimeout(() => chrome.action.setBadgeText({ text: '', tabId }), 2000);
}

function saveable(url?: string) {
  return !!url && /^(https?|ftp|file):/i.test(url);
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const url = info.menuItemId === MENU_LINK ? info.linkUrl : info.pageUrl ?? tab?.url;
  if (!saveable(url)) return flash(tab?.id, false);
  const title = info.menuItemId === MENU_LINK ? info.selectionText || hostOf(url!) : tab?.title || hostOf(url!);
  try {
    await quickSave(url!, title);
    flash(tab?.id, true);
  } catch {
    flash(tab?.id, false);
  }
});

chrome.commands.onCommand.addListener(async (cmd, tab) => {
  if (cmd !== 'quick-save') return;
  const t = tab ?? (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  if (!saveable(t?.url)) return flash(t?.id, false);
  try {
    await quickSave(t!.url!, t!.title || hostOf(t!.url!));
    flash(t!.id, true);
  } catch {
    flash(t?.id, false);
  }
});

// If someone deletes the whole Cubby folder by accident, remember it so the
// new tab page can offer to restore it from the last backup.
chrome.bookmarks.onRemoved.addListener(async (id) => {
  const { rootId } = await chrome.storage.local.get('rootId');
  if (id === rootId) await chrome.storage.local.set({ rootMissing: true });
});
