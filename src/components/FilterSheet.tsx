import { useEffect, useRef } from 'react'
import {
  FILTER_GROUPS,
  SORTS,
  SORT_LABELS,
  activeFilterCount,
  emptyFilters,
  optionLabel,
  toggleFilter,
  type FilterGroup,
  type Settings,
} from '../lib/browse'

interface Props {
  title: string
  settings: Settings
  /** How many items each option would show; see filterCounts. */
  counts: Record<FilterGroup, Record<string, number>>
  /** Items showing with the current choices. */
  showing: number
  groups: FilterGroup[]
  onChange: (settings: Settings) => void
  onClose: () => void
}

/** A bottom sheet with the sort order and the filter chips, each filter showing its count. */
export function FilterSheet({ title, settings, counts, showing, groups, onChange, onClose }: Props) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    panel.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    // Keep the page behind still while the sheet is open.
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose])

  const active = activeFilterCount(settings.filters)

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        ref={panel}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={`Sort and filter ${title}`}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="back" onClick={onClose}>Done</button>
        </div>

        <h3>Sort</h3>
        <div className="chips wrap" role="radiogroup" aria-label="Sort">
          {SORTS.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={settings.sort === s}
              className={`chip${settings.sort === s ? ' on' : ''}`}
              onClick={() => onChange({ ...settings, sort: s })}
            >
              {SORT_LABELS[s]}
            </button>
          ))}
        </div>

        {FILTER_GROUPS.filter((g) => groups.includes(g.group)).map(({ group, title: groupTitle, options }) => (
          <section key={group}>
            <h3>{groupTitle}</h3>
            <div className="chips wrap" role="group" aria-label={groupTitle}>
              {options.map((o) => {
                const on = (settings.filters[group] as readonly string[]).includes(o)
                const n = counts[group][o] ?? 0
                return (
                  <button
                    key={o}
                    type="button"
                    aria-pressed={on}
                    className={`chip${on ? ' on' : ''}${!on && n === 0 ? ' empty-chip' : ''}`}
                    onClick={() => onChange({ ...settings, filters: toggleFilter(settings.filters, group, o) })}
                  >
                    {optionLabel(group, o)} <span className="chip-count">{n}</span>
                  </button>
                )
              })}
            </div>
          </section>
        ))}

        <div className="sheet-foot">
          <span className="muted">{showing === 1 ? '1 item' : `${showing} items`}</span>
          <button
            type="button"
            className="btn"
            disabled={active === 0}
            onClick={() => onChange({ ...settings, filters: emptyFilters() })}
          >
            Clear filters
          </button>
        </div>
      </div>
    </div>
  )
}

/** The sliders icon used on sort/filter buttons. */
export function FilterIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
      <circle cx="16" cy="6" r="2" />
      <circle cx="10" cy="12" r="2" />
      <circle cx="18" cy="18" r="2" />
    </svg>
  )
}
