interface Env {
  matchMedia: (query: string) => { matches: boolean }
  navigator: { standalone?: boolean }
}

/** True when the app was opened from the Home Screen rather than a browser tab. */
export function isStandalone(env: Env = window as unknown as Env): boolean {
  return env.navigator.standalone === true || env.matchMedia('(display-mode: standalone)').matches
}
