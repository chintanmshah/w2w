import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Thumb } from '../components/Thumb'
import { listItems } from '../db/items'
import { useClosetView } from '../hooks/useClosetView'
import { useLastWornLabel } from '../hooks/useLastWorn'
import { groupByCategory, loadCollapsed, saveCollapsed } from '../lib/closetView'
import { parseCategory } from '../lib/drafts'
import { CATEGORIES, LABELS, type Category, type Item } from '../types'

const SCROLL_KEY = 'wardrobe:closet-scroll'

const SECTION_LABELS: Record<Category, string> = {
  top: 'Tops',
  bottom: 'Bottoms',
  dress: 'Dresses',
  outerwear: 'Outerwear',
  shoes: 'Shoes',
  accessory: 'Accessories',
}

export function ClosetScreen() {
  const view = useClosetView()
  // The filter lives in the URL (#/?c=bottom) so it survives opening an item and coming back.
  // Only the combined grid uses it; the category view already splits things up.
  const [params, setParams] = useSearchParams()
  const filter = view === 'grid' ? parseCategory(params.get('c')) : undefined
  const setFilter = (c: Category | undefined) => setParams(c ? { c } : {}, { replace: true })
  const items = useLiveQuery(() => listItems(filter), [filter])
  const navigate = useNavigate()
  const open = (item: Item) => navigate(`/items/${item.id}`)
  const wornLabel = useLastWornLabel()

  // Remember the scroll position when leaving, and restore it once the items have loaded.
  const restored = useRef(false)
  useEffect(() => {
    if (restored.current || !items) return
    restored.current = true
    const y = Number(sessionStorage.getItem(SCROLL_KEY) ?? 0)
    if (y > 0) requestAnimationFrame(() => window.scrollTo(0, y))
  }, [items])
  useEffect(() => () => sessionStorage.setItem(SCROLL_KEY, String(window.scrollY)), [])

  return (
    <>
      <h1>Closet</h1>
      {view === 'grid' ? (
        <CombinedGrid items={items} filter={filter} setFilter={setFilter} onOpen={open} wornLabel={wornLabel} />
      ) : (
        <CategorySections items={items} onOpen={open} wornLabel={wornLabel} />
      )}
      <Link to="/items/new" className="fab" aria-label="Add clothing"><span className="plus" aria-hidden /></Link>
    </>
  )
}

interface GridProps {
  items: Item[] | undefined
  filter: Category | undefined
  setFilter: (c: Category | undefined) => void
  onOpen: (item: Item) => void
  wornLabel: (itemId: string) => string | undefined
}

function CombinedGrid({ items, filter, setFilter, onOpen, wornLabel }: GridProps) {
  return (
    <>
      <div className="chips">
        <button type="button" className={`chip${filter ? '' : ' on'}`} onClick={() => setFilter(undefined)}>
          All
        </button>
        {CATEGORIES.map((c) => (
          <button key={c} type="button" className={`chip${filter === c ? ' on' : ''}`} onClick={() => setFilter(c)}>
            {LABELS[c]}
          </button>
        ))}
      </div>

      {items && items.length === 0 && (
        <p className="empty">
          {filter ? `No ${LABELS[filter].toLowerCase()} items yet.` : 'No clothes yet — tap + to add your first piece.'}
        </p>
      )}

      <div className="grid">
        {items?.map((item) => <Thumb key={item.id} item={item} badge={wornLabel(item.id)} onClick={() => onOpen(item)} />)}
      </div>
    </>
  )
}

interface SectionsProps {
  items: Item[] | undefined
  onOpen: (item: Item) => void
  wornLabel: (itemId: string) => string | undefined
}

function CategorySections({ items, onOpen, wornLabel }: SectionsProps) {
  const [collapsed, setCollapsed] = useState(() => loadCollapsed(localStorage))

  function toggle(c: Category) {
    const next = new Set(collapsed)
    if (next.has(c)) next.delete(c)
    else next.add(c)
    setCollapsed(next)
    saveCollapsed(localStorage, next)
  }

  if (items && items.length === 0) return <p className="empty">No clothes yet — tap + to add your first piece.</p>

  return (
    <div className="sections">
      {groupByCategory(items ?? []).map(({ category, items: group }) => {
        const isOpen = !collapsed.has(category)
        const rowId = `shelf-${category}`
        return (
          <section key={category} className="section">
            <button
              type="button"
              className="section-head"
              aria-expanded={isOpen}
              aria-controls={rowId}
              onClick={() => toggle(category)}
            >
              <span className="section-title">{SECTION_LABELS[category]}</span>
              <span className="section-count">{group.length}</span>
              <span className="chevron" aria-hidden />
            </button>
            {isOpen && (
              <div className="shelf" id={rowId} role="list" aria-label={SECTION_LABELS[category]}>
                {group.map((item) => (
                  <div key={item.id} role="listitem" className="shelf-item">
                    <Thumb item={item} badge={wornLabel(item.id)} onClick={() => onOpen(item)} />
                  </div>
                ))}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
