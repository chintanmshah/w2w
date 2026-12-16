import { useCallback, useState, type ReactNode } from 'react'
import { clearFilters, setCategorySettings, setCombinedSettings, useBrowseState } from '../hooks/useBrowse'
import { useClosetView } from '../hooks/useClosetView'
import { useWear } from '../hooks/useWear'
import {
  SORT_LABELS,
  activeFilterCount,
  applyFilters,
  defaultSettings,
  emptyFilters,
  filterCounts,
  sortItems,
  totalActiveFilters,
  type FilterGroup,
  type Settings,
} from '../lib/browse'
import { groupByCategory, loadCollapsed, saveCollapsed } from '../lib/closetView'
import { formatSinceWorn, type Wear } from '../lib/stats'
import type { Category, Item } from '../types'
import { FilterIcon, FilterSheet } from './FilterSheet'
import { Thumb } from './Thumb'

const SECTION_LABELS: Record<Category, string> = {
  top: 'Tops',
  bottom: 'Bottoms',
  dress: 'Dresses',
  outerwear: 'Outerwear',
  shoes: 'Shoes',
  accessory: 'Accessories',
}

const CATEGORY_GROUPS: FilterGroup[] = ['weather', 'fit', 'worn']
const COMBINED_GROUPS: FilterGroup[] = ['category', 'weather', 'fit', 'worn']

interface Props {
  items: Item[]
  /** Given in select mode (the Log): items ticked so far. Tapping then ticks instead of opening. */
  selected?: string[]
  onItem: (item: Item) => void
}

const show = (items: Item[], s: Settings, wear: Wear) => sortItems(applyFilters(items, s.filters, wear), s.sort, wear)

/** The clothes, by category or in one grid, with sort and filters. Used by both Closet and Log. */
export function ClosetBrowser({ items, selected, onItem }: Props) {
  const view = useClosetView()
  const state = useBrowseState()
  const wear = useWear()
  const [sheet, setSheet] = useState<Category | 'combined' | null>(null)
  const closeSheet = useCallback(() => setSheet(null), [])

  const badge = (item: Item) => {
    const days = wear.days.get(item.id)
    return days === undefined ? undefined : formatSinceWorn(days)
  }
  const thumb = (item: Item) => (
    <Thumb item={item} badge={badge(item)} selected={selected?.includes(item.id)} onClick={() => onItem(item)} />
  )

  const active = totalActiveFilters(state, view)
  const clearAll = active > 0 && (
    <p className="filter-bar">
      <span className="muted">{active === 1 ? '1 filter on' : `${active} filters on`}</span>
      <button type="button" className="link-btn" onClick={clearFilters}>Clear all</button>
    </p>
  )

  let sheetEl = null
  if (sheet === 'combined') {
    sheetEl = (
      <FilterSheet
        title="All clothes"
        settings={state.combined}
        counts={filterCounts(items, state.combined.filters, wear)}
        showing={applyFilters(items, state.combined.filters, wear).length}
        groups={COMBINED_GROUPS}
        onChange={setCombinedSettings}
        onClose={closeSheet}
      />
    )
  } else if (sheet) {
    const pool = items.filter((i) => i.category === sheet)
    const settings = state.categories[sheet] ?? defaultSettings()
    sheetEl = (
      <FilterSheet
        title={SECTION_LABELS[sheet]}
        settings={settings}
        counts={filterCounts(pool, settings.filters, wear)}
        showing={applyFilters(pool, settings.filters, wear).length}
        groups={CATEGORY_GROUPS}
        onChange={(s) => setCategorySettings(sheet, s)}
        onClose={closeSheet}
      />
    )
  }

  if (view === 'grid') {
    const settings = state.combined
    const shown = show(items, settings, wear)
    const n = activeFilterCount(settings.filters)
    return (
      <>
        <div className="filter-bar">
          <button type="button" className="chip filter-chip" onClick={() => setSheet('combined')} aria-label="Sort and filter">
            <FilterIcon />
            Sort & filter
            {n > 0 && <span className="filter-count">{n}</span>}
          </button>
          <span className="muted">{SORT_LABELS[settings.sort]}</span>
          {n > 0 && <button type="button" className="link-btn" onClick={clearFilters}>Clear all</button>}
        </div>
        {shown.length === 0 ? (
          <p className="empty">
            Nothing matches these filters.{' '}
            <button type="button" className="link-btn" onClick={clearFilters}>Clear filters</button>
          </p>
        ) : (
          <div className="grid">{shown.map((item) => <div key={item.id}>{thumb(item)}</div>)}</div>
        )}
        {sheetEl}
      </>
    )
  }

  return (
    <>
      {clearAll}
      <CategorySections
        items={items}
        renderSection={(category, group) => {
          const settings = state.categories[category] ?? defaultSettings()
          const shown = show(group, settings, wear)
          const n = activeFilterCount(settings.filters)
          return {
            count: n > 0 ? `${shown.length} of ${group.length}` : String(group.length),
            tool: (
              <button
                type="button"
                className={`icon-btn${n > 0 || settings.sort !== 'changed' ? ' on' : ''}`}
                aria-label={`Sort and filter ${SECTION_LABELS[category]}${n > 0 ? `, ${n} on` : ''}`}
                onClick={() => setSheet(category)}
              >
                <FilterIcon />
                {n > 0 && <span className="filter-count">{n}</span>}
              </button>
            ),
            body:
              shown.length === 0 ? (
                <p className="shelf-empty muted">
                  No matches.{' '}
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => setCategorySettings(category, { ...settings, filters: emptyFilters() })}
                  >
                    Clear
                  </button>
                </p>
              ) : (
                shown.map((item) => (
                  <div key={item.id} role="listitem" className="shelf-item">{thumb(item)}</div>
                ))
              ),
            empty: shown.length === 0,
          }
        }}
      />
      {sheetEl}
    </>
  )
}

interface SectionParts {
  count: string
  tool: ReactNode
  body: ReactNode
  empty: boolean
}

function CategorySections({
  items,
  renderSection,
}: {
  items: Item[]
  renderSection: (category: Category, group: Item[]) => SectionParts
}) {
  const [collapsed, setCollapsed] = useState(() => loadCollapsed(localStorage))

  function toggle(c: Category) {
    const next = new Set(collapsed)
    if (next.has(c)) next.delete(c)
    else next.add(c)
    setCollapsed(next)
    saveCollapsed(localStorage, next)
  }

  return (
    <div className="sections">
      {groupByCategory(items).map(({ category, items: group }) => {
        const isOpen = !collapsed.has(category)
        const rowId = `shelf-${category}`
        const { count, tool, body, empty } = renderSection(category, group)
        return (
          <section key={category} className="section">
            <div className="section-head">
              <button
                type="button"
                className="section-toggle"
                aria-expanded={isOpen}
                aria-controls={rowId}
                onClick={() => toggle(category)}
              >
                <span className="section-title">{SECTION_LABELS[category]}</span>
                <span className="section-count">{count}</span>
                <span className="chevron" aria-hidden />
              </button>
              {tool}
            </div>
            {isOpen &&
              (empty ? (
                <div id={rowId}>{body}</div>
              ) : (
                <div className="shelf" id={rowId} role="list" aria-label={SECTION_LABELS[category]}>
                  {body}
                </div>
              ))}
          </section>
        )
      })}
    </div>
  )
}
