import { describe, expect, it } from 'vitest'
import { daysBetween, formatDate, todayLocal } from './dates'

describe('todayLocal', () => {
  it('uses the local date, not UTC', () => {
    const lateEvening = new Date(2026, 11, 15, 23, 30)
    expect(todayLocal(lateEvening)).toBe('2026-12-15')
  })

  it('pads month and day', () => {
    expect(todayLocal(new Date(2026, 0, 5, 9))).toBe('2026-01-05')
  })
})

describe('daysBetween', () => {
  it('counts days across a month boundary', () => {
    expect(daysBetween('2026-11-28', '2026-12-03')).toBe(5)
  })
})

describe('formatDate', () => {
  it('formats a stored date as the same calendar day', () => {
    const text = formatDate('2026-12-15')
    expect(text).toContain('15')
    expect(text).toContain('2026')
  })
})
