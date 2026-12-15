import { useState } from 'react'
import { isStandalone } from '../lib/standalone'

/**
 * On iPhone, a Home Screen app has its own storage, separate from Safari's, so anything
 * added in a Safari tab stays behind. Warn before the user starts adding clothes there.
 */
export function InstallBanner() {
  const [hidden, setHidden] = useState(() => isStandalone())
  if (hidden) return null
  return (
    <div className="notice" role="note" style={{ marginTop: 0, marginBottom: 12 }}>
      <strong>Open Wardrobe from your Home Screen.</strong> In Safari, tap Share → Add to Home Screen, then
      use that icon. Clothes added here in the browser stay in the browser and won’t appear in the Home
      Screen app.{' '}
      <button type="button" className="back" style={{ minHeight: 0, padding: 0 }} onClick={() => setHidden(true)}>
        Dismiss
      </button>
    </div>
  )
}
