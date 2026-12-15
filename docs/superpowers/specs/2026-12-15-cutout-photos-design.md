# Cut-out photos (transparent backgrounds) — short design

## Intent
The user makes sticker cut-outs of clothes on iPhone ("Copy Subject" / Lift Subject) and wants them
to stay transparent in the app, shown as stickers that stand out: an optional white outline plus a
drop shadow. They also want to paste a cut-out instead of only picking a file.

**Goals:** keep transparency on import; paste an image; show cut-outs whole, with a shadow and an
optional white outline chosen per item.
**Non-goals:** removing backgrounds in the app; converting clothes already added (their
transparency was discarded on import; "Change photo" replaces them).
**Anti-goals:** ordinary photos getting bigger or looking any different.

## Approaches
- Paste: **a Paste button on the photo picker** (chosen) vs. long-press Paste in a text field
  (hidden, fiddly).
- Outline: **drawn at display time with CSS** (chosen: the stored image stays clean, the look is
  easy to tune, the toggle works instantly) vs. baked into the saved image (crisp, but fixed
  forever, larger files, and carried into backups).

## Design
- **Import:** after resizing, check whether any pixel is see-through. If so, save the photo and the
  thumbnail as PNG with transparency kept; otherwise save JPEG on white exactly as today.
- **Item data:** two new fields. `transparent` is set at import and not shown. `outline` (default on)
  is the user's choice. Both are optional, so existing items and older backups need no migration:
  missing means not transparent, and outline on.
- **Add / Edit form:**
  - Next to "Choose photo", add a **Paste** button. It uses `navigator.clipboard.read()`; iOS
    shows its own Paste bubble.
  - A pasted image goes through the same import as a picked file.
  - If the clipboard has no image, show "No picture on the clipboard — copy one first."
  - Pressing Cmd/Ctrl-V on the form also works.
  - When the current photo is a cut-out, show a checkbox **"White outline"** (on by default). It is
    hidden for normal photos.
- **Display** (Closet grid, Log picker, History strips, item page, form preview):
  - Cut-outs are shown whole (not cropped), centred on a soft tile that follows Light/Dark.
  - All cut-outs get a drop shadow.
  - Cut-outs with "White outline" on also get a thin white edge that follows the garment's shape.
    It is drawn with stacked CSS `drop-shadow` filters.
- **Backup:** cut-outs export and import unchanged (PNG data URLs); the two fields round-trip.
  Backup validation accepts the fields being absent.

## Left to the builder
Exact outline thickness and shadow strength, chosen to look right on iPhone in Light and Dark mode.
Check filter performance on a full Closet grid.
