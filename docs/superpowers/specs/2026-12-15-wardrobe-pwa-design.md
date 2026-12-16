# Digital Wardrobe PWA — Baseline Design

## Intent

A personal digital wardrobe that lives entirely on the user's iPhone. The user photographs each piece of clothing, tags it, logs what they wear each day, and can pick any item to see what they have worn it with. No server, no account: photos and data never leave the phone except in a backup file the user exports themselves.

## Goals (baseline)

- Add, view, edit, delete clothing items: photo, name, category, type, fit, weather, free-form tags, notes.
- Log an outfit: a date plus the items worn. Edit and delete past logs.
- Item detail shows when it was last worn, how often, and every item it has been worn with (with counts).
- Export everything (data + photos) to one file; import it back to restore.
- Installable to the iPhone home screen and fully usable offline once installed.

## Non-goals (for now)

- Hosting/deployment (GitHub Pages comes later), app icons polish.
- Outfit suggestions, weather lookups, sync between devices, multiple users.

## Anti-goals

- Any network call carrying the user's photos or data.
- Losing data: a bad import must never wipe the existing wardrobe.

## Constraints

- Target: Safari on iPhone, added to the home screen (own storage, not subject to Safari's 7-day eviction).
- Must work when served from a sub-path (GitHub Pages `/<repo>/`), so relative base and hash routing.
- Photos from the camera are large; shrink on import to keep storage small.

## Approaches considered

1. **PWA served over LAN from the Mac (user's first idea)** — rejected: a plain `http://192.168.x.x` address is not a secure context, so iOS will not install a service worker and the app would never run offline.
2. **PWA with a local self-signed certificate** — works, but needs a root certificate installed on the phone and renewed; fiddly.
3. **Native iOS app** — sturdiest, but sideloading onto a personal iPhone is a hassle.
4. **PWA hosted on a static HTTPS host (GitHub Pages), data in on-device IndexedDB** — **chosen** by the user. The host only serves the app code; data stays on the phone. Paired with an export/import feature as the safety net.

## Decided

- Platform: iPhone, home-screen web app. Hosting later on GitHub Pages.
- Export/import backup feature.

## Builder's calls (made by Claude, open to change)

- Stack: Vite + React + TypeScript, Dexie over IndexedDB, `vite-plugin-pwa`, Vitest.
- Categories: top, bottom, dress, outerwear, shoes, accessory. Free-text `type` for specifics (jeans, skirt, shirt).
- Fit: tight, just right, loose, doesn't fit. Weather (multi-select): hot, warm, cool, cold, rain.
- "Last worn" and "worn with" are derived from outfit logs, never stored on the item.
- Photos resized on import to max 1600px (JPEG 0.85) plus a 400px thumbnail.
- Deleting an item removes it from past logs; a log left with no items is deleted.
- Import replaces all data, only after the file is fully validated, in one transaction.
- Backup format: one JSON file with photos as base64 data URLs.
- Screens: Closet, Log, History, Settings (bottom tab bar), plus Item detail and Item form.

## Changes after the baseline

- Export is two taps (prepare, then save) so iOS still allows the share sheet; falls back to a download.
- A banner asks people to use the Home Screen app, since its storage is separate from Safari's.
- Transparent photos get a white background; very large photos (over 16 MP) decode straight at 1600px.
- Backups are written piece by piece; import removes repeated item ids and rejects duplicate outfit ids.
- New versions wait for the user to tap Reload (service worker in prompt mode) and are checked whenever the app returns to the foreground.
- The closet filter, its scroll position and an unsaved outfit log survive moving between screens.
- Theme setting: System (follows the phone), Light or Dark; stored on the device and applied before first paint.
- Settings → About shows the running build (commit, build time) and compares it with the published `version.json`.
- Cut-out photos keep their transparency (stored as PNG) and can be pasted; they show whole, floating with no tile on every screen, with a drop shadow and an optional per-item white outline. See `2026-12-15-cutout-photos-design.md`.
