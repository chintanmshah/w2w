import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { NotFound } from '../components/NotFound'
import { addItem, getItem, updateItem } from '../db/items'
import { useObjectUrl } from '../hooks/useObjectUrl'
import { pastedPhoto, readClipboardImage } from '../lib/clipboard'
import { processPhoto } from '../lib/image'
import { useGoBack } from '../lib/nav'
import { cutoutClass, draftFromItem, EMPTY_DRAFT, inputFromDraft, validateItemDraft, type ItemDraft } from '../lib/itemForm'
import { CATEGORIES, FITS, LABELS, WEATHERS, type Weather } from '../types'

export function ItemFormScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const goBack = useGoBack(id ? `/items/${id}` : '/')
  const [draft, setDraft] = useState<ItemDraft>(EMPTY_DRAFT)
  const [loaded, setLoaded] = useState(!id)
  const [processing, setProcessing] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [missing, setMissing] = useState(false)
  const preview = useObjectUrl(draft.photo)

  useEffect(() => {
    if (!id) return
    getItem(id).then((item) => {
      if (item) setDraft(draftFromItem(item))
      else setMissing(true)
      setLoaded(true)
    })
  }, [id])

  const set = <K extends keyof ItemDraft>(key: K, value: ItemDraft[K]) => setDraft((d) => ({ ...d, [key]: value }))

  async function loadPhoto(file: Blob) {
    setProcessing(true)
    try {
      const { photo, thumb, transparent } = await processPhoto(file)
      setDraft((d) => ({ ...d, photo, thumb, transparent }))
      setErrors((errs) => errs.filter((x) => x !== 'Add a photo.'))
    } catch (err) {
      setErrors([(err as Error).message])
    } finally {
      setProcessing(false)
    }
  }

  function onPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) void loadPhoto(file)
  }

  async function onPasteButton() {
    try {
      await loadPhoto(await readClipboardImage(navigator.clipboard))
    } catch (err) {
      setErrors([(err as Error).message])
    }
  }

  // Cmd/Ctrl-V anywhere on the form pastes a picture. Text pastes are left alone so they still
  // go into the field being typed in.
  const loadPhotoRef = useRef(loadPhoto)
  loadPhotoRef.current = loadPhoto
  const busyRef = useRef(false)
  busyRef.current = processing || saving || !loaded
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const file = pastedPhoto(e.clipboardData, e.target, busyRef.current)
      if (!file) return
      e.preventDefault()
      void loadPhotoRef.current(file)
    }
    document.addEventListener('paste', onPaste)
    return () => document.removeEventListener('paste', onPaste)
  }, [])

  function toggleWeather(w: Weather) {
    set('weather', draft.weather.includes(w) ? draft.weather.filter((x) => x !== w) : [...draft.weather, w])
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const problems = validateItemDraft(draft)
    setErrors(problems)
    if (problems.length) return
    setSaving(true)
    try {
      const input = inputFromDraft(draft)
      if (id) {
        await updateItem(id, input)
        goBack()
      } else {
        const item = await addItem(input)
        navigate(`/items/${item.id}`, { replace: true })
      }
    } catch (err) {
      setErrors([(err as Error).message])
      setSaving(false)
    }
  }

  if (!loaded) return null
  if (missing) return <NotFound what="item" />

  return (
    <form onSubmit={onSubmit}>
      <button type="button" className="back" onClick={goBack}>‹ Back</button>
      <h1>{id ? 'Edit item' : 'Add clothing'}</h1>

      <label className="photo-picker">
        {processing ? (
          <span>Processing photo…</span>
        ) : preview ? (
          <img src={preview} alt="Selected clothing" className={cutoutClass(draft)} />
        ) : (
          <span>Tap to take or choose a photo</span>
        )}
        <input className="visually-hidden" type="file" accept="image/*" onChange={onPhoto} />
      </label>
      <div className="photo-actions">
        {preview && !processing && <span className="muted">Tap the photo to change it</span>}
        <button type="button" className="btn" onClick={onPasteButton} disabled={processing}>Paste</button>
      </div>
      {draft.transparent && (
        <label className="check-row">
          <input type="checkbox" checked={draft.outline} onChange={(e) => set('outline', e.target.checked)} />
          White outline
        </label>
      )}

      <div className="field">
        <label htmlFor="name">Name</label>
        <input id="name" className="input" value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="Blue straight-leg jeans" />
      </div>

      <div className="field">
        <span className="label">Category</span>
        <div className="chips wrap">
          {CATEGORIES.map((c) => (
            <button key={c} type="button" className={`chip${draft.category === c ? ' on' : ''}`} onClick={() => set('category', c)}>
              {LABELS[c]}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="type">Type</label>
        <input id="type" className="input" value={draft.type} onChange={(e) => set('type', e.target.value)} placeholder="jeans, skirt, shirt…" />
      </div>

      <div className="field">
        <span className="label">How it fits</span>
        <div className="chips wrap">
          {FITS.map((f) => (
            <button key={f} type="button" className={`chip${draft.fit === f ? ' on' : ''}`} onClick={() => set('fit', f)}>
              {LABELS[f]}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span className="label">Weather</span>
        <div className="chips wrap">
          {WEATHERS.map((w) => (
            <button key={w} type="button" className={`chip${draft.weather.includes(w) ? ' on' : ''}`} onClick={() => toggleWeather(w)} aria-pressed={draft.weather.includes(w)}>
              {LABELS[w]}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="tags">Tags</label>
        <input id="tags" className="input" value={draft.tagsText} onChange={(e) => set('tagsText', e.target.value)} placeholder="work, linen, favourite" />
      </div>

      <div className="field">
        <label htmlFor="notes">Notes</label>
        <textarea id="notes" className="input" value={draft.notes} onChange={(e) => set('notes', e.target.value)} />
      </div>

      {errors.length > 0 && (
        <ul className="error" role="alert">
          {errors.map((m) => <li key={m}>{m}</li>)}
        </ul>
      )}

      <div className="btn-row">
        <button type="submit" className="btn primary" disabled={saving || processing}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </form>
  )
}

