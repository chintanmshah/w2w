<p align="center">
  <img src="public/icon.svg" width="96" alt="Wardrobe icon" />
</p>

<h1 align="center">Wardrobe</h1>

<p align="center">
  A digital wardrobe that lives on your phone.<br />
  Photograph your clothes, log what you wear, and see what goes with what.
</p>

<p align="center">
  <a href="https://chintanmshah.github.io/w2w/"><strong>Open the app →</strong></a>
</p>

---

## What it does

- **Closet**: a photo grid of everything you own, filterable by category.
- **Items**: each piece has a photo, name, category, type (jeans, skirt…), fit, the weather it suits, tags and notes. Add, edit or delete any of it.
- **Cut-outs**: paste or pick a sticker cut-out (iPhone's "Copy Subject") and it keeps its transparent background, shown with a drop shadow and an optional white outline.
- **Daily log**: record what you wore on any day: pick a date, tap the items.
- **Worn with**: open any item to see when you last wore it, how often, and everything you've paired it with, ranked by how often.
- **History**: every outfit you've logged, editable.
- **Backup**: export everything (photos included) to a single file, and import it back.
- **Appearance**: System, Light or Dark theme in Settings. System follows your phone's setting.
- **Updates**: when a new version is published, a banner offers **Reload** (nothing reloads while you're mid-edit). Settings → About shows the version you're running (commit and build time), checks it against the published one, and has a **Check for updates** button.

## Private by design

There is no server, no account and no tracking. The website only delivers the app's code; your photos and data are stored **on your device** (in the browser's IndexedDB) and never leave it, except in backup files you export yourself.

That also means: **if you lose or reset your phone, your wardrobe goes with it.** Export a backup now and then, and keep it somewhere safe like iCloud Drive.

## Install on iPhone

1. Open **https://chintanmshah.github.io/w2w/** in Safari.
2. Tap **Share → Add to Home Screen**.
3. Open Wardrobe from the new Home Screen icon **from then on**.

After the first launch it works fully offline. When you reopen it, it checks for a new version in the background and offers a **Reload** banner if there is one.

> **Use the Home Screen icon, not the Safari tab.** On iOS, an app added to the Home Screen gets its own storage, separate from Safari's. Anything you add in a Safari tab stays there and won't show up in the Home Screen app. Home Screen apps are also protected from Safari's habit of clearing data for sites you haven't visited in a while.

## Development

Requires Node 22+.

```bash
npm install
npm run dev        # dev server at http://localhost:5173
npm test           # unit tests (Vitest + fake-indexeddb), run in America/Los_Angeles time
npm run build      # type-check and production build into dist/
npm run preview    # serve the production build (service worker included)
```

To try it on your phone while developing, note that iOS only enables offline mode over HTTPS (or `localhost`), so a LAN address like `http://192.168.x.x:5173` works for poking around but won't install as an offline app.

### Deploying

The live app is served by GitHub Pages from the `gh-pages` branch, which holds only the built files.

```bash
npm run deploy
```

This builds the app and pushes `dist/` as a new commit on `gh-pages` (it refuses to run with uncommitted changes, so each deploy matches a commit). Every build also publishes a small `version.json` (commit and build time); the app compares itself with it in Settings → About. Local builds made with uncommitted changes show the commit with a `-dirty` suffix, and the dev server is labelled "(development)". In the repository's **Settings → Pages**, the source should be **Deploy from a branch → `gh-pages` / root**.

Installed copies pick up the new version the next time they're opened and show the Reload banner.

### Project layout

```
src/
  db/          Dexie database, items and outfits repositories
  lib/         pure logic: dates, wear stats, backup, photo resizing, sharing, theme, version
  screens/     Closet, Item detail/form, Log, History, Settings
  hooks/       image URL and theme hooks
  components/  tab bar, thumbnails, install and update banners
docs/superpowers/   design notes and the implementation plan
```

### Tech

[Vite](https://vite.dev) · [React](https://react.dev) · TypeScript · [Dexie](https://dexie.org) (IndexedDB) · [vite-plugin-pwa](https://vite-pwa-org.netlify.app) · [Vitest](https://vitest.dev)

## License

[MIT](LICENSE)
