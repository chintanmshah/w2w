import Dexie, { type Table } from 'dexie'
import type { Item, Outfit } from '../types'

export class WardrobeDB extends Dexie {
  items!: Table<Item, string>
  outfits!: Table<Outfit, string>

  constructor() {
    super('wardrobe')
    this.version(1).stores({
      items: 'id, category, updatedAt',
      outfits: 'id, date, *itemIds, createdAt',
    })
  }
}

export const db = new WardrobeDB()
