import { useRegisterSW } from 'virtual:pwa-register/react'
import { applyUpdate, getRegistration, setRegistration } from '../lib/sw'

/** Registers the offline service worker and offers a reload when a new version is ready. */
export function UpdateBanner() {
  const {
    needRefresh: [needRefresh],
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      setRegistration(registration)
      if (!registration) return
      // Home Screen apps on iOS resume without reloading, so look for updates on every return.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void registration.update()
      })
    },
  })

  if (!needRefresh) return null
  return (
    <div className="notice update" role="status">
      <span>A new version of Wardrobe is ready.</span>
      <button type="button" className="btn primary" onClick={() => void applyUpdate(getRegistration())}>
        Reload
      </button>
    </div>
  )
}
