<div align="center">

<img src="public/icons/icon128.png" width="88" alt="Cubby logo" />

# Cubby

**Your bookmarks as beautiful boards on every new tab.**
Free, open source, no account, and featherweight (~300 KB).

[Report a bug](https://github.com/Genius-mu/cubby/issues/new?template=bug_report.md) ·
[Request a feature](https://github.com/Genius-mu/cubby/issues/new?template=feature_request.md) ·
[Contribute](CONTRIBUTING.md)

![License: MIT](https://img.shields.io/badge/license-MIT-white.svg)
![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-white.svg)
![PRs welcome](https://img.shields.io/badge/PRs-welcome-white.svg)

<!-- Add a screenshot: save one as docs/screenshot.png and it will show here -->
<img src="docs/screenshot.png" alt="Cubby new tab with boards, a dock and a moving lake background" width="900" />

</div>

---

## Why Cubby?

Most visual bookmark managers are heavy, ask you to sign up, and charge a
monthly fee to sync. Cubby does the opposite:

- **Your data stays yours.** Boards are stored in your real Chrome bookmarks
  (`Other bookmarks → Cubby`). No servers, no account, nothing collected.
- **Free sync.** Because it's just Chrome bookmarks, Chrome Sync copies
  everything to your other devices for free.
- **Light and fast.** ~300 KB, no web fonts, no frameworks heavier than
  [Preact](https://preactjs.com). The page draws before you finish blinking.
- **Nothing to import.** Your existing bookmarks bar shows up instantly in the
  built-in **Chrome** space.

## Features

- 🗂️ **Spaces and boards:** organise links into Home, Work, School… each with its own boards
- ✋ **Drag and drop:** move links between boards, reorder boards, or drop links straight from any website
- 🚀 **Mac-style dock:** pin your most-used sites at the bottom
- 🔍 **Ctrl + K search** across all your bookmarks
- ⚡ **Quick save:** toolbar popup, right-click → *Save to Cubby*, or `Alt + Shift + S`
- 🏞️ **Live nature background** with slow camera drift, parallax trees and rolling mist
- 🔋 **Battery saver:** pauses motion when your battery is low or the tab is hidden
- 🛟 **Safety nets:** undo after every delete, a 30-day *Recently deleted* folder, and daily automatic backups with one-click restore
- ♿ Respects your system's *reduce motion* setting

## Install

### From source (for now)

```bash
git clone https://github.com/Genius-mu/cubby.git
cd cubby
npm install
npm run build
```

Then in Chrome:

1. Open `chrome://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and choose the `dist` folder.
3. Open a new tab. 🎉

> A one-click Chrome Web Store version is coming soon.

## Development

```bash
npm run dev     # rebuilds dist/ every time you save
npm run build   # type-check + production build
```

After a rebuild, press **↻** on Cubby's card in `chrome://extensions` and open a new tab.

### Project structure

```
public/manifest.json     Chrome extension manifest (permissions, new tab, shortcut)
public/scenes/           background image layers
public/icons/            extension icons
src/lib/bookmarks.ts     all reading/writing of Chrome bookmarks (the data layer)
src/lib/settings.ts      user settings
src/newtab/              the new tab page (App.tsx, components.tsx, styles.css)
src/popup/               the toolbar "Save to Cubby" popup
src/background.ts        right-click menu, keyboard shortcut, daily backups
```

### How data is stored

```
Other bookmarks/
  Cubby/
    Dock/                 pinned sites in the dock
    Recently deleted/     soft-deleted items, removed after 30 days
    Home/                 a space
      Inbox/              a board
        your links…
```

Board colours and settings live in `chrome.storage`. Nothing ever leaves your browser.

## Roadmap

Want to help? These are great places to start (look for the
[`good first issue`](https://github.com/Genius-mu/cubby/labels/good%20first%20issue) label):

- [ ] Real slow-motion nature **video** backgrounds (and a scene picker)
- [ ] More scenes: beach, forest, desert, night sky
- [ ] Colour picker for boards (instead of cycling)
- [ ] Light theme
- [ ] Import from LumiList / Toby / browser HTML exports
- [ ] Keyboard navigation between boards and links
- [ ] Nicer fallback icons for sites Chrome hasn't cached a favicon for
- [ ] Translations
- [ ] Firefox and Edge versions
- [ ] Publish to the Chrome Web Store

## Contributing

Contributions of all sizes are welcome: bug reports, design ideas, docs and code.
Read the [contributing guide](CONTRIBUTING.md) to get set up in a few minutes.

## Privacy

Cubby has no server and collects no data. It only uses the permissions it needs:
`bookmarks` (your boards), `storage` (settings and backups), `favicon` (site icons
from Chrome's own cache), `contextMenus` and `activeTab` (quick save), and
`alarms` (daily backup).

## Support the project

Cubby is free and always will be. If it makes your new tab nicer, you can
⭐ star the repo, share it with a friend, or <!-- add your link: --> buy me a coffee.

## License

[MIT](LICENSE) © 2026 [Mustapha Adegbite](https://github.com/Genius-mu)
