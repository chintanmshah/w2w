import { describe, expect, it } from 'vitest'
import type { Item } from '../types'
import { groupByCategory, loadClosetView, loadCollapsed, saveClosetView, saveCollapsed } from './closetView'

class MemoryStorage {
  data = new Map<string, string>()
  getItem(k: string) { return this.data.get(k) ?? null }
  setItem(k: string, v: string) { this.data.set(k, v) }
}

const item = (id: string, category: Item['category']) => ({ id, category }) as Item

describe('closet view preference', () => {
  it('defaults to category sections', () => {
    expect(loadClosetView(new MemoryStorage())).toBe('sections')
  })

  it('remembers the combined grid', () => {
    const store = new MemoryStorage()
    saveClosetView(store, 'grid')
    expect(loadClosetView(store)).toBe('grid')
  })

  it('ignores an unknown stored value', () => {
    const store = new MemoryStorage()
    store.setItem('wardrobe:closet-view', 'mosaic')
    expect(loadClosetView(store)).toBe('sections')
  })
})

describe('collapsed sections', () => {
  it('starts with everything open', () => {
    expect(loadCollapsed(new MemoryStorage()).size).toBe(0)
  })

  it('round-trips the folded categories', () => {
    const store = new MemoryStorage()
    saveCollapsed(store, new Set(['shoes', 'top']))
    expect([...loadCollapsed(store)].sort()).toEqual(['shoes', 'top'])
  })

  it('survives junk in storage', () => {
    const store = new MemoryStorage()
    store.setItem('wardrobe:closet-collapsed', '{not json')
    expect(loadCollapsed(store).size).toBe(0)
    store.setItem('wardrobe:closet-collapsed', '["top","hats"]')
    expect([...loadCollapsed(store)]).toEqual(['top'])
  })
})

describe('groupByCategory', () => {
  it('groups in category order, keeps item order and drops empty categories', () => {
    const groups = groupByCategory([item('a', 'shoes'), item('b', 'top'), item('c', 'shoes'), item('d', 'dress')])
    expect(groups.map((g) => [g.category, g.items.map((i) => i.id)])).toEqual([
      ['top', ['b']],
      ['dress', ['d']],
      ['shoes', ['a', 'c']],
    ])
  })
})
