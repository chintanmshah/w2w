# Wardrobe PWA Baseline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An installable, offline digital-wardrobe web app for iPhone: clothing items with photos and tags, daily outfit logs, a "worn with" view, and export/import backup — all data stored on the device.

**Architecture:** Single-page React app built with Vite. All data lives in IndexedDB through Dexie; a pure data layer (`src/db`, `src/lib`) is unit-tested, and thin React screens read it with `useLiveQuery`. `vite-plugin-pwa` generates the service worker and manifest so the app runs offline after the first visit. Relative base path + hash routing so it works later from a GitHub Pages sub-path.

**Tech Stack:** Node 22, Vite, React 18+, TypeScript, Dexie 4 + `dexie-react-hooks`, `react-router` (HashRouter), `vite-plugin-pwa`, `@vite-pwa/assets-generator`, Vitest + `fake-indexeddb`.

**Spec:** `docs/superpowers/specs/2026-12-15-wardrobe-pwa-design.md`

## Global Constraints

- No network calls carrying user data; no analytics, no external fonts/CDNs. Everything is bundled.
- `vite.config.ts` uses `base: './'`; routing uses `HashRouter` (works from any sub-path).
- Data-layer tests run in Vitest's `node` environment (default). Verified: `fake-indexeddb` + Dexie store and return `Blob` correctly under Node 22. Do not run Blob-storing tests under jsdom.
- Dates are local calendar days as `YYYY-MM-DD` strings. Never derive "today" from `toISOString()`.
- Photos: full image max 1600px on the long edge, thumbnail max 400px, both `image/jpeg` at quality 0.85. Never upscale.
- Categories `top, bottom, dress, outerwear, shoes, accessory`; fits `tight, just-right, loose, doesnt-fit`; weather `hot, warm, cool, cold, rain`.
- Mobile-first CSS, respects iPhone safe-area insets; tap targets ≥ 44px.
- Commit after every task on branch `fresh-start`.

## Review Focus

1. Logging in the evening: "today" must be the phone's local date, not the UTC date (a log at 9pm in UTC−8 must not land on tomorrow). → test in Task 2.
2. Deleting an item that appears in past outfit logs: it disappears from those logs; a log left with no items is removed; no dangling ids. → test in Task 3.
3. Importing a wrong, truncated, or foreign JSON file: import fails with a readable message and the existing wardrobe is untouched. → test in Task 5.
4. Same item tapped twice into one outfit, or two outfits on the same day: item ids are de-duplicated within an outfit; "times worn" counts outfits, "last worn" is the latest date. → tests in Tasks 3 and 4.
5. Large, portrait iPhone photos: no upscaling of small images, aspect ratio preserved, portrait photos stay upright (EXIF orientation honoured). → `fitWithin` tests in Task 6; orientation is a manual check in Task 8.

---

### Task 1: Project scaffold, PWA config, test harness

**Files:**
- Create (via template): `package.json`, `index.html`, `tsconfig*.json`, `vite.config.ts`, `src/main.tsx`, `src/App.tsx`
- Create: `src/styles.css`, `public/icon.svg`, `src/smoke.test.ts`
- Modify: `.gitignore` (ensure trailing newline, add `dev-dist/`)

**Interfaces:**
- Produces: `npm test` (vitest run), `npm run build` (`tsc -b && vite build`), `npm run dev`.

