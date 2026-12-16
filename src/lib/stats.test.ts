import { describe, expect, it } from 'vitest'
import type { Outfit } from '../types'
import { formatSinceWorn, wearIndex, wearSummary } from './stats'

let n = 0
const outfit = (date: string, itemIds: string[]): Outfit => ({
  id: `o${++n}`,
  date,
  itemIds,
  notes: '',
  createdAt: n,
})

describe('wearSummary', () => {
  it('is empty for an item never worn', () => {
    expect(wearSummary('jeans', [])).toEqual({ lastWorn: null, timesWorn: 0, wornWith: [] })
  })

  it('reports last worn, times worn, and companions by count then recency', () => {
    const outfits = [
      outfit('2026-12-01', ['jeans', 'tee']),
      outfit('2026-12-10', ['jeans', 'tee', 'jacket']),
      outfit('2026-12-05', ['shirt', 'jeans']),
      outfit('2026-12-12', ['tee']),
    ]
    expect(wearSummary('jeans', outfits)).toEqual({
      lastWorn: '2026-12-10',
      timesWorn: 3,
      wornWith: [
        { itemId: 'tee', count: 2, lastDate: '2026-12-10' },
        { itemId: 'jacket', count: 1, lastDate: '2026-12-10' },
        { itemId: 'shirt', count: 1, lastDate: '2026-12-05' },
      ],
    })
  })

  it('counts two outfits on the same day separately', () => {
    const outfits = [outfit('2026-12-10', ['jeans']), outfit('2026-12-10', ['jeans', 'tee'])]
    expect(wearSummary('jeans', outfits).timesWorn).toBe(2)
  })
})

describe('wearIndex', () => {
  const o = (date: string, itemIds: string[]) => ({ id: date, date, itemIds, notes: '', createdAt: 0 })

  it('counts wears and days since the latest past wear, skipping future logs', () => {
    const wear = wearIndex(
      [o('2026-01-05', ['a', 'b']), o('2026-02-01', ['a']), o('2026-03-01', ['b', 'c'])],
      '2026-02-15',
    )
    expect(Object.fromEntries(wear.days)).toEqual({ a: 14, b: 41 })
    expect(Object.fromEntries(wear.count)).toEqual({ a: 2, b: 1 })
  })
})

describe('formatSinceWorn', () => {
  it.each([
    [0, '0d'],
    [1, '1d'],
    [6, '6d'],
    [7, '1w'],
    [17, '2.4w'],
    [18, '2.5w'],
    [30, '4.2w'],
    [31, '1mo'],
    [45, '1.4mo'],
    [364, '11.9mo'],
    [365, '1y'],
    [600, '1.6y'],
    [730, '2y'],
  ])('%i days → %s', (days, label) => {
    expect(formatSinceWorn(days)).toBe(label)
  })
})
