/**
 * Shares one object URL per key (e.g. "itemId:updatedAt:thumb") between everything showing it.
 * Live queries hand back new Blob objects after every database change; keying by item version
 * instead of Blob identity keeps the same URL, so images don't reload and flicker.
 */
export function createUrlCache(
  create: (blob: Blob) => string = (b) => URL.createObjectURL(b),
  revoke: (url: string) => void = (u) => URL.revokeObjectURL(u),
) {
  const entries = new Map<string, { url: string; refs: number }>()
  return {
    peek(key: string): string | undefined {
      return entries.get(key)?.url
    },
    acquire(key: string, blob: Blob): string {
      const entry = entries.get(key)
      if (entry) {
        entry.refs++
        return entry.url
      }
      const url = create(blob)
      entries.set(key, { url, refs: 1 })
      return url
    },
    release(key: string): void {
      const entry = entries.get(key)
      if (!entry) return
      if (--entry.refs > 0) return
      entries.delete(key)
      revoke(entry.url)
    },
  }
}
