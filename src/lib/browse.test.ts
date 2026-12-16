import { describe, expect, it } from 'vitest'
import type { Item } from '../types'
import {
  applyFilters,
  clearAllFilters,
  defaultSettings,
  emptyFilters,
  filterCounts,
  loadBrowse,
  saveBrowse,
  sortItems,
  toggleFilter,
  totalActiveFilters,
  wornBucket,
} from './browse'
import type { Wear } from './stats'

class MemoryStorage {
  data = new Map<string, string>()
  getItem(k: string) { return this.data.get(k) ?? null }
  setItem(k: string, v: string) { this.data.set(k, v) }
}

const item = (id: string, over: Partial<Item> = {}) =>
  ({ id, name: id, category: 'top', fit: 'just-right', weather: [], createdAt: 0, updatedAt: 0, ...over }) as Item

const wear = (days: Record<string, number>, count: Record<string, number> = {}): Wear => ({
  days: new Map(Object.entries(days)),
  count: new Map(Object.entries(count)),
})

const ids = (items: Item[]) => items.map((i) => i.id)

describe('wornBucket', () => {
  it.each([
    [undefined, 'never'],
    [0, 'week'],
    [6, 'week'],
    [7, 'month'],
    [30, 'month'],
    [31, 'quarter'],
    [91, 'quarter'],
    [92, 'older'],
  ])('%s days → %s', (days, bucket) => {
    expect(wornBucket(days)).toBe(bucket)
  })
})

describe('applyFilters', () => {
  const items = [
    item('coat', { weather: ['cold', 'rain'], fit: 'loose' }),
    item('tee', { weather: ['hot'], fit: 'loose' }),
    item('knit', { weather: ['cold'], fit: 'tight' }),
    item('mac', { weather: ['rain'], fit: 'just-right' }),
  ]
  const none = wear({})

  it('widens within a group', () => {
    const f = { ...emptyFilters(), weather: ['cold', 'rain'] as const }
    expect(ids(applyFilters(items, { ...f, weather: [...f.weather] }, none))).toEqual(['coat', 'knit', 'mac'])
  })

  it('narrows across groups (Cold and Loose)', () => {
    const f = { ...emptyFilters(), weather: ['cold' as const], fit: ['loose' as const] }
    expect(ids(applyFilters(items, f, none))).toEqual(['coat'])
  })

  it('filters by last worn', () => {
    const f = { ...emptyFilters(), worn: ['never' as const, 'week' as const] }
    expect(ids(applyFilters(items, f, wear({ coat: 2, tee: 40 })))).toEqual(['coat', 'knit', 'mac'])
  })
})

describe('filterCounts', () => {
  it("counts each option against the other groups' picks", () => {
    const items = [
      item('a', { weather: ['cold'], fit: 'loose' }),
      item('b', { weather: ['cold'], fit: 'tight' }),
      item('c', { weather: ['hot'], fit: 'loose' }),
    ]
    const counts = filterCounts(items, { ...emptyFilters(), fit: ['loose'] }, wear({ a: 1 }))
    // Weather counts only look at loose items.
    expect(counts.weather).toMatchObject({ cold: 1, hot: 1, rain: 0 })
    // Fit counts ignore the fit pick itself.
    expect(counts.fit).toMatchObject({ loose: 2, tight: 1 })
    expect(counts.worn).toMatchObject({ week: 1, never: 1 })
  })
})

describe('sortItems', () => {
  const items = [
    item('b', { createdAt: 2, updatedAt: 5 }),
    item('a', { createdAt: 1, updatedAt: 9 }),
    item('c', { createdAt: 3, updatedAt: 1 }),
  ]
  const w = wear({ a: 10, b: 2 }, { a: 1, b: 4 })

  it.each([
    ['changed', ['a', 'b', 'c']],
    ['newest', ['c', 'b', 'a']],
    ['oldest', ['a', 'b', 'c']],
    ['longest', ['c', 'a', 'b']],
    ['recent', ['b', 'a', 'c']],
    ['most', ['b', 'a', 'c']],
    ['least', ['c', 'a', 'b']],
    ['name', ['a', 'b', 'c']],
  ] as const)('%s', (sort, order) => {
    expect(ids(sortItems(items, sort, w))).toEqual(order)
  })
})

describe('browse settings storage', () => {
  it('starts empty and round-trips', () => {
    const store = new MemoryStorage()
    expect(loadBrowse(store)).toEqual({ categories: {}, combined: defaultSettings() })
    const state = {
      categories: { top: { sort: 'longest' as const, filters: { ...emptyFilters(), fit: ['loose' as const] } } },
      combined: { sort: 'name' as const, filters: { ...emptyFilters(), category: ['shoes' as const] } },
    }
    saveBrowse(store, state)
    expect(loadBrowse(store)).toEqual(state)
  })

  it('drops junk', () => {
    const store = new MemoryStorage()
    store.setItem('wardrobe:browse', JSON.stringify({ categories: { top: { sort: 'zzz', filters: { fit: ['loose', 'huge'], category: ['top'] } }, hats: {} } }))
    expect(loadBrowse(store).categories).toEqual({ top: { sort: 'changed', filters: { ...emptyFilters(), fit: ['loose'] } } })
    store.setItem('wardrobe:browse', '{oops')
    expect(loadBrowse(store).combined).toEqual(defaultSettings())
  })

  it('clears every filter but keeps sorts', () => {
    const state = {
      categories: { top: { sort: 'most' as const, filters: toggleFilter(emptyFilters(), 'weather', 'cold') } },
      combined: { sort: 'name' as const, filters: toggleFilter(emptyFilters(), 'fit', 'tight') },
    }
    expect(totalActiveFilters(state, 'sections')).toBe(1)
    const cleared = clearAllFilters(state)
    expect(totalActiveFilters(cleared, 'sections') + totalActiveFilters(cleared, 'grid')).toBe(0)
    expect(cleared.categories.top?.sort).toBe('most')
    expect(cleared.combined.sort).toBe('name')
  })
})
