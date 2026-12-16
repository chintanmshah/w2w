import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Thumb } from '../components/Thumb'
import { NotFound } from '../components/NotFound'
import { listItems } from '../db/items'
import { useLastWornLabel } from '../hooks/useLastWorn'
import { addOutfit, getOutfit, updateOutfit } from '../db/outfits'
import { todayLocal } from '../lib/dates'
import { clearLogDraft, loadLogDraft, saveLogDraft } from '../lib/drafts'
import { useGoBack } from '../lib/nav'
import { CATEGORIES, LABELS } from '../types'

export function LogScreen() {
  const { outfitId } = useParams()
  const navigate = useNavigate()
  const goBack = useGoBack('/history')
  const items = useLiveQuery(() => listItems())
  const wornLabel = useLastWornLabel()
  // A new log keeps its unsaved state for the session, so switching tabs doesn't lose it.
  const [draft] = useState(() => (outfitId ? null : loadLogDraft(sessionStorage)))
  const [date, setDate] = useState(draft?.date ?? todayLocal())
  const [selected, setSelected] = useState<string[]>(draft?.selected ?? [])
  const [notes, setNotes] = useState(draft?.notes ?? '')
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(!outfitId)
  const [saving, setSaving] = useState(false)
  const [missing, setMissing] = useState(false)
  // A ref, not just state: two taps can land before React re-renders the disabled button.
  const savingRef = useRef(false)

  useEffect(() => {
    if (!outfitId) return
    getOutfit(outfitId).then((o) => {
      if (o) {
        setDate(o.date)
        setSelected(o.itemIds)
        setNotes(o.notes)
      } else setMissing(true)
      setLoaded(true)
    })
  }, [outfitId])

  useEffect(() => {
    if (outfitId || savingRef.current) return
    if (selected.length === 0 && !notes) clearLogDraft(sessionStorage)
    else saveLogDraft(sessionStorage, { date, selected, notes })
  }, [outfitId, date, selected, notes])

  function startOver() {
    clearLogDraft(sessionStorage)
    setDate(todayLocal())
    setSelected([])
    setNotes('')
  }

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (savingRef.current) return
    if (!date) {
      setError('Pick a date.')
      return
    }
    // Ignore selections for items deleted since the outfit was opened.
    const known = new Set((items ?? []).map((i) => i.id))
    const itemIds = selected.filter((id) => known.has(id))
    savingRef.current = true
    setSaving(true)
    try {
      if (outfitId) {
        await updateOutfit(outfitId, { date, itemIds, notes: notes.trim() })
        goBack()
      } else {
        await addOutfit({ date, itemIds, notes: notes.trim() })
        clearLogDraft(sessionStorage)
        navigate('/history', { replace: true })
      }
    } catch (err) {
      setError((err as Error).message)
      savingRef.current = false
      setSaving(false)
    }
  }

  if (!loaded || !items) return null
  if (missing) return <NotFound what="outfit" />

  if (items.length === 0) {
    return (
      <>
        <h1>Log outfit</h1>
        <p className="empty">
          Add some clothes first.
          <br />
          <Link to="/items/new">Add your first piece</Link>
        </p>
      </>
    )
  }

  return (
    <form onSubmit={onSubmit}>
      {outfitId && <button type="button" className="back" onClick={goBack}>‹ Back</button>}
      <h1>{outfitId ? 'Edit outfit' : 'What are you wearing?'}</h1>

      <div className="field">
        <label htmlFor="date">Date</label>
        <input id="date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      <p className="muted" style={{ marginTop: 16 }}>
        {selected.length === 0 ? 'Tap the items you wore.' : `${selected.length} selected`}
        {!outfitId && (selected.length > 0 || notes) && (
          <>
            {' · '}
            <button type="button" className="back" style={{ minHeight: 0, padding: 0 }} onClick={startOver}>
              Start over
            </button>
          </>
        )}
      </p>

      {CATEGORIES.map((cat) => {
        const group = items.filter((i) => i.category === cat)
        if (group.length === 0) return null
        return (
          <section key={cat}>
            <h2>{LABELS[cat]}</h2>
            <div className="grid">
              {group.map((item) => (
                <Thumb
                  key={item.id}
                  item={item}
                  badge={wornLabel(item.id)}
                  selected={selected.includes(item.id)}
                  onClick={() => toggle(item.id)}
                />
              ))}
            </div>
          </section>
        )
      })}

      <div className="field">
        <label htmlFor="notes">Notes</label>
        <textarea id="notes" className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Office, dinner, felt great…" />
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="btn-row">
        <button type="submit" className="btn primary" disabled={saving}>{outfitId ? 'Save changes' : 'Log outfit'}</button>
      </div>
    </form>
  )
}
