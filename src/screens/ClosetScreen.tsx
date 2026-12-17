import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router'
import { ClosetBrowser } from '../components/ClosetBrowser'
import { listItems } from '../db/items'
import { itemsNeedingDetails } from '../lib/bulk'

const SCROLL_KEY = 'wardrobe:closet-scroll'

export function ClosetScreen() {
  const items = useLiveQuery(() => listItems())
  const navigate = useNavigate()
  const pending = items ? itemsNeedingDetails(items).length : 0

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
      <div className="title-row">
        <h1>Closet</h1>
        {items && items.length > 0 && <Link to="/log" className="btn small">Log outfit</Link>}
      </div>
      {pending > 0 && (
        <p className="notice needs-details">
          <span>{pending === 1 ? '1 item needs details' : `${pending} items need details`}</span>
          <Link to="/items/review" className="link-btn">Add details</Link>
        </p>
      )}
      {items && items.length === 0 && (
        <p className="empty">
          No clothes yet — tap + to add your first piece,
          <br />
          or <Link to="/items/bulk">add many at once</Link>.
        </p>
      )}
      {items && items.length > 0 && <ClosetBrowser items={items} onItem={(item) => navigate(`/items/${item.id}`)} />}
      <Link to="/items/new" className="fab" aria-label="Add clothing"><span className="plus" aria-hidden /></Link>
    </>
  )
}
