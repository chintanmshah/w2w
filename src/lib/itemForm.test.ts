import { describe, expect, it } from 'vitest'
import { cutoutClass, draftFromItem, formatTags, inputFromDraft, parseTags, validateItemDraft, type ItemDraft } from './itemForm'
import type { Item } from '../types'

const empty: ItemDraft = { name: '', category: '', type: '', fit: '', weather: [], tagsText: '', notes: '', transparent: false, outline: true }

describe('parseTags', () => {
  it('trims, lowercases, drops blanks and duplicates, keeps order', () => {
    expect(parseTags(' Linen, work ,linen,, Summer ')).toEqual(['linen', 'work', 'summer'])
  })

  it('returns no tags for blank text', () => {
    expect(parseTags('   ')).toEqual([])
  })
})

describe('formatTags', () => {
  it('joins with comma and space', () => {
    expect(formatTags(['linen', 'work'])).toBe('linen, work')
  })
})

describe('validateItemDraft', () => {
  it('lists every missing required field in order', () => {
    expect(validateItemDraft(empty)).toEqual(['Add a photo.', 'Give it a name.', 'Pick a category.', 'Pick a fit.'])
  })

  it('treats a whitespace-only name as missing', () => {
    const d = { ...empty, name: '  ', category: 'top', fit: 'loose', photo: new Blob(), thumb: new Blob() } as ItemDraft
    expect(validateItemDraft(d)).toEqual(['Give it a name.'])
  })

  it('accepts a complete draft', () => {
    const d: ItemDraft = { ...empty, name: 'Tee', category: 'top', fit: 'loose', photo: new Blob(), thumb: new Blob() }
    expect(validateItemDraft(d)).toEqual([])
  })
})

const oldItem: Item = {
  id: 'i1', name: 'Tee', category: 'top', type: '', fit: 'loose', weather: [], tags: [], notes: '',
  photo: new Blob(), thumb: new Blob(), createdAt: 1, updatedAt: 1,
}

describe('cut-out fields', () => {
  it('reads an item saved before cut-outs existed as an ordinary photo with the outline on', () => {
    const d = draftFromItem(oldItem)
    expect(d.transparent).toBe(false)
    expect(d.outline).toBe(true)
  })

  it('keeps a saved outline choice', () => {
    expect(draftFromItem({ ...oldItem, transparent: true, outline: false })).toMatchObject({ transparent: true, outline: false })
  })

  it('saves both fields', () => {
    const d = { ...draftFromItem(oldItem), transparent: true, outline: false }
    expect(inputFromDraft(d)).toMatchObject({ transparent: true, outline: false })
  })
})

describe('cutoutClass', () => {
  it('is empty for an ordinary photo, whatever the outline setting', () => {
    expect(cutoutClass({})).toBe('')
    expect(cutoutClass({ transparent: false, outline: true })).toBe('')
  })

  it('marks a cut-out, with the outline on unless turned off', () => {
    expect(cutoutClass({ transparent: true })).toBe('cutout outline')
    expect(cutoutClass({ transparent: true, outline: true })).toBe('cutout outline')
    expect(cutoutClass({ transparent: true, outline: false })).toBe('cutout')
  })
})
