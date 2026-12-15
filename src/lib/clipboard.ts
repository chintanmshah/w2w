const NO_PICTURE = 'No picture on the clipboard — copy one first.'
const CANT_READ = "Couldn't read the clipboard."

/**
 * Reads the first picture on the clipboard (e.g. a cut-out from iPhone's "Copy Subject").
 * Must be called from a tap: iOS then shows its own "Paste" bubble to allow it.
 */
export async function readClipboardImage(clipboard: Pick<Clipboard, 'read'> | undefined): Promise<Blob> {
  if (!clipboard?.read) throw new Error(CANT_READ)
  let items: ClipboardItems
  try {
    items = await clipboard.read()
  } catch {
    throw new Error(CANT_READ)
  }
  for (const item of items) {
    const type = item.types.find((t) => t.startsWith('image/'))
    if (type) return item.getType(type)
  }
  throw new Error(NO_PICTURE)
}

/** The picture in a paste event (Cmd/Ctrl-V), or null when there isn't one. */
export function imageFromPaste(data: DataTransfer | null): File | null {
  if (!data) return null
  return Array.from(data.files).find((f) => f.type.startsWith('image/')) ?? null
}

function isTextField(target: EventTarget | null): boolean {
  const el = target as { tagName?: string; isContentEditable?: boolean } | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || !!el.isContentEditable)
}

/**
 * The photo a Cmd/Ctrl-V should load into the item form, or null to leave the paste alone:
 * when busy (processing, saving, still loading the item), or when pasting text-with-a-picture
 * into a text field, where the text is what the person meant.
 */
export function pastedPhoto(data: DataTransfer | null, target: EventTarget | null, busy: boolean): File | null {
  if (busy) return null
  if (isTextField(target) && data?.types.includes('text/plain')) return null
  return imageFromPaste(data)
}
