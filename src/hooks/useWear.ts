import { useLiveQuery } from 'dexie-react-hooks'
import { listOutfits } from '../db/outfits'
import { todayLocal } from '../lib/dates'
import { wearIndex, type Wear } from '../lib/stats'

const EMPTY: Wear = { days: new Map(), count: new Map() }

/** Days since each item was last worn and how often, kept up to date as outfits change. */
export function useWear(): Wear {
  const today = todayLocal()
  return useLiveQuery(async () => wearIndex(await listOutfits(), today), [today]) ?? EMPTY
}
