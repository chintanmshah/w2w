import { CATEGORIES, type Category, type Item } from '../types'

/** 'sections': one collapsible, sideways-scrolling row per category. 'grid': every item in one grid with filter chips. */
export const CLOSET_VIEWS = ['sections', 'grid'] as const
export type ClosetView = (typeof CLOSET_VIEWS)[number]

const VIEW_KEY = 'wardrobe:closet-view'
const COLLAPSED_KEY = 'wardrobe:closet-collapsed'
type KV = Pick<Storage, 'getItem' | 'setItem'>

export function loadClosetView(store: KV): ClosetView {
  const value = store.getItem(VIEW_KEY)
  return (CLOSET_VIEWS as readonly string[]).includes(value ?? '') ? (value as ClosetView) : 'sections'
}

export function saveClosetView(store: KV, view: ClosetView): void {
  store.setItem(VIEW_KEY, view)
}

/** Categories the person has folded away. Everything is open until they close it. */
export function loadCollapsed(store: KV): Set<Category> {
  try {
    const parsed: unknown = JSON.parse(store.getItem(COLLAPSED_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return new Set()
    return new Set(CATEGORIES.filter((c) => parsed.includes(c)))
  } catch {
    return new Set()
  }
}

export function saveCollapsed(store: KV, collapsed: Set<Category>): void {
  store.setItem(COLLAPSED_KEY, JSON.stringify(CATEGORIES.filter((c) => collapsed.has(c))))
}

/** Splits items by category, in the app's category order, keeping each group's incoming order. Empty groups are left out. */
export function groupByCategory(items: Item[]): { category: Category; items: Item[] }[] {
  return CATEGORIES.map((category) => ({ category, items: items.filter((i) => i.category === category) })).filter(
    (g) => g.items.length > 0,
  )
}
