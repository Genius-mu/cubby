# Contributing to Cubby

Thanks for wanting to help! 🎉 Cubby is small on purpose, so it's a friendly
project to make your first (or fiftieth) open-source contribution to.

## Ways to help

- 🐛 **Report bugs:** [open an issue](https://github.com/Genius-mu/cubby/issues/new?template=bug_report.md) with steps to reproduce and a screenshot
- 💡 **Suggest features:** [open a feature request](https://github.com/Genius-mu/cubby/issues/new?template=feature_request.md)
- 🎨 **Design:** new background scenes, icons, UI polish
- 🧑‍💻 **Code:** pick an issue labelled `good first issue` or `help wanted`
- 📝 **Docs:** fix typos, improve the README, add translations

## Getting set up

You need [Node.js](https://nodejs.org) (LTS), Git and Google Chrome.

```bash
# 1. Fork the repo on GitHub, then clone your fork
git clone https://github.com/<your-username>/cubby.git
cd cubby

# 2. Install and build
npm install
npm run dev          # keeps rebuilding dist/ as you save
```

3. In Chrome, open `chrome://extensions`, turn on **Developer mode**, click
   **Load unpacked** and pick the `dist` folder.
4. After each change, press **↻** on Cubby's card and open a new tab.

> 💡 Test in a separate Chrome profile (profile picture → **Add**) so you don't
> mess with your real bookmarks.

## Making a change

1. **Comment on the issue** you want to work on so nobody else picks it up at the same time.
2. **Create a branch** from `main`:
   ```bash
   git checkout -b fix/dock-tooltip
   ```
   Use `feat/…`, `fix/…`, `docs/…` or `style/…` prefixes.
3. **Make your change** and keep it focused: one feature or fix per pull request.
4. **Check it builds:**
   ```bash
   npm run build
   ```
5. **Test it by hand** in Chrome (see the checklist below).
6. **Commit** with a clear message, e.g. `fix: dock tooltip cut off on small screens`.
7. **Push and open a pull request** against `main`. Fill in the template and add
   a screenshot or GIF for anything visual.

## Ground rules for code

Cubby's main promise is being **light and fast**, so:

- **No heavy dependencies.** Ask in an issue before adding any npm package.
- **Keep the build small.** The whole extension should stay well under 1 MB.
- **No network calls on the new tab page** unless the user turns a feature on.
- **Never send user data anywhere.** Cubby has no server.
- **Respect motion settings.** New animations must pause in battery saver and
  stop when the system has *reduce motion* turned on.
- **Bookmarks are precious.** Anything that deletes should go through
  `trash()` in `src/lib/bookmarks.ts` so it can be undone.
- TypeScript strict mode, functional Preact components and hooks. Styles live
  in the matching `.css` file.

## Manual test checklist

Before opening a PR, quickly check:

- [ ] New tab opens with no errors (right-click → Inspect → Console)
- [ ] Add, edit, delete and undo a link
- [ ] Drag a link between boards
- [ ] Ctrl + K search works
- [ ] Quick save with `Alt + Shift + S` on a normal website
- [ ] Battery saver and pause still stop the background

## Code of conduct

Be kind, be patient and assume good intent. Harassment or disrespect of any
kind isn't welcome. If something feels off, contact the maintainer through
GitHub.

## Questions?

Open an issue with the `question` label. No question is too small.
