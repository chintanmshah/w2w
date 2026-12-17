import { useState, type ChangeEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { addItem } from '../db/items'
import { bulkItemInput } from '../lib/bulk'
import { processPhoto } from '../lib/image'
import { useGoBack } from '../lib/nav'
import { CATEGORIES, LABELS, type Category } from '../types'

type Progress =
  | { state: 'idle' }
  | { state: 'adding'; done: number; total: number; failed: string[] }
  | { state: 'finished'; added: number; failed: string[] }

const PLURAL: Record<Category, [string, string]> = {
  top: ['top', 'tops'],
  bottom: ['bottom', 'bottoms'],
  dress: ['dress', 'dresses'],
  outerwear: ['outerwear item', 'outerwear items'],
  shoes: ['pair of shoes', 'pairs of shoes'],
  accessory: ['accessory', 'accessories'],
}

export function BulkAddScreen() {
  const navigate = useNavigate()
  const goBack = useGoBack('/')
  const [category, setCategory] = useState<Category | null>(null)
  const [progress, setProgress] = useState<Progress>({ state: 'idle' })

  async function onFiles(e: ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])]
    e.target.value = ''
    if (!category || files.length === 0) return
    const failed: string[] = []
    let added = 0
    // One at a time: decoding many full-size photos at once can run a phone out of memory.
    for (let i = 0; i < files.length; i++) {
      setProgress({ state: 'adding', done: i, total: files.length, failed: [...failed] })
      try {
        await addItem(bulkItemInput(files[i].name, category, await processPhoto(files[i])))
        added++
      } catch {
        failed.push(files[i].name || `Photo ${i + 1}`)
      }
    }
    setProgress({ state: 'finished', added, failed })
  }

  const adding = progress.state === 'adding'

  return (
    <>
      <button type="button" className="back" onClick={goBack} disabled={adding}>‹ Back</button>
      <h1>Add many</h1>
      <p className="muted">
        Pick a category, then choose all its photos at once. Each photo becomes an item you can finish
        later, a few seconds each.
      </p>

      <div className="field">
        <span className="label">Category for this batch</span>
        <div className="chips wrap" role="radiogroup" aria-label="Category">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={category === c}
              className={`chip${category === c ? ' on' : ''}`}
              onClick={() => setCategory(c)}
              disabled={adding}
            >
              {LABELS[c]}
            </button>
          ))}
        </div>
      </div>

      <div className="btn-row">
        <label className={`btn primary${!category || adding ? ' disabled' : ''}`} aria-disabled={!category || adding}>
          {progress.state === 'finished' ? 'Choose more photos' : 'Choose photos'}
          <input
            className="visually-hidden"
            type="file"
            accept="image/*"
            multiple
            onChange={onFiles}
            disabled={!category || adding}
          />
        </label>
      </div>
      {!category && <p className="muted" style={{ fontSize: 13 }}>Pick a category first.</p>}

      {progress.state === 'adding' && (
        <div className="notice" role="status">
          Adding {progress.done + 1} of {progress.total}…
          <progress className="bulk-progress" value={progress.done} max={progress.total} />
          <span className="muted" style={{ fontSize: 13 }}>Keep the app open until this finishes.</span>
        </div>
      )}

      {progress.state === 'finished' && (
        <div className="notice" role="status">
          <p style={{ margin: 0 }}>
            {progress.added === 0
              ? 'No photos were added.'
              : `Added ${progress.added} ${PLURAL[category!][progress.added === 1 ? 0 : 1]}.`}
          </p>
          {progress.failed.length > 0 && (
            <p className="error" style={{ margin: '8px 0 0' }}>
              {progress.failed.length === 1 ? 'This one' : `These ${progress.failed.length}`} couldn’t be read:{' '}
              {progress.failed.join(', ')}
            </p>
          )}
          {progress.added > 0 && (
            <div className="btn-row">
              <button type="button" className="btn primary" onClick={() => navigate('/items/review')}>
                Add details now
              </button>
              <Link to="/" className="btn">Later</Link>
            </div>
          )}
        </div>
      )}

      <h2>Tips</h2>
      <ul className="muted tips">
        <li>Photograph one category at a time, then add each batch here.</li>
        <li>
          For cut-outs, remove the backgrounds first: on iPhone with a Shortcut using “Remove Background”,
          on a Mac with Quick Actions → Remove Background. Save them to Files and choose them from Files,
          not Photos, so the see-through background is kept.
        </li>
      </ul>
    </>
  )
}
