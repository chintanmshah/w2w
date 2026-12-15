import type { Outfit } from '../types'

export interface WornWith {
  itemId: string
  count: number
  lastDate: string
}

export interface WearSummary {
  lastWorn: string | null
  timesWorn: number
  wornWith: WornWith[]
}

export function wearSummary(itemId: string, outfits: Outfit[]): WearSummary {
  let lastWorn: string | null = null
  let timesWorn = 0
  const companions = new Map<string, WornWith>()

  for (const outfit of outfits) {
    if (!outfit.itemIds.includes(itemId)) continue
    timesWorn++
    if (lastWorn === null || outfit.date > lastWorn) lastWorn = outfit.date
    for (const other of outfit.itemIds) {
      if (other === itemId) continue
      const entry = companions.get(other)
      if (!entry) companions.set(other, { itemId: other, count: 1, lastDate: outfit.date })
      else {
        entry.count++
        if (outfit.date > entry.lastDate) entry.lastDate = outfit.date
      }
    }
  }

  const wornWith = [...companions.values()].sort((a, b) =>
    a.count !== b.count ? b.count - a.count : a.lastDate < b.lastDate ? 1 : a.lastDate > b.lastDate ? -1 : 0,
  )
  return { lastWorn, timesWorn, wornWith }
}
