import { describe, expect, it } from 'vitest'
import { imageFromPaste, readClipboardImage } from './clipboard'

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
