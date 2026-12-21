<div align="center">

<img src="public/icons/icon128.png" width="84" alt="Cubby logo" />

# Cubby

### Your bookmarks as beautiful boards on every new tab.

Free and open source · no account · no server · ~300 KB

[![License: MIT](https://img.shields.io/badge/license-MIT-111?style=flat-square)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-111?style=flat-square&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/mv3/)
[![Built with Preact](https://img.shields.io/badge/built%20with-Preact-111?style=flat-square&logo=preact)](https://preactjs.com)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-111?style=flat-square)](CONTRIBUTING.md)
[![Good first issues](https://img.shields.io/github/issues/Genius-mu/cubby/good%20first%20issue?style=flat-square&color=111&label=good%20first%20issues)](https://github.com/Genius-mu/cubby/labels/good%20first%20issue)

<br />

<img src="docs/screenshot.jpg" alt="Cubby's new tab: frosted dark boards of links (Daily, Dev, Design, Reading list) over a misty mountain lake" width="100%" />

<br />

[**Install**](#-install) · [**Features**](#-features) · [**Contribute**](#-contributing) · [**Roadmap**](#%EF%B8%8F-roadmap) · [**FAQ**](#-faq)

</div>

---

## ✨ Why Cubby?

Most visual bookmark managers are heavy, make you sign up, and charge a monthly fee just to sync your own links. Cubby does the opposite.

| | **Cubby** | Typical visual bookmark apps |
|---|---|---|
| **Price** | Free, forever | Free tier + paid sync |
| **Account** | None | Required |
| **Where your links live** | Your own Chrome bookmarks | Their servers |
| **Sync across devices** | Free, through Chrome Sync | Usually paid |
| **Size** | ~300 KB | Often 10 MB+ |
| **If you uninstall** | Your links stay in Chrome | Export, or lose them |

## 🚀 Features

**Organise**
- 🗂️ **Spaces and boards:** group links into spaces (Home, Work, School…), each with its own boards
- 🔖 **Chrome space:** your existing bookmarks bar appears as boards instantly, with nothing to import
- ✋ **Drag and drop:** move links between boards, reorder boards, or drop links straight from any website
- 🚀 **Mac-style dock:** pin your most-used sites at the bottom, with hover magnification

**Find and save fast**
- 🔍 **Ctrl + K search** across *all* your bookmarks
- ⚡ **Quick save:** toolbar popup, right-click → *Save to Cubby*, or <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd>

**Feels premium, stays light**
- 🏞️ **Live nature background** with slow camera drift, parallax trees and rolling mist
- 🖤 **Dark frosted-glass cards**, silver gradient text and smooth entrance animations
- 🔋 **Battery saver:** motion pauses when your battery is low or the tab is in the background, and frosted glass switches off automatically on slower laptops
- ♿ **Respects "reduce motion"** in your system settings

**Never lose a link**
- ↩️ **Undo** after every delete
- 🗑️ **Recently deleted** folder that keeps items for 30 days
- 💾 **Daily automatic backup** with one-click restore if the Cubby folder is ever deleted, plus JSON export

## 📦 Install

> 🛒 A one-click Chrome Web Store version is coming soon. For now, install from source in about 2 minutes:

```bash
git clone https://github.com/Genius-mu/cubby.git
cd cubby
npm install
npm run build
```

Then in Chrome:

1. Open `chrome://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and choose the **`dist`** folder.
3. Open a new tab. 🎉

> 💡 Cubby is built for Google Chrome. Other Chromium browsers (Edge, Brave, Arc) should work the same way but haven't been tested yet. Reports are welcome!

## ⌨️ Shortcuts

| Shortcut | What it does |
|---|---|
| <kbd>Ctrl</kbd>+<kbd>K</kbd> or <kbd>/</kbd> | Search all your bookmarks |
| <kbd>Enter</kbd> / <kbd>Ctrl</kbd>+<kbd>Enter</kbd> | Open result / open in a background tab |
| <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd> | Save the page you're on to Cubby (from any website) |
| Right-click a space tab | Rename or delete the space |
| Right-click a dock icon | Open, edit or unpin |

You can change the save shortcut at `chrome://extensions/shortcuts`.

## 🧑‍💻 Development

```bash
npm run dev     # rebuilds dist/ every time you save
npm run build   # type-check + production build
```

After a rebuild, press **↻** on Cubby's card in `chrome://extensions`, then open a new tab.

**Tech stack:** [Preact](https://preactjs.com) · TypeScript · [Vite](https://vite.dev) · Chrome Manifest V3 · plain CSS (no UI libraries)

<details>
<summary><b>Project structure</b></summary>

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

</details>

<details>
<summary><b>How your data is stored</b></summary>

Everything is a normal Chrome bookmark folder, so you can see it in Chrome's bookmark manager (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>O</kbd>):

```
Other bookmarks/
  Cubby/
    Dock/                 pinned sites in the dock
    Recently deleted/     soft-deleted items, removed after 30 days
    Home/                 a space
      Daily/              a board
        your links…
```

Board colours, settings and backups live in `chrome.storage`. Nothing ever leaves your browser.

</details>

## 🤝 Contributing

Cubby is a friendly first open-source project: small codebase, no backend, and a clear [contributing guide](CONTRIBUTING.md).

1. ⭐ Star the repo so others can find it
2. 🟢 Pick an issue labelled [**good first issue**](https://github.com/Genius-mu/cubby/labels/good%20first%20issue) and comment that you're on it
3. 🍴 Fork → branch → PR (the [guide](CONTRIBUTING.md) walks you through it)

Not a coder? [Bug reports](https://github.com/Genius-mu/cubby/issues/new?template=bug_report.md), [ideas](https://github.com/Genius-mu/cubby/issues/new?template=feature_request.md), design feedback and new background scenes are just as valuable. Questions go in [Discussions](https://github.com/Genius-mu/cubby/discussions).

### Contributors

<a href="https://github.com/Genius-mu/cubby/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=Genius-mu/cubby" alt="Contributors" />
</a>

## 🗺️ Roadmap

See the full list in [Issues](https://github.com/Genius-mu/cubby/issues). Highlights:

- [ ] 🎨 Colour picker for boards
- [ ] 🔤 Nicer fallback icons for sites Chrome hasn't cached
- [ ] ☀️ Light theme
- [ ] ⌨️ Keyboard navigation between boards and links
- [ ] 🏖️ Scene picker with more nature backgrounds, then real slow-motion video loops
- [ ] 📥 Import from other bookmark apps and browser HTML exports
- [ ] 🌍 Translations
- [ ] 🦊 Firefox version
- [ ] 🛒 Chrome Web Store release

## ❓ FAQ

<details>
<summary><b>Where are my bookmarks actually saved?</b></summary>

In your own Chrome bookmarks, under **Other bookmarks → Cubby**. Cubby has no server and no database of its own.
</details>

<details>
<summary><b>Will my boards sync to my other computer?</b></summary>

Yes, if you're signed in to Chrome with sync turned on. Chrome syncs bookmarks for free, and Cubby's boards are bookmarks. (Board colours are stored per device for now.)
</details>

<details>
<summary><b>What happens if I uninstall Cubby?</b></summary>

Your links stay in Chrome under *Other bookmarks → Cubby*. Reinstall and everything comes back.
</details>

<details>
<summary><b>Does Cubby track me or collect data?</b></summary>

No. There's no analytics, no server and no account. It only asks for the permissions it needs: `bookmarks` (your boards), `storage` (settings and backups), `favicon` (site icons from Chrome's own cache), `contextMenus` and `activeTab` (quick save), and `alarms` (daily backup).
</details>

<details>
<summary><b>Will it slow down my laptop?</b></summary>

It's designed not to. The whole extension is ~300 KB with no web fonts. The background pauses when the tab is hidden or your battery is low, and the expensive frosted-glass effect turns off automatically on slower machines. You can also switch on **Battery saver** for a still image.
</details>

## 💛 Support

Cubby is free and always will be. If it makes your new tab nicer:

- ⭐ **Star** the repo
- 📣 **Share** it with a friend or on social media
- 🐛 **Report** anything that feels off

## 📄 License

[MIT](LICENSE) © 2026 [Mustapha Adegbite](https://github.com/Genius-mu)
