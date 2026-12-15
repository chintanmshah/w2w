import { describe, expect, it } from 'vitest'
import { backTarget } from './nav'

describe('backTarget', () => {
  it('steps back when the app has its own history to return to', () => {
    expect(backTarget({ idx: 2 }, '/')).toBe(-1)
  })

  it('goes to the fallback when this is the first page (opened from a link or relaunch)', () => {
    expect(backTarget({ idx: 0 }, '/history')).toBe('/history')
  })

  it('goes to the fallback when there is no router history state', () => {
    expect(backTarget(null, '/')).toBe('/')
  })
})
