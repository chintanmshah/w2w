import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { Thumb } from '../components/Thumb'
import { listItems } from '../db/items'
import { deleteOutfit, listOutfits } from '../db/outfits'
import { formatDate } from '../lib/dates'

export function HistoryScreen() {
  const outfits = useLiveQuery(listOutfits)
  const items = useLiveQuery(() => listItems())
  if (!outfits || !items) return null

  const byId = new Map(items.map((i) => [i.id, i]))

  async function onDelete(id: string) {
    if (confirm('Delete this outfit log?')) await deleteOutfit(id)
  }

  return (
    <>
      <h1>History</h1>
      {outfits.length === 0 && <p className="empty">Nothing logged yet.</p>}
      {outfits.map((o) => (
        <article key={o.id} className="card">
          <div className="card-head">
            <strong>{formatDate(o.date)}</strong>
            <span>
              <Link className="btn" to={`/log/${o.id}`} style={{ minHeight: 36 }}>Edit</Link>{' '}
              <button type="button" className="btn danger" style={{ minHeight: 36 }} onClick={() => onDelete(o.id)}>Delete</button>
            </span>
          </div>
          <div className="strip">
            {o.itemIds.map((id) => {
              const item = byId.get(id)
              return item ? (
                <Link key={id} to={`/items/${id}`} aria-label={item.name}>
                  <Thumb item={item} />
                </Link>
              ) : null
            })}
          </div>
          {o.notes && <p className="muted" style={{ marginBottom: 0 }}>{o.notes}</p>}
        </article>
      ))}
    </>
  )
}
