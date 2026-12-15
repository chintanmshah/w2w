import { describe, expect, it } from 'vitest'
import { formatBytes } from './storage'

describe('formatBytes', () => {
  it('shows small sizes in KB', () => expect(formatBytes(2048)).toBe('2 KB'))
  it('shows larger sizes in MB with one decimal', () => expect(formatBytes(12.34 * 1024 * 1024)).toBe('12.3 MB'))
  it('shows gigabytes', () => expect(formatBytes(3 * 1024 ** 3)).toBe('3.0 GB'))
})