- [ ] **Step 1: Scaffold** — `npm create vite@latest . -- --template react-ts` in the repo root (directory only has `.gitignore`, `docs/`, empty `backend/`/`frontend/` dirs; delete those two empty dirs first). Remove template demo assets (`src/assets`, `App.css`, counter code).
- [ ] **Step 2: Install deps** — `npm i dexie dexie-react-hooks react-router` and `npm i -D vitest fake-indexeddb vite-plugin-pwa @vite-pwa/assets-generator`.
- [ ] **Step 3: Configure Vite** — `base: './'`; `VitePWA({ registerType: 'autoUpdate', manifest: { name: 'Wardrobe', short_name: 'Wardrobe', display: 'standalone', start_url: './', scope: './', background_color: '#ffffff', theme_color: '#ffffff', icons: [192, 512 PNGs + maskable 512] }, workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'] } })`; `test: { environment: 'node', setupFiles: ['fake-indexeddb/auto'] }`. Add `"test": "vitest run"` script.
- [ ] **Step 4: Icons** — simple hanger glyph in `public/icon.svg`; generate PNGs with `npx pwa-assets-generator --preset minimal-2023 public/icon.svg` (outputs into `public/`). In `index.html`: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, `<meta name="apple-mobile-web-app-capable" content="yes">`, `<meta name="apple-mobile-web-app-status-bar-style" content="default">`, `<link rel="apple-touch-icon" href="apple-touch-icon-180x180.png">`, title `Wardrobe`.
- [ ] **Step 5: Smoke test** — `src/smoke.test.ts`: `expect(typeof indexedDB.open).toBe('function')`.
- [ ] **Step 6: Verify** — `npm test` → 1 passed; `npm run build` → succeeds and `dist/` contains `sw.js` and `manifest.webmanifest`.
- [ ] **Step 7: Commit** — `git add -A && git commit -m "Scaffold Vite React PWA with Vitest"`

### Task 2: Types, database schema, date helpers

**Files:**
- Create: `src/types.ts`, `src/db/db.ts`, `src/lib/dates.ts`, `src/lib/dates.test.ts`, `src/test/resetDb.ts`

**Interfaces:**
- Produces:
```ts
// src/types.ts
export const CATEGORIES = ['top','bottom','dress','outerwear','shoes','accessory'] as const;
export type Category = typeof CATEGORIES[number];
export const FITS = ['tight','just-right','loose','doesnt-fit'] as const;
export type Fit = typeof FITS[number];
export const WEATHERS = ['hot','warm','cool','cold','rain'] as const;
export type Weather = typeof WEATHERS[number];
export const LABELS: Record<Category | Fit | Weather, string>; // e.g. 'just-right' → 'Just right', 'doesnt-fit' → "Doesn't fit"
export interface Item { id: string; name: string; category: Category; type: string; fit: Fit;
  weather: Weather[]; tags: string[]; notes: string; photo: Blob; thumb: Blob; createdAt: number; updatedAt: number }
export type ItemInput = Omit<Item, 'id' | 'createdAt' | 'updatedAt'>;
export interface Outfit { id: string; date: string; itemIds: string[]; notes: string; createdAt: number }
export type OutfitInput = Omit<Outfit, 'id' | 'createdAt'>;
// src/db/db.ts
export class WardrobeDB extends Dexie { items!: Table<Item, string>; outfits!: Table<Outfit, string> }
export const db: WardrobeDB; // name 'wardrobe', version(1).stores({ items: 'id, category, updatedAt', outfits: 'id, date, *itemIds, createdAt' })
// src/lib/dates.ts
export function todayLocal(now?: Date): string;            // 'YYYY-MM-DD' from local getters
export function formatDate(iso: string): string;           // 'Mon, 15 Dec 2026' via toLocaleDateString(undefined, {weekday:'short', day:'numeric', month:'short', year:'numeric'})
export function daysBetween(fromIso: string, toIso: string): number; // whole local days, to − from
// src/test/resetDb.ts
export async function resetDb(): Promise<void>;           // db.delete() then db.open()
```
- Ids: `crypto.randomUUID()`.

