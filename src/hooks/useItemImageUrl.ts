import { useEffect, useState } from 'react'
import { createUrlCache } from '../lib/urlCache'
import type { Item } from '../types'

const cache = createUrlCache()

/** A stable image URL for an item's photo or thumbnail, shared and reused until the item changes. */
export function useItemImageUrl(item: Item | undefined, kind: 'photo' | 'thumb'): string | undefined {
  const key = item ? `${item.id}:${item.updatedAt}:${kind}` : undefined
  const blob = item?.[kind]
  const [url, setUrl] = useState(() => (key ? cache.peek(key) : undefined))

  useEffect(() => {
    if (!key || !blob) {
      setUrl(undefined)
      return
    }
    setUrl(cache.acquire(key, blob))
    return () => cache.release(key)
    // The key identifies the image; a new Blob object with the same key is the same picture.
  }, [key])

  return url
}
