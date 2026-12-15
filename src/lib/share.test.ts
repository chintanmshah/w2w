import { describe, expect, it } from 'vitest'
import { shareFailureAction } from './share'

const err = (name: string) => Object.assign(new Error(name), { name })

describe('shareFailureAction', () => {
  it('ignores a share the user cancelled', () => {
    expect(shareFailureAction(err('AbortError'))).toBe('ignore')
  })

  it('falls back to a download when iOS refuses the share (gesture expired)', () => {
    expect(shareFailureAction(err('NotAllowedError'))).toBe('download')
  })

  it('falls back to a download when the file type is not shareable', () => {
    expect(shareFailureAction(err('TypeError'))).toBe('download')
  })

  it('reports anything else', () => {
    expect(shareFailureAction(err('DataError'))).toBe('report')
  })
})
