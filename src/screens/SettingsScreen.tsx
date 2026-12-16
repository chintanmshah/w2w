import { useEffect, useState, type ChangeEvent } from 'react'
import { BackupError, backupFileName, exportBackup, importBackup } from '../lib/backup'
import { todayLocal } from '../lib/dates'
import { saveFile } from '../lib/share'
import { formatBytes, isPersisted, storageEstimate } from '../lib/storage'
import { setClosetView, useClosetView } from '../hooks/useClosetView'
import { setTheme, useThemePref } from '../hooks/useTheme'
import { CLOSET_VIEWS, type ClosetView } from '../lib/closetView'
import { THEME_PREFS, type ThemePref } from '../lib/theme'
import { checkForAppUpdate } from '../lib/sw'
import { compareBuilds, fetchLatestBuild, formatBuild, type BuildInfo, type BuildStatus } from '../lib/version'

const RUNNING: BuildInfo = __APP_BUILD__

type UpdateCheck =
  | { state: 'checking' }
  | { state: 'done'; status: BuildStatus; latest: BuildInfo }
  | { state: 'unavailable' }

const THEME_LABELS: Record<ThemePref, string> = { system: 'System', light: 'Light', dark: 'Dark' }
const VIEW_LABELS: Record<ClosetView, string> = { sections: 'By category', grid: 'Combined' }

type Status = { kind: 'ok' | 'error'; text: string } | null

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function SettingsScreen() {
  const [status, setStatus] = useState<Status>(null)
  const [busy, setBusy] = useState(false)
  const [usage, setUsage] = useState<string>()
  const [persisted, setPersisted] = useState<boolean>()
  const [prepared, setPrepared] = useState<{ blob: Blob; name: string } | null>(null)
  const theme = useThemePref()
  const closetView = useClosetView()
  const [check, setCheck] = useState<UpdateCheck | null>(null)

  async function onCheckUpdates() {
    setCheck({ state: 'checking' })
    const [latest] = await Promise.all([fetchLatestBuild(), checkForAppUpdate()])
    setCheck(latest ? { state: 'done', status: compareBuilds(RUNNING, latest), latest } : { state: 'unavailable' })
  }

  useEffect(() => {
    if (!RUNNING.dev) void onCheckUpdates()
  }, [])

  async function refreshStorage() {
    const est = await storageEstimate()
    setUsage(est ? formatBytes(est.usage) : undefined)
    setPersisted(await isPersisted())
  }

  useEffect(() => {
    void refreshStorage()
  }, [])

  // Step 1: build the backup. Step 2 (a separate tap) hands it to the share sheet, because
  // iOS only opens the share sheet straight after a tap, not after a long export.
  async function onPrepare() {
    setBusy(true)
    setStatus(null)
    try {
      setPrepared({ blob: await exportBackup(), name: backupFileName(todayLocal()) })
    } catch (err) {
      setStatus({ kind: 'error', text: `Export failed: ${(err as Error).message}` })
    } finally {
      setBusy(false)
    }
  }

  async function onSave() {
    if (!prepared) return
    try {
      await saveFile(prepared.blob, prepared.name)
      setPrepared(null)
      setStatus({ kind: 'ok', text: 'Backup saved. Keep it somewhere safe, like iCloud Drive.' })
    } catch (err) {
      setStatus({ kind: 'error', text: `Export failed: ${(err as Error).message}` })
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

      <h2>Appearance</h2>
      <div className="chips" role="radiogroup" aria-label="Theme">
        {THEME_PREFS.map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={theme === t}
            className={`chip${theme === t ? ' on' : ''}`}
            onClick={() => setTheme(t)}
          >
            {THEME_LABELS[t]}
          </button>
        ))}
      </div>
      <p className="muted" style={{ fontSize: 13 }}>System follows your phone’s light or dark setting.</p>

      <h2>Closet layout</h2>
      <div className="chips" role="radiogroup" aria-label="Closet layout">
        {CLOSET_VIEWS.map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={closetView === v}
            className={`chip${closetView === v ? ' on' : ''}`}
            onClick={() => setClosetView(v)}
          >
            {VIEW_LABELS[v]}
          </button>
        ))}
      </div>
      <p className="muted" style={{ fontSize: 13 }}>
        Used by the Closet and Log. By category gives each kind of clothing its own row, sort and filters. Combined shows everything in one grid with one set of filters, cleared each time you switch to it.
      </p>

      <h2>Backup</h2>
      <p className="muted">
        Your clothes, photos and outfit logs live only on this phone. Export a backup now and then so you
        don’t lose them if the phone is lost or reset.
      </p>
      <div className="btn-row">
        {prepared ? (
          <button type="button" className="btn primary" onClick={onSave}>
            Save backup ({formatBytes(prepared.blob.size)})
          </button>
        ) : (
          <button type="button" className="btn primary" onClick={onPrepare} disabled={busy}>
            {busy ? 'Preparing…' : 'Export backup'}
          </button>
        )}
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

      <h2>About</h2>
      <dl className="facts">
        <dt>Version</dt>
        <dd>{formatBuild(RUNNING)}</dd>
        {check?.state === 'done' && check.status !== 'latest' && (
          <>
            <dt>Published</dt>
            <dd>{formatBuild(check.latest)}</dd>
          </>
        )}
      </dl>
      <div className="btn-row">
        <button type="button" className="btn" onClick={onCheckUpdates} disabled={check?.state === 'checking'}>
          {check?.state === 'checking' ? 'Checking…' : 'Check for updates'}
        </button>
      </div>
      {check && check.state !== 'checking' && (
        <p className={check.state === 'done' && check.status === 'outdated' ? 'notice' : 'muted'} role="status">
          {check.state === 'unavailable'
            ? RUNNING.dev
              ? 'Development server: there is no published version to compare with.'
              : 'Couldn’t check right now — you may be offline.'
            : check.status === 'latest'
              ? 'You’re on the latest version.'
              : check.status === 'outdated'
                ? 'A newer version is published. Tap Reload in the banner when it appears (or close and reopen the app).'
                : 'This copy is newer than the published version.'}
        </p>
      )}
    </>
  )
}
