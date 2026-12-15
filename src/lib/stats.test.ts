import { describe, expect, it } from 'vitest'
import type { Outfit } from '../types'
import { wearSummary } from './stats'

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
