import { describe, expect, it } from 'vitest'
import { imageFromPaste, pastedPhoto, readClipboardImage } from './clipboard'

function clipboardItem(types: Record<string, Blob>) {
  return {
    types: Object.keys(types),
    getType: async (t: string) => types[t],
  } as unknown as ClipboardItem
}

const png = new Blob(['png'], { type: 'image/png' })
const text = new Blob(['hello'], { type: 'text/plain' })

describe('readClipboardImage', () => {
  it('returns the picture when the clipboard has one, even next to text', async () => {
    const clipboard = { read: async () => [clipboardItem({ 'text/plain': text, 'image/png': png })] }
    expect(await readClipboardImage(clipboard)).toBe(png)
  })

  it('says so when the clipboard has only text', async () => {
    const clipboard = { read: async () => [clipboardItem({ 'text/plain': text })] }
    await expect(readClipboardImage(clipboard)).rejects.toThrow('No picture on the clipboard — copy one first.')
  })

  it('explains when the clipboard cannot be read (e.g. the Paste bubble was dismissed)', async () => {
    const clipboard = { read: async () => { throw new DOMException('denied', 'NotAllowedError') } }
    await expect(readClipboardImage(clipboard)).rejects.toThrow("Couldn't read the clipboard.")
  })

  it('explains when the browser cannot read pictures from the clipboard at all', async () => {
    await expect(readClipboardImage(undefined)).rejects.toThrow("Couldn't read the clipboard.")
  })
})

describe('imageFromPaste', () => {
  const data = (files: File[]) => ({ files } as unknown as DataTransfer)

  it('returns a pasted picture', () => {
    const f = new File(['x'], 'a.png', { type: 'image/png' })
    expect(imageFromPaste(data([f]))).toBe(f)
  })

  it('ignores a paste with no picture, so text still pastes into fields', () => {
    expect(imageFromPaste(data([]))).toBeNull()
    expect(imageFromPaste(data([new File(['x'], 'a.txt', { type: 'text/plain' })]))).toBeNull()
    expect(imageFromPaste(null)).toBeNull()
  })
})

describe('pastedPhoto', () => {
  const png = new File(['x'], 'a.png', { type: 'image/png' })
  const data = (files: File[], types: string[]) => ({ files, types } as unknown as DataTransfer)
  const field = { tagName: 'INPUT', isContentEditable: false } as unknown as EventTarget
  const page = { tagName: 'DIV', isContentEditable: false } as unknown as EventTarget

  it('takes a pasted picture when not typing in a field', () => {
    expect(pastedPhoto(data([png], ['Files']), page, false)).toBe(png)
  })

  it('takes a picture pasted into a field when there is no text with it', () => {
    expect(pastedPhoto(data([png], ['Files']), field, false)).toBe(png)
  })

  it('leaves text-and-picture pastes into a field alone, so the text goes in', () => {
    expect(pastedPhoto(data([png], ['text/plain', 'Files']), field, false)).toBeNull()
    const textarea = { tagName: 'TEXTAREA', isContentEditable: false } as unknown as EventTarget
    expect(pastedPhoto(data([png], ['text/plain', 'Files']), textarea, false)).toBeNull()
  })

  it('ignores pastes while a photo is processing, saving or the item is still loading', () => {
    expect(pastedPhoto(data([png], ['Files']), page, true)).toBeNull()
  })
})