- [ ] **Step 1: Write failing tests** in `src/lib/dates.test.ts`:
```ts
it('uses the local date, not UTC', () => {
  const lateEvening = new Date(2026, 11, 15, 23, 30); // local
  expect(todayLocal(lateEvening)).toBe('2026-12-15');
});
it('pads month and day', () => expect(todayLocal(new Date(2026, 0, 5, 9))).toBe('2026-01-05'));
it('counts days across a month boundary', () => expect(daysBetween('2026-11-28', '2026-12-03')).toBe(5));
it('formats a stored date as the same calendar day', () => expect(formatDate('2026-12-15')).toContain('15'));
```
- [ ] **Step 2: Run** `npx vitest run src/lib/dates.test.ts` → FAIL (module not found).
- [ ] **Step 3: Implement** `src/types.ts`, `src/db/db.ts`, `src/lib/dates.ts`, `src/test/resetDb.ts`. Parse ISO dates as `new Date(y, m - 1, d)` (local), never `new Date('YYYY-MM-DD')`.
- [ ] **Step 4: Run** `npx vitest run` → all pass; `npx tsc -b` → no errors.
- [ ] **Step 5: Commit** — `git add src && git commit -m "Add data types, Dexie schema, date helpers"`

### Task 3: Items and outfits repositories

**Files:**
- Create: `src/db/items.ts`, `src/db/outfits.ts`, `src/db/items.test.ts`, `src/db/outfits.test.ts`, `src/test/fixtures.ts`

**Interfaces:**
- Consumes: `db`, `Item`, `ItemInput`, `Outfit`, `OutfitInput`, `resetDb` (Task 2).
- Produces:
```ts
// src/db/items.ts
export async function addItem(input: ItemInput): Promise<Item>;
export async function updateItem(id: string, patch: Partial<ItemInput>): Promise<void>; // bumps updatedAt
export async function getItem(id: string): Promise<Item | undefined>;
export async function listItems(category?: Category): Promise<Item[]>;  // updatedAt desc
export async function deleteItem(id: string): Promise<void>;           // cascades into outfits (one rw transaction)
// src/db/outfits.ts
export async function addOutfit(input: OutfitInput): Promise<Outfit>;   // de-dupes itemIds; throws Error('An outfit needs at least one item') if empty
export async function updateOutfit(id: string, patch: Partial<OutfitInput>): Promise<void>; // same rules
export async function deleteOutfit(id: string): Promise<void>;
export async function listOutfits(): Promise<Outfit[]>;                 // date desc, then createdAt desc
export async function outfitsWithItem(itemId: string): Promise<Outfit[]>; // via *itemIds index
// src/test/fixtures.ts
export function itemInput(overrides?: Partial<ItemInput>): ItemInput;   // tiny Blobs for photo/thumb
```

- [ ] **Step 1: Write failing tests** (`beforeEach(resetDb)`):
  - `items.test.ts`: `addItem` returns item with id, `createdAt === updatedAt`; `updateItem` changes name and increases `updatedAt`; `listItems('bottom')` returns only bottoms, newest-updated first; `getItem` returns photo as a `Blob` with type `image/jpeg`.
  - `items.test.ts` — cascade: jeans in outfits A `[jeans, tee]` and B `[jeans]`; `deleteItem(jeans)` → `getItem(jeans)` undefined, outfit A `itemIds` equals `[tee]`, outfit B no longer exists.
  - `outfits.test.ts`: `addOutfit({ date:'2026-12-15', itemIds:[a, a, b], notes:'' })` stores `itemIds` `[a, b]`; `addOutfit` with `[]` rejects with `'An outfit needs at least one item'`; `updateOutfit(id, { itemIds: [] })` rejects with the same message; two outfits on the same date both listed, `listOutfits` ordered date desc; `outfitsWithItem(a)` returns only outfits containing `a`.
- [ ] **Step 2: Run** `npx vitest run src/db` → FAIL.
- [ ] **Step 3: Implement** both modules.
- [ ] **Step 4: Run** `npx vitest run` → all pass.
- [ ] **Step 5: Commit** — "Add items and outfits repositories with cascade delete"

### Task 4: Wear statistics

**Files:**
- Create: `src/lib/stats.ts`, `src/lib/stats.test.ts`

**Interfaces:**
- Consumes: `Outfit` (Task 2).
- Produces:
```ts
export interface WornWith { itemId: string; count: number; lastDate: string }
export interface WearSummary { lastWorn: string | null; timesWorn: number; wornWith: WornWith[] }
export function wearSummary(itemId: string, outfits: Outfit[]): WearSummary;
// wornWith sorted count desc, then lastDate desc; excludes itemId itself; only outfits that contain itemId count.
```

