import { describe, expect, it } from 'vitest'
import { applyUpdate } from './sw'

/** A minimal stand-in for a waiting ServiceWorker. */
function fakeWorker(activatesOnSkip: boolean) {
  const listeners: Array<() => void> = []
  const worker = {
    state: 'installed' as string,
    messages: [] as unknown[],
    postMessage(msg: unknown) {
      worker.messages.push(msg)
      if (activatesOnSkip) {
        setTimeout(() => {
          worker.state = 'activated'
          listeners.forEach((l) => l())
        }, 10)
      }
    },
    addEventListener(_type: 'statechange', l: () => void) {
      listeners.push(l)
    },
    removeEventListener() {},
  }
  return worker
}

describe('applyUpdate', () => {
  it('tells the waiting version to take over, then reloads once it is active', async () => {
    const waiting = fakeWorker(true)
    let reloadedWhen = ''
    await applyUpdate({ waiting } as unknown as ServiceWorkerRegistration, () => (reloadedWhen = waiting.state), 2000)
    expect(waiting.messages).toEqual([{ type: 'SKIP_WAITING' }])
    expect(reloadedWhen).toBe('activated')
  })

  it('reloads even when the page was never controlled (first launch after install)', async () => {
    // Nothing about the current page's controller is consulted: activation is enough.
    const waiting = fakeWorker(true)
    let reloads = 0
    await applyUpdate({ waiting } as unknown as ServiceWorkerRegistration, () => reloads++, 2000)
    expect(reloads).toBe(1)
  })

  it('reloads straight away when the new version is already active', async () => {
    let reloads = 0
    await applyUpdate({ waiting: null } as unknown as ServiceWorkerRegistration, () => reloads++, 2000)
    expect(reloads).toBe(1)
  })

  it('still reloads if the new version never reports back', async () => {
    const waiting = fakeWorker(false)
    let reloads = 0
    const started = Date.now()
    await applyUpdate({ waiting } as unknown as ServiceWorkerRegistration, () => reloads++, 50)
    expect(reloads).toBe(1)
    expect(Date.now() - started).toBeGreaterThanOrEqual(45)
  })

  it('reloads when there is no service worker at all', async () => {
    let reloads = 0
    await applyUpdate(undefined, () => reloads++, 2000)
    expect(reloads).toBe(1)
  })
})
