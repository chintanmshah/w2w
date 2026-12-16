import { daysBetween } from './dates'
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

/** Per item: whole days since it was last worn, and how many times it has been worn. */
export interface Wear {
  days: Map<string, number>
  count: Map<string, number>
}

/** Builds the wear index from outfits, ignoring any logged for days after `today`. */
export function wearIndex(outfits: Outfit[], today: string): Wear {
  const last = new Map<string, string>()
  const count = new Map<string, number>()
  for (const outfit of outfits) {
    if (outfit.date > today) continue
    for (const id of outfit.itemIds) {
      count.set(id, (count.get(id) ?? 0) + 1)
      const prev = last.get(id)
      if (prev === undefined || outfit.date > prev) last.set(id, outfit.date)
    }
  }
  const days = new Map([...last].map(([id, date]) => [id, daysBetween(date, today)]))
  return { days, count }
}

export const MONTH_DAYS = 365 / 12

/** Rounds down to one decimal place and drops a trailing ".0" (2.57 → "2.5", 3.0 → "3"). */
function floor1(n: number): string {
  return String(Math.floor(n * 10 + 1e-9) / 10)
}

/**
 * A short "time since" label for a badge: days under a week (0d–6d), weeks under a month
 * (1w–4.2w), months under a year (1mo–11.9mo), then years (1y, 2.3y). Always rounded down.
 */
export function formatSinceWorn(days: number): string {
  if (days < 7) return `${days}d`
  if (days < MONTH_DAYS) return `${floor1(days / 7)}w`
  if (days < 365) return `${floor1(days / MONTH_DAYS)}mo`
  return `${floor1(days / 365)}y`
}
