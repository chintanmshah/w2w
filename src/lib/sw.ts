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

/** Exported for the update banner; the registration recorded by setRegistration. */
export function getRegistration(): ServiceWorkerRegistration | undefined {
  return registration
}

/**
 * Switches to the waiting new version and reloads the page.
 *
 * Doesn't rely on a 'controllerchange' event: a page opened before the service worker first
 * installed (e.g. the first launch from the Home Screen, which iOS may keep alive for days) is
 * never controlled, so that event never arrives. Instead: tell the waiting worker to take over,
 * wait until it is active (or give up waiting after `timeoutMs`), then reload. The reloaded
 * page is served by the new version.
 */
export async function applyUpdate(
  reg: ServiceWorkerRegistration | undefined,
  reload: () => void = () => window.location.reload(),
  timeoutMs = 3000,
): Promise<void> {
  const waiting = reg?.waiting
  if (waiting) {
    await new Promise<void>((resolve) => {
      const done = () => {
        clearTimeout(timer)
        waiting.removeEventListener('statechange', onState)
        resolve()
      }
      const onState = () => {
        if (waiting.state === 'activated' || waiting.state === 'redundant') done()
      }
      const timer = setTimeout(done, timeoutMs)
      waiting.addEventListener('statechange', onState)
      waiting.postMessage({ type: 'SKIP_WAITING' })
    })
  }
  reload()
}
