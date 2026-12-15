import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Thumb } from '../components/Thumb'
import { listItems } from '../db/items'
import { parseCategory } from '../lib/drafts'
import { CATEGORIES, LABELS, type Category } from '../types'

const SCROLL_KEY = 'wardrobe:closet-scroll'

export function ClosetScreen() {
  // The filter lives in the URL (#/?c=bottom) so it survives opening an item and coming back.
  const [params, setParams] = useSearchParams()
  const filter = parseCategory(params.get('c'))
  const setFilter = (c: Category | undefined) => setParams(c ? { c } : {}, { replace: true })
  const items = useLiveQuery(() => listItems(filter), [filter])
  const navigate = useNavigate()

  // Remember the scroll position when leaving, and restore it once the grid has loaded.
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
        {items?.map((item) => (
          <Thumb key={item.id} item={item} onClick={() => navigate(`/items/${item.id}`)} />
        ))}
      </div>

      <Link to="/items/new" className="fab" aria-label="Add clothing"><span className="plus" aria-hidden /></Link>
    </>
  )
}
