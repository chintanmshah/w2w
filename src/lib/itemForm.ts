import type { Category, Fit, Item, ItemInput, Weather } from '../types'

export interface ItemDraft {
  name: string
  category: Category | ''
  type: string
  fit: Fit | ''
  weather: Weather[]
  tagsText: string
  notes: string
  photo?: Blob
  thumb?: Blob
  transparent: boolean
  outline: boolean
}

export const EMPTY_DRAFT: ItemDraft = {
  name: '',
  category: '',
  type: '',
  fit: '',
  weather: [],
  tagsText: '',
  notes: '',
  transparent: false,
  outline: true,
}

export function parseTags(text: string): string[] {
  const seen = new Set<string>()
  for (const raw of text.split(',')) {
    const tag = raw.trim().toLowerCase()
    if (tag) seen.add(tag)
  }
  return [...seen]
}

export function formatTags(tags: string[]): string {
  return tags.join(', ')
}

export function validateItemDraft(d: ItemDraft): string[] {
  const errors: string[] = []
  if (!d.photo || !d.thumb) errors.push('Add a photo.')
  if (!d.name.trim()) errors.push('Give it a name.')
  if (!d.category) errors.push('Pick a category.')
  if (!d.fit) errors.push('Pick a fit.')
  return errors
}

export function draftFromItem(item: Item): ItemDraft {
  return {
    name: item.name,
    category: item.category,
    type: item.type,
    fit: item.fit,
    weather: item.weather,
    tagsText: formatTags(item.tags),
    notes: item.notes,
    photo: item.photo,
    thumb: item.thumb,
    transparent: item.transparent ?? false,
    outline: item.outline ?? true,
  }
}

/** CSS classes for showing an item's photo: '' for ordinary photos, 'cutout' (+ ' outline'). */
export function cutoutClass(item: { transparent?: boolean; outline?: boolean }): string {
  if (!item.transparent) return ''
  return item.outline === false ? 'cutout' : 'cutout outline'
}

/** Call only after validateItemDraft returned no errors. */
export function inputFromDraft(d: ItemDraft): ItemInput {
  return {
    name: d.name.trim(),
    category: d.category as Category,
    type: d.type.trim(),
    fit: d.fit as Fit,
    weather: d.weather,
    tags: parseTags(d.tagsText),
    notes: d.notes.trim(),
    photo: d.photo!,
    thumb: d.thumb!,
    transparent: d.transparent,
    outline: d.outline,
  }
}
