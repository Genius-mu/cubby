// Service worker: right-click "Save to Cubby", the Alt+Shift+S shortcut, and daily backups.
import { ensureRoot, quickSave, snapshot, purgeTrash, hostOf, RootMissingError } from './lib/bookmarks';

const MENU_PAGE = 'cubby-save-page';
const MENU_LINK = 'cubby-save-link';

chrome.runtime.onInstalled.addListener(async () => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: MENU_PAGE, title: 'Save this page to Cubby', contexts: ['page'] });
    chrome.contextMenus.create({ id: MENU_LINK, title: 'Save link to Cubby', contexts: ['link'] });
  });
  try {
    await ensureRoot();
  } catch (e) {
    // Folder deleted and a backup exists: leave it for the new tab page to offer a restore (issue #16).
    if (!(e instanceof RootMissingError)) throw e;
  }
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

async function flash(tabId: number | undefined, ok: boolean, why?: unknown) {
  if (tabId === undefined) return;
  await chrome.action.setBadgeBackgroundColor({ color: ok ? '#059669' : '#dc2626', tabId });
  await chrome.action.setBadgeText({ text: ok ? '✓' : '!', tabId });
  if (why instanceof RootMissingError) {
    // Explain the red "!" on hover: nothing was saved, and the boards can still be restored.
    await chrome.action.setTitle({ title: 'Not saved: your Cubby folder was deleted. Open a new tab to restore it.', tabId });
  }
  setTimeout(() => {
    chrome.action.setBadgeText({ text: '', tabId });
    chrome.action.setTitle({ title: 'Save to Cubby', tabId });
  }, why instanceof RootMissingError ? 6000 : 2000);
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
  } catch (e) {
    flash(tab?.id, false, e);
  }
});

chrome.commands.onCommand.addListener(async (cmd, tab) => {
  if (cmd !== 'quick-save') return;
  const t = tab ?? (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  if (!saveable(t?.url)) return flash(t?.id, false);
  try {
    await quickSave(t!.url!, t!.title || hostOf(t!.url!));
    flash(t!.id, true);
  } catch (e) {
    flash(t?.id, false, e);
  }
});

// If someone deletes the whole Cubby folder by accident, remember it so the
// new tab page can offer to restore it from the last backup.
chrome.bookmarks.onRemoved.addListener(async (id) => {
  const { rootId } = await chrome.storage.local.get('rootId');
  if (id === rootId) await chrome.storage.local.set({ rootMissing: true });
});
