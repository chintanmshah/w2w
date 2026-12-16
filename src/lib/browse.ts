import { CATEGORIES, FITS, LABELS, WEATHERS, type Category, type Fit, type Item, type Weather } from '../types'
import { MONTH_DAYS, type Wear } from './stats'

/** When an item was last worn, as one bucket per item so filter counts add up. */
export const WORN_BUCKETS = ['week', 'month', 'quarter', 'older', 'never'] as const
export type WornBucket = (typeof WORN_BUCKETS)[number]

export function wornBucket(days: number | undefined): WornBucket {
  if (days === undefined) return 'never'
  if (days < 7) return 'week'
  if (days < MONTH_DAYS) return 'month'
  if (days < 3 * MONTH_DAYS) return 'quarter'
  return 'older'
}

export const SORTS = ['changed', 'newest', 'oldest', 'longest', 'recent', 'most', 'least', 'name'] as const
export type SortKey = (typeof SORTS)[number]

export const SORT_LABELS: Record<SortKey, string> = {
  changed: 'Recently changed',
  newest: 'Newest added',
  oldest: 'Oldest added',
  longest: 'Longest since worn',
  recent: 'Recently worn',
  most: 'Most worn',
  least: 'Least worn',
  name: 'Name A–Z',
}

/** Empty list = no filter for that group. Options within a group widen (or); groups narrow (and). */
export interface Filters {
  category: Category[]
  weather: Weather[]
  fit: Fit[]
  worn: WornBucket[]
}
export type FilterGroup = keyof Filters

export interface Settings {
  sort: SortKey
  filters: Filters
}

export const FILTER_GROUPS: { group: FilterGroup; title: string; options: readonly string[] }[] = [
  { group: 'category', title: 'Category', options: CATEGORIES },
  { group: 'weather', title: 'Weather', options: WEATHERS },
  { group: 'fit', title: 'Fit', options: FITS },
  { group: 'worn', title: 'Last worn', options: WORN_BUCKETS },
]

const WORN_LABELS: Record<WornBucket, string> = {
  week: 'Under a week',
  month: '1–4 weeks',
  quarter: '1–3 months',
  older: 'Over 3 months',
  never: 'Never',
}

export function optionLabel(group: FilterGroup, option: string): string {
  return group === 'worn' ? WORN_LABELS[option as WornBucket] : LABELS[option as Category | Fit | Weather]
}

export const emptyFilters = (): Filters => ({ category: [], weather: [], fit: [], worn: [] })
export const defaultSettings = (): Settings => ({ sort: 'changed', filters: emptyFilters() })

export function activeFilterCount(filters: Filters): number {
  return filters.category.length + filters.weather.length + filters.fit.length + filters.worn.length
}

export function toggleFilter(filters: Filters, group: FilterGroup, option: string): Filters {
  const current = filters[group] as string[]
  const next = current.includes(option) ? current.filter((o) => o !== option) : [...current, option]
  return { ...filters, [group]: next }
}

function inGroup(item: Item, group: FilterGroup, values: readonly string[], wear: Wear): boolean {
  if (values.length === 0) return true
  switch (group) {
    case 'category':
      return values.includes(item.category)
    case 'weather':
      return item.weather.some((w) => values.includes(w))
    case 'fit':
      return values.includes(item.fit)
    case 'worn':
      return values.includes(wornBucket(wear.days.get(item.id)))
  }
}

/** Items matching every group's filter, optionally ignoring one group (used for counts). */
export function applyFilters(items: Item[], filters: Filters, wear: Wear, skip?: FilterGroup): Item[] {
  const groups = (Object.keys(filters) as FilterGroup[]).filter((g) => g !== skip)
  return items.filter((item) => groups.every((g) => inGroup(item, g, filters[g], wear)))
}

/**
 * For every option, how many items would show with that option also ticked, given the other
 * groups' choices. Options in the same group widen the result, so a group's own picks are ignored.
 */
