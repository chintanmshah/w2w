import { beforeEach, describe, expect, it } from 'vitest'
import { clearLogDraft, loadLogDraft, parseCategory, saveLogDraft } from './drafts'

class MemoryStorage {
  data = new Map<string, string>()
  getItem(k: string) { return this.data.get(k) ?? null }
  setItem(k: string, v: string) { this.data.set(k, v) }
  removeItem(k: string) { this.data.delete(k) }
}

let store: MemoryStorage
beforeEach(() => { store = new MemoryStorage() })

describe('log draft', () => {
  it('returns nothing when no draft was saved', () => {
    expect(loadLogDraft(store)).toBeNull()
  })

  it('round-trips a half-finished log', () => {
    saveLogDraft(store, { date: '2026-12-15', selected: ['a', 'b'], notes: 'office' })
    expect(loadLogDraft(store)).toEqual({ date: '2026-12-15', selected: ['a', 'b'], notes: 'office' })
  })

  it('is gone after clearing', () => {
    saveLogDraft(store, { date: '2026-12-15', selected: ['a'], notes: '' })
    clearLogDraft(store)
    expect(loadLogDraft(store)).toBeNull()
  })

  it('ignores a corrupted draft', () => {
    store.setItem('wardrobe:log-draft', '{"date":5')
    expect(loadLogDraft(store)).toBeNull()
    store.setItem('wardrobe:log-draft', '{"date":"2026-12-15","selected":"a","notes":""}')
    expect(loadLogDraft(store)).toBeNull()
  })
})

describe('parseCategory', () => {
  it('accepts a known category', () => expect(parseCategory('bottom')).toBe('bottom'))
  it('treats anything else as no filter', () => {
    expect(parseCategory(null)).toBeUndefined()
    expect(parseCategory('hats')).toBeUndefined()
  })
})
