import { describe, expect, it } from 'vitest'
import type { Item } from '../types'
import { bulkItemInput, itemsNeedingDetails, nameFromFile, nextToReview, parsePlace, placeOf } from './bulk'

describe('nameFromFile', () => {
  it.each([
    ['navy_quarter-zip.png', 'Navy quarter zip'],
    ['Linen shirt.JPG', 'Linen shirt'],
    ['IMG_1234.HEIC', 'New top'],
    ['PXL_20261215_101112.jpg', 'New top'],
    ['Photo 2026-12-15 10.11.12.png', 'New top'],
    ['IMG_1234 copy.png', 'IMG 1234 copy'],
    ['1234.png', 'New top'],
    ['.png', 'New top'],
  ])('%s → %s', (file, name) => {
    expect(nameFromFile(file, 'top')).toBe(name)
  })

  it('uses the category in the fallback', () => {
    expect(nameFromFile('IMG_1.jpg', 'outerwear')).toBe('New outerwear')
  })
})

describe('bulkItemInput', () => {
  it('marks the item for review and keeps the cut-out flag', () => {
    const photo = { photo: new Blob(), thumb: new Blob(), transparent: true }
    expect(bulkItemInput('jeans.png', 'bottom', photo)).toMatchObject({
      name: 'Jeans',
      category: 'bottom',
      fit: 'just-right',
      weather: [],
      transparent: true,
      outline: true,
      needsDetails: true,
    })
  })
})

describe('review queue', () => {
  const item = (id: string, createdAt: number, needsDetails?: boolean) => ({ id, createdAt, needsDetails }) as Item
  const items = [item('c', 3, true), item('a', 1, true), item('x', 0), item('b', 2, true), item('d', 2, true)]

  it('lists drafts oldest first', () => {
    expect(itemsNeedingDetails(items).map((i) => i.id)).toEqual(['a', 'b', 'd', 'c'])
  })

  it('starts at the oldest and moves on from where you were', () => {
    expect(nextToReview(items)?.id).toBe('a')
    expect(nextToReview(items, { createdAt: 2, id: 'b' })?.id).toBe('d')
    expect(nextToReview(items, { createdAt: 3, id: 'c' })).toBeUndefined()
    // The item just saved or deleted is no longer a draft, but its place still counts.
    expect(nextToReview(items, { createdAt: 1, id: 'gone' })?.id).toBe('b')
  })

  it('writes and reads a place for the URL', () => {
    expect(parsePlace(placeOf({ createdAt: 17, id: 'ab_c' }))).toEqual({ createdAt: 17, id: 'ab_c' })
    expect(parsePlace(null)).toBeUndefined()
    expect(parsePlace('junk')).toBeUndefined()
  })
})
