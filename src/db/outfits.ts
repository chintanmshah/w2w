import type { Outfit, OutfitInput } from '../types'
import { db } from './db'

const EMPTY_OUTFIT = 'An outfit needs at least one item'

function cleanItemIds(ids: string[]): string[] {
  const unique = [...new Set(ids)]
  if (unique.length === 0) throw new Error(EMPTY_OUTFIT)
  return unique
}

export function sortOutfits(outfits: Outfit[]): Outfit[] {
  return [...outfits].sort((a, b) =>
    a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1,
  )
}

export async function addOutfit(input: OutfitInput): Promise<Outfit> {
  const outfit: Outfit = {
    ...input,
    itemIds: cleanItemIds(input.itemIds),
    id: crypto.randomUUID(),
    createdAt: Date.now(),
  }
  await db.outfits.add(outfit)
  return outfit
}

export async function updateOutfit(id: string, patch: Partial<OutfitInput>): Promise<void> {
  const changes = { ...patch }
  if (changes.itemIds) changes.itemIds = cleanItemIds(changes.itemIds)
  const changed = await db.outfits.update(id, changes)
  if (changed === 0) throw new Error('This outfit no longer exists.')
}

export async function deleteOutfit(id: string): Promise<void> {
  await db.outfits.delete(id)
}

export async function getOutfit(id: string): Promise<Outfit | undefined> {
  return db.outfits.get(id)
}

export async function listOutfits(): Promise<Outfit[]> {
  return sortOutfits(await db.outfits.toArray())
}

export async function outfitsWithItem(itemId: string): Promise<Outfit[]> {
  return sortOutfits(await db.outfits.where('itemIds').equals(itemId).toArray())
}
