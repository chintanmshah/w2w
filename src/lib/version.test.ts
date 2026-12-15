import { describe, expect, it } from 'vitest'
import { compareBuilds, fetchLatestBuild, formatBuild, type BuildInfo } from './version'

const older: BuildInfo = { sha: 'aaa1111', builtAt: '2026-12-14T10:00:00.000Z' }
const newer: BuildInfo = { sha: 'bbb2222', builtAt: '2026-12-15T18:30:00.000Z' }

describe('formatBuild', () => {
  it('shows the commit and the local build time', () => {
    // Tests run in America/Los_Angeles: 18:30 UTC is 10:30 local.
    const text = formatBuild(newer)
    expect(text).toContain('bbb2222')
    expect(text).toContain('15')
    expect(text).toMatch(/10:30/)
  })

  it('marks a development build', () => {
    expect(formatBuild({ ...newer, dev: true })).toContain('development')
  })
})

describe('compareBuilds', () => {
  it('is up to date when the published build is the same commit', () => {
    expect(compareBuilds(newer, { ...newer })).toBe('latest')
  })

  it('is out of date when a newer build has been published', () => {
    expect(compareBuilds(older, newer)).toBe('outdated')
  })

  it('is ahead when running a build newer than the published one', () => {
    expect(compareBuilds(newer, older)).toBe('ahead')
  })
})

describe('fetchLatestBuild', () => {
  const respond = (body: unknown, ok = true) => async () => ({ ok, json: async () => body }) as Response

  it('returns the published build info', async () => {
    expect(await fetchLatestBuild(respond(newer))).toEqual(newer)
  })

  it('returns null when offline', async () => {
    const offline = async () => { throw new TypeError('Failed to fetch') }
    expect(await fetchLatestBuild(offline)).toBeNull()
  })

  it('returns null for a missing or malformed file', async () => {
    expect(await fetchLatestBuild(respond({}, false))).toBeNull()
    expect(await fetchLatestBuild(respond({ sha: 5 }))).toBeNull()
  })

  it('never serves a cached copy', async () => {
    let init: RequestInit | undefined
    await fetchLatestBuild(async (_url, i) => { init = i; return { ok: true, json: async () => newer } as Response })
    expect(init?.cache).toBe('no-store')
  })
})
