import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { NotFound } from '../components/NotFound'
import { Thumb } from '../components/Thumb'
import { deleteItem, getItem, listItems } from '../db/items'
import { outfitsWithItem } from '../db/outfits'
import { useItemImageUrl } from '../hooks/useItemImageUrl'
import { daysBetween, formatDate, todayLocal } from '../lib/dates'
import { useGoBack } from '../lib/nav'
import { cutoutClass } from '../lib/itemForm'
import { wearSummary } from '../lib/stats'
import { CATEGORIES, LABELS, type Item } from '../types'

export function relativeDay(iso: string, today: string): string {
  const days = daysBetween(iso, today)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days > 1) return `${days} days ago`
  return formatDate(iso)
}

export function ItemDetailScreen() {
  const { id = '' } = useParams()
  const goBack = useGoBack('/')
  const item = useLiveQuery(() => getItem(id).then((i) => i ?? null), [id])
  const outfits = useLiveQuery(() => outfitsWithItem(id), [id])
  const allItems = useLiveQuery(() => listItems())
  const photo = useItemImageUrl(item ?? undefined, 'photo')
  const [deleting, setDeleting] = useState(false)

  if (item === undefined) return null
  if (deleting) return null
  if (item === null) return <NotFound what="item" />

  const summary = wearSummary(item.id, outfits ?? [])
  const byId = new Map((allItems ?? []).map((i) => [i.id, i]))
  const companions = summary.wornWith
    .map((w) => ({ ...w, item: byId.get(w.itemId) }))
    .filter((w): w is typeof w & { item: Item } => !!w.item)

  async function onDelete() {
    if (!confirm('Delete this item? It will also be removed from past outfit logs.')) return
    setDeleting(true) // hide the page so it doesn't flash "Not found" before navigating away
    await deleteItem(id)
    goBack()
  }

  return (
    <>
      <button type="button" className="back" onClick={goBack}>‹ Back</button>
      {photo && (cutoutClass(item) ? (
        <div className="hero cutout-box"><img className={cutoutClass(item)} src={photo} alt={item.name} /></div>
      ) : (
        <img className="hero" src={photo} alt={item.name} />
      ))}
      <h1 style={{ marginTop: 12 }}>{item.name}</h1>

      <dl className="facts">
        <dt>Category</dt>
        <dd>{LABELS[item.category]}{item.type && ` · ${item.type}`}</dd>
        <dt>Fit</dt>
        <dd>{LABELS[item.fit]}</dd>
        {item.weather.length > 0 && (
          <>
            <dt>Weather</dt>
            <dd>{item.weather.map((w) => LABELS[w]).join(', ')}</dd>
          </>
        )}
        {item.tags.length > 0 && (
          <>
            <dt>Tags</dt>
            <dd>{item.tags.join(', ')}</dd>
          </>
        )}
        <dt>Last worn</dt>
        <dd>
          {summary.lastWorn
            ? `${relativeDay(summary.lastWorn, todayLocal())} (${formatDate(summary.lastWorn)})`
            : 'Never worn'}
        </dd>
        <dt>Times worn</dt>
        <dd>{summary.timesWorn}</dd>
      </dl>
      {item.notes && <p style={{ whiteSpace: 'pre-wrap' }}>{item.notes}</p>}

      <h2>Worn with</h2>
      {companions.length === 0 && <p className="muted">Nothing yet — log an outfit with this item.</p>}
      {CATEGORIES.map((cat) => {
        const group = companions.filter((c) => c.item.category === cat)
        if (group.length === 0) return null
        return (
          <section key={cat}>
            <p className="muted" style={{ margin: '12px 0 0' }}>{LABELS[cat]}</p>
            <ul className="list">
              {group.map((c) => (
                <li key={c.itemId}>
                  <Link className="list-row" to={`/items/${c.itemId}`}>
                    <Thumb item={c.item} />
                    <span className="grow">{c.item.name}</span>
                    <span className="muted">×{c.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}

      <div className="btn-row">
        <Link className="btn" to={`/items/${item.id}/edit`}>Edit</Link>
        <button type="button" className="btn danger" onClick={onDelete}>Delete</button>
      </div>
    </>
  )
}
