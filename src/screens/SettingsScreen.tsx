import { useEffect, useState, type ChangeEvent } from 'react'
import { BackupError, backupFileName, exportBackup, importBackup } from '../lib/backup'
import { todayLocal } from '../lib/dates'
import { saveFile } from '../lib/share'
import { formatBytes, isPersisted, storageEstimate } from '../lib/storage'

type Status = { kind: 'ok' | 'error'; text: string } | null

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function SettingsScreen() {
  const [status, setStatus] = useState<Status>(null)
  const [busy, setBusy] = useState(false)
  const [usage, setUsage] = useState<string>()
  const [persisted, setPersisted] = useState<boolean>()

  async function refreshStorage() {
    const est = await storageEstimate()
    setUsage(est ? formatBytes(est.usage) : undefined)
    setPersisted(await isPersisted())
  }

  useEffect(() => {
    void refreshStorage()
  }, [])

  async function onExport() {
    setBusy(true)
    setStatus(null)
    try {
      await saveFile(await exportBackup(), backupFileName(todayLocal()))
      setStatus({ kind: 'ok', text: 'Backup ready. Keep it somewhere safe, like iCloud Drive.' })
    } catch (err) {
      setStatus({ kind: 'error', text: `Export failed: ${(err as Error).message}` })
    } finally {
      setBusy(false)
    }
  }

  async function onImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!confirm('Replace everything in your wardrobe with this backup?')) return
    setBusy(true)
    setStatus(null)
    try {
      const counts = await importBackup(file)
      setStatus({ kind: 'ok', text: `Restored ${plural(counts.items, 'item')} and ${plural(counts.outfits, 'outfit')}.` })
      void refreshStorage()
    } catch (err) {
      const text = err instanceof BackupError ? err.message : `Import failed: ${(err as Error).message}`
      setStatus({ kind: 'error', text })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h1>Settings</h1>

      <h2>Backup</h2>
      <p className="muted">
        Your clothes, photos and outfit logs live only on this phone. Export a backup now and then so you
        don’t lose them if the phone is lost or reset.
      </p>
      <div className="btn-row">
        <button type="button" className="btn primary" onClick={onExport} disabled={busy}>Export backup</button>
        <label className="btn" aria-disabled={busy}>
          Import backup
          <input className="visually-hidden" type="file" accept="application/json,.json" onChange={onImport} disabled={busy} />
        </label>
      </div>
      {status && (
        <p className={status.kind === 'error' ? 'error' : 'notice'} role="status">{status.text}</p>
      )}

      <h2>Storage</h2>
      <dl className="facts">
        <dt>Used</dt>
        <dd>{usage ?? 'Unknown'}</dd>
        <dt>Protected</dt>
        <dd>
          {persisted === undefined ? '…' : persisted ? 'Yes — the phone won’t clear it to free space' : 'Not confirmed — add the app to your Home Screen'}
        </dd>
      </dl>
    </>
  )
}
