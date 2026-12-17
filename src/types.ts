export const CATEGORIES = ['top', 'bottom', 'dress', 'outerwear', 'shoes', 'accessory'] as const
export type Category = (typeof CATEGORIES)[number]

export const FITS = ['tight', 'just-right', 'loose', 'doesnt-fit'] as const
export type Fit = (typeof FITS)[number]

export const WEATHERS = ['hot', 'warm', 'cool', 'cold', 'rain'] as const
export type Weather = (typeof WEATHERS)[number]

export const LABELS: Record<Category | Fit | Weather, string> = {
  top: 'Top',
  bottom: 'Bottom',
  dress: 'Dress',
  outerwear: 'Outerwear',
  shoes: 'Shoes',
  accessory: 'Accessory',
  tight: 'Tight',
  'just-right': 'Just right',
  loose: 'Loose',
  'doesnt-fit': "Doesn't fit",
  hot: 'Hot',
  warm: 'Warm',
  cool: 'Cool',
  cold: 'Cold',
  rain: 'Rain',
}

export interface Item {
  id: string
  name: string
  category: Category
  type: string
  fit: Fit
  weather: Weather[]
  tags: string[]
  notes: string
  photo: Blob
  thumb: Blob
  /** A cut-out with a see-through background, stored as PNG. Missing means an ordinary photo. */
  transparent?: boolean
  /** Draw a white outline around a cut-out. Missing means on. */
  outline?: boolean
  /** Added in bulk and not yet reviewed: fit and weather are guesses. Missing means reviewed. */
  needsDetails?: boolean
  createdAt: number
  updatedAt: number
}

export type ItemInput = Omit<Item, 'id' | 'createdAt' | 'updatedAt'>

export interface Outfit {
  id: string
  /** Local calendar day, YYYY-MM-DD. */
  date: string
  itemIds: string[]
  notes: string
  createdAt: number
}

export type OutfitInput = Omit<Outfit, 'id' | 'createdAt'>
