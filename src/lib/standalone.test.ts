import { describe, expect, it } from 'vitest'
import { isStandalone } from './standalone'

const env = (displayStandalone: boolean, navStandalone?: boolean) => ({
  matchMedia: (q: string) => ({ matches: q === '(display-mode: standalone)' && displayStandalone }),
  navigator: { standalone: navStandalone },
})

describe('isStandalone', () => {
  it('is true when launched from the iOS Home Screen', () => {
    expect(isStandalone(env(false, true))).toBe(true)
  })

  it('is true when the display mode is standalone', () => {
    expect(isStandalone(env(true))).toBe(true)
  })

  it('is false in a Safari tab', () => {
    expect(isStandalone(env(false, false))).toBe(false)
  })
})