- [ ] **Step 1: Write failing tests** with plain `Outfit` literals (no DB):
  - no outfits → `{ lastWorn: null, timesWorn: 0, wornWith: [] }`.
  - jeans worn `2026-12-01` with tee, `2026-12-10` with tee+jacket, `2026-12-05` with shirt; unrelated outfit with tee only → `lastWorn '2026-12-10'`, `timesWorn 3`, `wornWith` = `[{tee,2,'2026-12-10'}, {jacket,1,'2026-12-10'}, {shirt,1,'2026-12-05'}]`.
  - two outfits on the same date both containing jeans → `timesWorn 2`.
- [ ] **Step 2: Run** `npx vitest run src/lib/stats.test.ts` → FAIL.
- [ ] **Step 3: Implement** `wearSummary`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** — "Add wear summary (last worn, worn with)"

### Task 5: Backup export and import

**Files:**
- Create: `src/lib/backup.ts`, `src/lib/backup.test.ts`

**Interfaces:**
- Consumes: `db`, `Item`, `Outfit`, `resetDb`, `itemInput`, `addItem`, `addOutfit`.
- Produces:
```ts
export class BackupError extends Error {}
export interface BackupFile { app: 'w2w-wardrobe'; version: 1; exportedAt: string;
  items: (Omit<Item, 'photo' | 'thumb'> & { photo: string; thumb: string })[]; // data URLs
  outfits: Outfit[] }
export async function exportBackup(): Promise<Blob>;                 // type 'application/json'
export async function parseBackup(text: string): Promise<{ items: Item[]; outfits: Outfit[] }>; // throws BackupError
export async function importBackup(file: Blob): Promise<{ items: number; outfits: number }>;   // parse fully, then one rw transaction: clear both tables, bulkAdd
export function backupFileName(today: string): string;               // 'wardrobe-backup-2026-12-15.json'
```
- Data URL ↔ Blob: encode with `Blob.arrayBuffer()` + base64 (`btoa` over chunks); decode with `atob` → `Uint8Array` → `new Blob([...], { type })`. No `FileReader`, no `fetch` (both must work in Node tests and Safari).
- Validation in `parseBackup`: JSON parses; `app === 'w2w-wardrobe'`; `version === 1`; every item has string id/name, known category and fit, weather ⊆ WEATHERS, data-URL photo and thumb; every outfit has id, `YYYY-MM-DD` date, non-empty itemIds that all reference items in the file. Messages: `'This file is not a wardrobe backup.'`, `'This backup was made by a newer version of the app.'`, `'The backup file is damaged.'`.

- [ ] **Step 1: Write failing tests** (`beforeEach(resetDb)`):
  - round-trip: add 2 items + 1 outfit, `exportBackup()`, `resetDb()`, `importBackup(blob)` → returns `{ items: 2, outfits: 1 }`; restored item photo is a Blob whose `arrayBuffer()` bytes equal the original's and type `image/jpeg`.
  - import replaces: existing extra item not in the backup is gone after import.
  - `importBackup(new Blob(['{"hello":1}']))` rejects with `'This file is not a wardrobe backup.'` and the 2 existing items are still there.
  - truncated JSON (export text sliced in half) rejects with `BackupError` and existing data untouched.
  - `version: 2` rejects with `'This backup was made by a newer version of the app.'`.
  - `backupFileName('2026-12-15')` → `'wardrobe-backup-2026-12-15.json'`.
