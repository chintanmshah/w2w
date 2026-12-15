let registration: ServiceWorkerRegistration | undefined

/** Called once the offline service worker is registered (see UpdateBanner). */
export function setRegistration(r: ServiceWorkerRegistration | undefined): void {
  registration = r
}

/**
 * Asks the browser to look for a new version of the app now. If there is one, it downloads in
 * the background and the update banner offers Reload. Returns false when there is no service
 * worker (e.g. the development server).
 */
export async function checkForAppUpdate(): Promise<boolean> {
  if (!registration) return false
  try {
    await registration.update()
  } catch {
    // offline: nothing to do
  }
  return true
}
