import type { Category, Item, ItemInput } from '../types'
import { db } from './db'

export async function addItem(input: ItemInput): Promise<Item> {
  const now = Date.now()
  const item: Item = { ...input, id: crypto.randomUUID(), createdAt: now, updatedAt: now }
  await db.items.add(item)
  return item
}

export async function updateItem(id: string, patch: Partial<ItemInput>): Promise<void> {
  const changed = await db.items.update(id, { ...patch, updatedAt: Date.now() })
  if (changed === 0) throw new Error('This item no longer exists.')
}

export async function getItem(id: string): Promise<Item | undefined> {
  return db.items.get(id)
}

export async function listItems(category?: Category): Promise<Item[]> {
  const items = category
    ? await db.items.where('category').equals(category).toArray()
    : await db.items.toArray()
  return items.sort((a, b) => b.updatedAt - a.updatedAt)
}

/** Deletes the item and removes it from every outfit; outfits left empty are deleted. */
export async function deleteItem(id: string): Promise<void> {
  await db.transaction('rw', db.items, db.outfits, async () => {
    const affected = await db.outfits.where('itemIds').equals(id).toArray()
    for (const outfit of affected) {
      const remaining = outfit.itemIds.filter((x) => x !== id)
      if (remaining.length === 0) await db.outfits.delete(outfit.id)
      else await db.outfits.update(outfit.id, { itemIds: remaining })
    }
    await db.items.delete(id)
  })
}
