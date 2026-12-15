import { beforeEach, describe, expect, it } from 'vitest'
import { createUrlCache } from './urlCache'

let created: number
let revoked: string[]
let cache: ReturnType<typeof createUrlCache>

beforeEach(() => {
  created = 0
  revoked = []
  cache = createUrlCache(
    () => `blob:${++created}`,
    (url) => revoked.push(url),
  )
})

const blob = () => new Blob(['x'])

describe('url cache', () => {
  it('reuses the URL for the same key even when the Blob object is new (no flicker)', () => {
    const a = cache.acquire('item1:100', blob())
    const b = cache.acquire('item1:100', blob())
    expect(b).toBe(a)
    expect(created).toBe(1)
  })

  it('revokes only after the last user releases it', () => {
    const url = cache.acquire('item1:100', blob())
    cache.acquire('item1:100', blob())
    cache.release('item1:100')
    expect(revoked).toEqual([])
    cache.release('item1:100')
    expect(revoked).toEqual([url])
    expect(cache.peek('item1:100')).toBeUndefined()
  })

  it('gives a changed item (new key) its own URL', () => {
    const before = cache.acquire('item1:100', blob())
    const after = cache.acquire('item1:200', blob())
    expect(after).not.toBe(before)
  })

  it('ignores releasing an unknown key', () => {
    expect(() => cache.release('nope')).not.toThrow()
  })
})
