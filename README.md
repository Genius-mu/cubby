# Cubby – Bookmark Boards

A free, light Chrome extension that turns your new tab into boards of bookmarks
over a live nature background. No account, no server: everything is stored in
your own Chrome bookmarks (Other bookmarks → Cubby), so Chrome Sync copies it
to your other devices for free.

## Run it

```bash
npm install
npm run build
```

Then in Chrome:

1. Go to `chrome://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and choose the `dist` folder.
3. Open a new tab.

After changing the code: `npm run build`, then press ↻ on Cubby's card in
`chrome://extensions`. Tip: `npm run dev` rebuilds automatically on save.

## Features

- Spaces (Home, Work, School…) and a built-in **Chrome** space showing your bookmarks bar
- Boards with drag and drop (move links between boards, reorder boards, drop links from any page)
- Mac-style dock for pinned sites (drag a link onto it, right-click to remove)
- Ctrl+K (or /) search across all your bookmarks
- Quick save: toolbar popup, right-click → Save to Cubby, or Alt+Shift+S
- Safety nets: Undo after every delete, "Recently deleted" folder (kept 30 days),
  daily backup with one-click restore if the Cubby folder is deleted, JSON export
- Light on slow laptops: no web fonts, background pauses in hidden tabs,
  battery saver (auto when battery is low), frosted glass turns off on low-end machines

## Project layout

```
public/manifest.json     what Chrome needs to know (permissions, new tab, shortcut)
public/scenes/           background layers
src/lib/bookmarks.ts     all reading/writing of Chrome bookmarks
src/lib/settings.ts      user settings
src/newtab/              the new tab page (App.tsx, components.tsx, styles.css)
src/popup/               the toolbar popup
src/background.ts        right-click menu, keyboard shortcut, daily backup
```
