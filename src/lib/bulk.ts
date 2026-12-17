import { LABELS, type Category, type Item, type ItemInput } from '../types'
import type { ProcessedPhoto } from './image'

/** Names cameras and apps give photos, which say nothing about the clothing. */
const CAMERA_NAME = /^(img|image|pxl|dsc|dscn|dcim|photo|pic|screenshot|screen shot|mvimg|wp|picture|untitled)?[\s_-]*[\d\s_.:-]*$/i

/**
 * A starting name from the file name: "navy_quarter-zip.png" → "Navy quarter zip".
 * Camera-style names such as IMG_1234 become "New top".
 */
export function nameFromFile(fileName: string, category: Category): string {
  const base = fileName.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!base || CAMERA_NAME.test(base)) return `New ${LABELS[category].toLowerCase()}`
  return base.charAt(0).toUpperCase() + base.slice(1)
}

/** An item for one bulk-added photo; fit and weather wait for the review. */
export function bulkItemInput(fileName: string, category: Category, photo: ProcessedPhoto): ItemInput {
  return {
    name: nameFromFile(fileName, category),
    category,
    type: '',
    fit: 'just-right',
    weather: [],
    tags: [],
    notes: '',
    photo: photo.photo,
    thumb: photo.thumb,
    transparent: photo.transparent,
    outline: true,
    needsDetails: true,
  }
}

type Place = Pick<Item, 'createdAt' | 'id'>

const compare = (a: Place, b: Place) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)

/** Items still needing details, oldest first (the order they were added). */
export function itemsNeedingDetails(items: Item[]): Item[] {
  return items.filter((i) => i.needsDetails).sort(compare)
}

/** Where an item sits in the review order, as text for a URL; see parsePlace. */
export const placeOf = (item: Place): string => `${item.createdAt}_${item.id}`

export function parsePlace(text: string | null): Place | undefined {
  const match = /^(\d+)_(.+)$/.exec(text ?? '')
  return match ? { createdAt: Number(match[1]), id: match[2] } : undefined
}

/**
 * The next item to review after `after` (the one just saved, skipped or deleted), or the first
 * when starting. Undefined at the end of the list, even if skipped items remain.
 */
export function nextToReview(items: Item[], after?: Place): Item | undefined {
  return itemsNeedingDetails(items).find((i) => !after || compare(i, after) > 0)
}
