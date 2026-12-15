import { describe, expect, it } from 'vitest'
import { fitWithin, hasTransparency } from './image'

describe('fitWithin', () => {
  it('shrinks a landscape photo to the max width', () => {
    expect(fitWithin(4032, 3024, 1600)).toEqual({ width: 1600, height: 1200 })
  })

  it('shrinks a portrait photo to the max height', () => {
    expect(fitWithin(3024, 4032, 1600)).toEqual({ width: 1200, height: 1600 })
  })

  it('never enlarges a small image', () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 })
  })

  it('rounds to whole pixels', () => {
    expect(fitWithin(1000, 333, 400)).toEqual({ width: 400, height: 133 })
  })
})

describe('hasTransparency', () => {
  const pixels = (...alphas: number[]) => new Uint8ClampedArray(alphas.flatMap((a) => [10, 20, 30, a]))

  it('is false when every pixel is fully opaque', () => {
    expect(hasTransparency(pixels(255, 255, 255))).toBe(false)
  })

  it('is true when even one pixel is slightly see-through', () => {
    expect(hasTransparency(pixels(255, 254, 255))).toBe(true)
  })

  it('is false for no pixels', () => {
    expect(hasTransparency(new Uint8ClampedArray())).toBe(false)
  })
})