- [ ] **Step 2: Run** `npx vitest run src/lib/backup.test.ts` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run` → all pass.
- [ ] **Step 5: Commit** — "Add backup export/import with validation"

### Task 6: Photo processing

**Files:**
- Create: `src/lib/image.ts`, `src/lib/image.test.ts`

**Interfaces:**
- Produces:
```ts
export const PHOTO_MAX = 1600; export const THUMB_MAX = 400;
export function fitWithin(width: number, height: number, max: number): { width: number; height: number };
export async function processPhoto(file: Blob): Promise<{ photo: Blob; thumb: Blob }>;
```

- [ ] **Step 1: Write failing tests** for `fitWithin`: `(4032, 3024, 1600)` → `{1600, 1200}`; `(3024, 4032, 1600)` → `{1200, 1600}`; `(800, 600, 1600)` → `{800, 600}` (no upscale); `(1000, 333, 400)` → `{400, 133}` (rounded).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `fitWithin`; `processPhoto` uses `createImageBitmap(file, { imageOrientation: 'from-image' })`, draws onto a canvas sized by `fitWithin` for each max, `canvas.toBlob(cb, 'image/jpeg', 0.85)`; closes the bitmap. (Not unit-tested — browser-only; verified in Task 8.)
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** — "Add photo resizing"

### Task 7: App shell, navigation, Closet screen

**Files:**
- Create: `src/App.tsx` (replace), `src/components/TabBar.tsx`, `src/components/Thumb.tsx`, `src/hooks/useObjectUrl.ts`, `src/screens/ClosetScreen.tsx`, `src/lib/storage.ts`
- Modify: `src/main.tsx`, `src/styles.css`

**Interfaces:**
- Consumes: `listItems`, `CATEGORIES`, `LABELS`.
- Produces:
```ts
// routes (HashRouter): '/' Closet, '/items/new', '/items/:id', '/items/:id/edit', '/log', '/log/:outfitId', '/history', '/settings'
export function useObjectUrl(blob: Blob | undefined): string | undefined; // createObjectURL, revoke on change/unmount
export function Thumb(props: { item: Item; size?: number; selected?: boolean; onClick?: () => void }): JSX.Element;
export async function requestPersistence(): Promise<boolean>;             // navigator.storage?.persist?.() ?? false
export async function storageEstimate(): Promise<{ usage: number; quota: number } | null>;
```

- [ ] **Step 1: Build shell** — `HashRouter`, bottom `TabBar` (Closet, Log, History, Settings) fixed with `padding-bottom: env(safe-area-inset-bottom)`; screens for not-yet-built routes render a placeholder heading. `main.tsx` calls `requestPersistence()` once.
- [ ] **Step 2: Closet screen** — `useLiveQuery(() => listItems(filter))`; category filter chips ("All" + CATEGORIES); 3-column grid of `Thumb` + name; tapping opens `/items/:id`; floating "+" to `/items/new`; empty state "No clothes yet — tap + to add your first piece."
- [ ] **Step 3: Verify** — `npx tsc -b` clean, `npm test` green, `npm run dev`, open in browser pane at a mobile viewport: tabs switch routes, empty state shows.
- [ ] **Step 4: Commit** — "Add app shell, tab bar, closet screen"

### Task 8: Item form and item detail

**Files:**
- Create: `src/screens/ItemFormScreen.tsx`, `src/screens/ItemDetailScreen.tsx`, `src/lib/itemForm.ts`, `src/lib/itemForm.test.ts`

**Interfaces:**
- Consumes: `addItem`, `updateItem`, `getItem`, `deleteItem`, `listOutfits`/`outfitsWithItem`, `wearSummary`, `processPhoto`, `formatDate`, `daysBetween`, `todayLocal`, `Thumb`.
- Produces:
```ts
export function parseTags(text: string): string[];   // split on commas, trim, lowercase, drop empty, de-dupe, keep order
export function formatTags(tags: string[]): string;  // join with ', '
export interface ItemDraft { name: string; category: Category | ''; type: string; fit: Fit | ''; weather: Weather[];
  tagsText: string; notes: string; photo?: Blob; thumb?: Blob }
