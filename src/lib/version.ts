export interface BuildInfo {
  /** Short git commit hash the build was made from. */
  sha: string
  /** ISO timestamp of the build. */
  builtAt: string
  /** True when served by the Vite dev server rather than a production build. */
  dev?: boolean
}

export type BuildStatus = 'latest' | 'outdated' | 'ahead'

export function formatBuild(build: BuildInfo): string {
  const when = new Date(build.builtAt).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  return `${build.sha} · ${when}${build.dev ? ' (development)' : ''}`
}

export function compareBuilds(running: BuildInfo, published: BuildInfo): BuildStatus {
  if (running.sha === published.sha) return 'latest'
  return Date.parse(published.builtAt) > Date.parse(running.builtAt) ? 'outdated' : 'ahead'
}

/** Reads version.json from the site the app was loaded from. Null if offline or unavailable. */
export async function fetchLatestBuild(
  fetchFn: (url: string, init?: RequestInit) => Promise<Response> = fetch,
): Promise<BuildInfo | null> {
  try {
    const res = await fetchFn('./version.json', { cache: 'no-store' })
    if (!res.ok) return null
    const data = await res.json()
    if (typeof data?.sha !== 'string' || typeof data?.builtAt !== 'string') return null
    return { sha: data.sha, builtAt: data.builtAt }
  } catch {
    return null
  }
}
