import { describe, expect, it } from 'vitest'
import { formatTags, parseTags, validateItemDraft, type ItemDraft } from './itemForm'

const empty: ItemDraft = { name: '', category: '', type: '', fit: '', weather: [], tagsText: '', notes: '' }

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
