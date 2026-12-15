export const THEME_PREFS = ['system', 'light', 'dark'] as const
export type ThemePref = (typeof THEME_PREFS)[number]

/** Page background per theme; also used for the browser/status bar colour. Keep in sync with styles.css. */
export const THEME_COLORS = { light: '#f6f5f2', dark: '#121212' } as const

const KEY = 'wardrobe:theme'
type KV = Pick<Storage, 'getItem' | 'setItem'>

export function loadThemePref(store: KV): ThemePref {
  const value = store.getItem(KEY)
  return (THEME_PREFS as readonly string[]).includes(value ?? '') ? (value as ThemePref) : 'system'
}

export function saveThemePref(store: KV, pref: ThemePref): void {
  store.setItem(KEY, pref)
}

interface RootLike {
  setAttribute(name: string, value: string): void
  removeAttribute(name: string): void
}

/**
 * Applies a theme: 'light'/'dark' are forced with data-theme on <html>; 'system' removes it so
 * the prefers-color-scheme media query in styles.css decides. The browser-bar colour uses two
 * <meta name="theme-color" media="…"> tags: for 'system' each keeps its own colour and the phone
 * picks one; a forced theme writes its colour into both.
 */
export function applyTheme(
  pref: ThemePref,
  root: RootLike,
  themeColorMetas: ArrayLike<{ media: string; content: string }>,
): void {
  if (pref === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', pref)
  for (const meta of Array.from(themeColorMetas)) {
    const own = meta.media.includes('dark') ? THEME_COLORS.dark : THEME_COLORS.light
    meta.content = pref === 'system' ? own : THEME_COLORS[pref]
  }
}