export function filterCounts(items: Item[], filters: Filters, wear: Wear): Record<FilterGroup, Record<string, number>> {
  const out = {} as Record<FilterGroup, Record<string, number>>
  for (const { group, options } of FILTER_GROUPS) {
    const base = applyFilters(items, filters, wear, group)
    out[group] = Object.fromEntries(options.map((o) => [o, base.filter((i) => inGroup(i, group, [o], wear)).length]))
  }
  return out
}

const INF = Number.POSITIVE_INFINITY

export function sortItems(items: Item[], sort: SortKey, wear: Wear): Item[] {
  const days = (i: Item) => wear.days.get(i.id) ?? INF
  const count = (i: Item) => wear.count.get(i.id) ?? 0
  const by: Record<SortKey, (a: Item, b: Item) => number> = {
    changed: (a, b) => b.updatedAt - a.updatedAt,
    newest: (a, b) => b.createdAt - a.createdAt,
    oldest: (a, b) => a.createdAt - b.createdAt,
    // Never worn counts as longest ago.
    longest: (a, b) => (days(a) === days(b) ? 0 : days(a) < days(b) ? 1 : -1),
    recent: (a, b) => (days(a) === days(b) ? 0 : days(a) < days(b) ? -1 : 1),
    most: (a, b) => count(b) - count(a),
    least: (a, b) => count(a) - count(b),
    name: (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true }),
  }
  // Ties fall back to the most recently changed first.
  return [...items].sort((a, b) => by[sort](a, b) || b.updatedAt - a.updatedAt)
}

/** Sort and filter choices: one set per category for the category view, one for the combined grid. */
export interface BrowseState {
  categories: Partial<Record<Category, Settings>>
  combined: Settings
}

const KEY = 'wardrobe:browse'
type KV = Pick<Storage, 'getItem' | 'setItem'>

const pick = <T extends string>(value: unknown, allowed: readonly T[]): T[] =>
  Array.isArray(value) ? allowed.filter((a) => value.includes(a)) : []

function cleanSettings(value: unknown): Settings {
  const v = (value ?? {}) as { sort?: unknown; filters?: Record<string, unknown> }
  const f = v.filters ?? {}
  return {
    sort: (SORTS as readonly unknown[]).includes(v.sort) ? (v.sort as SortKey) : 'changed',
    filters: {
      category: pick(f.category, CATEGORIES),
      weather: pick(f.weather, WEATHERS),
      fit: pick(f.fit, FITS),
      worn: pick(f.worn, WORN_BUCKETS),
    },
  }
}

export function loadBrowse(store: KV): BrowseState {
  try {
    const raw = JSON.parse(store.getItem(KEY) ?? '{}') as { categories?: Record<string, unknown>; combined?: unknown }
    const categories: BrowseState['categories'] = {}
    for (const c of CATEGORIES) {
      if (!raw.categories?.[c]) continue
      // A category's own settings never filter by category.
      const s = cleanSettings(raw.categories[c])
      categories[c] = { ...s, filters: { ...s.filters, category: [] } }
    }
    return { categories, combined: cleanSettings(raw.combined) }
  } catch {
    return { categories: {}, combined: defaultSettings() }
  }
}

export function saveBrowse(store: KV, state: BrowseState): void {
  store.setItem(KEY, JSON.stringify(state))
}

/** Drops every filter in both views; sort choices stay. */
export function clearAllFilters(state: BrowseState): BrowseState {
  const categories: BrowseState['categories'] = {}
  for (const [c, s] of Object.entries(state.categories) as [Category, Settings][]) {
    categories[c] = { ...s, filters: emptyFilters() }
  }
  return { categories, combined: { ...state.combined, filters: emptyFilters() } }
}

export function totalActiveFilters(state: BrowseState, view: 'sections' | 'grid'): number {
  if (view === 'grid') return activeFilterCount(state.combined.filters)
  return Object.values(state.categories).reduce((n, s) => n + activeFilterCount(s.filters), 0)
}
