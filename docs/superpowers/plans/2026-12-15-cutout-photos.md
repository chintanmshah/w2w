# Cut-out Photos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep transparency of cut-out photos, allow pasting an image, and show cut-outs whole with
a drop shadow plus an optional per-item white outline.

**Architecture:**
- The import pipeline (`src/lib/image.ts`) detects alpha and picks PNG or JPEG.
- Two optional item fields, `transparent` and `outline`, flow through the form draft, the database
  and backups.
- Display is driven by a CSS class computed from the item.

**Tech Stack:** React 19, Dexie 4, Vitest (node + fake-indexeddb), CSS filters.

**Spec:** `docs/superpowers/specs/2026-12-15-cutout-photos-design.md`

## Global Constraints
- Ordinary (opaque) photos keep today's behaviour exactly: JPEG at quality 0.85 on white,
  and cropped thumbnails.
- No database schema or version change: the new fields are optional and unindexed.
- Backup `version` stays 1; items without the fields import as `transparent: false` with the
  outline on.
- Outline default: on.

## Review Focus
- An existing item (no fields) is edited and saved: it must stay non-transparent and save without
  errors.
- A transparent photo is replaced by an opaque one on edit: `transparent` must become false and the
  checkbox must disappear.
- Paste is attempted with text-only clipboard, or with the permission refused: show a readable
  message, no crash.
- A backup containing `transparent: "yes"` (wrong type) is reported as damaged.
- Cmd-V while typing in the Name field must paste text normally, not replace the photo.

---

### Task 1: Keep transparency on import
**Files:** Modify `src/lib/image.ts`; Test `src/lib/image.test.ts`
**Produces:**
- `hasTransparency(rgba: Uint8ClampedArray): boolean`
- `processPhoto(file) → { photo, thumb, transparent }`

- [ ] Write the tests:
  - `hasTransparency` is false for all-255 alpha;
  - it is true when one pixel has alpha 254;
  - it is false for an empty array.
- [ ] Run them and watch them fail.
- [ ] Implement:
  - Draw once at photo size without the white fill and scan its alpha channel.
  - When transparent, render both sizes as `image/png` with no fill; otherwise use today's
    JPEG path.
- [ ] Run the tests until they pass, then commit.

### Task 2: Item fields, form draft, backups
**Files:** Modify `src/types.ts`, `src/lib/itemForm.ts`, `src/lib/backup.ts`;
Tests in `itemForm.test.ts` and `backup.test.ts`.
**Produces:**
- `Item.transparent?: boolean`, `Item.outline?: boolean`
- `ItemDraft.transparent: boolean`, `ItemDraft.outline: boolean`
- `cutoutClass(item: { transparent?: boolean; outline?: boolean }): string`, returning
  `''`, `'cutout'` or `'cutout outline'`

- [ ] Write the tests:
  - `draftFromItem` on an item without the fields gives transparent false and outline true;
  - `inputFromDraft` carries both fields;
  - `cutoutClass` covers its three cases (a missing `outline` means on);
  - a backup round-trips `transparent: true, outline: false`;
  - an old-style item without the fields imports;
  - `transparent: "yes"` is reported as damaged.
- [ ] Run them and watch them fail; implement; run them until they pass; commit.

### Task 3: Paste and the outline checkbox
**Files:** Create `src/lib/clipboard.ts` and its tests; Modify `src/screens/ItemFormScreen.tsx`
**Produces:**
- `readClipboardImage(clipboard: Pick<Clipboard, 'read'>): Promise<Blob>`. It throws an Error with
  "No picture on the clipboard — copy one first." when there is no image, and "Couldn't read the
  clipboard." when reading is refused or fails.
- `imageFromPaste(data: DataTransfer | null): File | null`

- [ ] Write the tests with fake clipboards: an image is preferred over text; text-only clipboard
  throws the "no picture" message; a rejected read throws the "couldn't read" message.
  `imageFromPaste` returns null for text-only data.
- [ ] Run them and watch them fail; implement.
- [ ] Wire up the form:
  - Add a Paste button.
  - Add a document `paste` listener that acts only when the clipboard data contains an image, so
    pasting text into a field still works.
  - Both go through the same `usePhoto(blob)` path as the file picker.
  - Show a "White outline" checkbox only when `draft.transparent` is true.
- [ ] Run the tests until they pass; commit.

### Task 4: Display cut-outs
**Files:** Modify `src/components/Thumb.tsx`, `src/screens/ItemDetailScreen.tsx`,
`src/screens/ItemFormScreen.tsx` (preview) and `src/styles.css`.

- [ ] Apply the class from `cutoutClass` to the thumbnail, the item-page photo and the form
  preview.
- [ ] Style the classes:
  - `.cutout` uses `object-fit: contain`, a soft tile background and padding, and a drop-shadow
    filter.
  - `.cutout.outline` adds stacked white `drop-shadow` filters.
- [ ] Check in the browser at 375px wide in Light and Dark mode with a generated transparent PNG,
  pasted and picked. Commit.
