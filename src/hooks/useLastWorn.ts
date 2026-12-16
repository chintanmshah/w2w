import { useLiveQuery } from 'dexie-react-hooks'
import { listOutfits } from '../db/outfits'
import { daysBetween, todayLocal } from '../lib/dates'
import { formatSinceWorn, lastWornByItem } from '../lib/stats'

/** A badge label per item ("3d", "2.5w", …) for time since it was last worn; undefined if never logged. */
export function useLastWornLabel(): (itemId: string) => string | undefined {
  const outfits = useLiveQuery(() => listOutfits())
  const today = todayLocal()
  const last = lastWornByItem(outfits ?? [], today)
  return (itemId) => {
    const date = last.get(itemId)
    return date === undefined ? undefined : formatSinceWorn(daysBetween(date, today))
  }
}