export function validateItemDraft(d: ItemDraft): string[]; // 'Add a photo.', 'Give it a name.', 'Pick a category.', 'Pick a fit.'
```

- [ ] **Step 1: Write failing tests** — `parseTags(' Linen, work ,linen,, Summer ')` → `['linen', 'work', 'summer']`; `validateItemDraft` of an empty draft returns all four messages in that order; a complete draft returns `[]`.
- [ ] **Step 2: Run** `npx vitest run src/lib/itemForm.test.ts` → FAIL; implement; run → PASS.
- [ ] **Step 3: Item form** — one screen for new and edit. Photo picker: `<input type="file" accept="image/*">` (iOS offers camera or library) → `processPhoto` → preview; while processing show "Processing photo…". Category, fit as segmented buttons; weather as toggle chips; type, tags, notes as text fields. Save shows validation messages inline; on success navigate to item detail.
- [ ] **Step 4: Item detail** — large photo, name, labels, tags, notes; "Last worn: 3 days ago (Mon, 12 Dec 2026)" or "Never worn"; "Worn 5 times"; "Worn with" list grouped by category, each row `Thumb` + name + "×count", tapping goes to that item. Buttons: Edit, Delete (`confirm('Delete this item? It will also be removed from past outfit logs.')`).
- [ ] **Step 5: Verify** — tests green, `tsc -b` clean; in the browser pane add 3 items with real photos (include a portrait photo — must display upright, and a small image — must not be enlarged), edit one, delete one.
- [ ] **Step 6: Commit** — "Add item form and item detail with worn-with view"

### Task 9: Log outfit and history

**Files:**
- Create: `src/screens/LogScreen.tsx`, `src/screens/HistoryScreen.tsx`

**Interfaces:**
- Consumes: `listItems`, `addOutfit`, `updateOutfit`, `deleteOutfit`, `listOutfits`, `getItem`, `todayLocal`, `formatDate`, `Thumb`.

- [ ] **Step 1: Log screen** — `/log` (new) and `/log/:outfitId` (edit, pre-filled). Date input defaulting to `todayLocal()`; items grouped by category, tap `Thumb` to toggle (`selected` ring + count "3 selected"); notes field; Save → add/update then navigate to `/history`. Empty closet → message linking to `/items/new`. Repository errors shown inline.
- [ ] **Step 2: History screen** — `useLiveQuery(listOutfits)`; each entry: formatted date, row of thumbs, notes; tap → `/log/:id`; Delete with `confirm('Delete this outfit log?')`. Empty state "Nothing logged yet."
- [ ] **Step 3: Verify** — tests green, `tsc -b` clean; in the browser: log two outfits sharing one item, open that item → worn-with and last-worn are correct; edit a log, delete a log.
- [ ] **Step 4: Commit** — "Add outfit logging and history"

### Task 10: Settings — backup and storage

**Files:**
- Create: `src/screens/SettingsScreen.tsx`, `src/lib/share.ts`

**Interfaces:**
- Consumes: `exportBackup`, `importBackup`, `BackupError`, `backupFileName`, `todayLocal`, `storageEstimate`, `requestPersistence`.
- Produces:
```ts
export async function saveFile(blob: Blob, filename: string): Promise<void>;
// if navigator.canShare?.({ files: [file] }) → navigator.share({ files: [file] }) (iOS share sheet → "Save to Files");
// else <a download> fallback. A user-cancelled share (AbortError) is not an error.
```

- [ ] **Step 1: Settings screen** — "Export backup" → `saveFile(await exportBackup(), backupFileName(todayLocal()))`, then "Backup saved". "Import backup" → file input `accept="application/json,.json"` → `confirm('Replace everything in your wardrobe with this backup?')` → `importBackup` → "Restored N items and M outfits" or the `BackupError` message. Show storage used ("12.3 MB used") and whether storage is persistent.
- [ ] **Step 2: Verify** — tests green; `npm run build` succeeds; `npx vite preview`, then in the browser: export, delete an item, import the file → item is back; import a random `.json` → error shown, data intact; in devtools offline mode reload → app still loads.
- [ ] **Step 3: Commit** — "Add settings with backup export/import"
