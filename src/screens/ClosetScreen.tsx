import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Thumb } from '../components/Thumb'
import { listItems } from '../db/items'
import { CATEGORIES, LABELS, type Category } from '../types'

export function ClosetScreen() {
  const [filter, setFilter] = useState<Category | undefined>()
  const items = useLiveQuery(() => listItems(filter), [filter])
  const navigate = useNavigate()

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

      <Link to="/items/new" className="fab" aria-label="Add clothing">+</Link>
    </>
  )
}
