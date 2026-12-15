import { describe, expect, it } from 'vitest'
import { applyTheme, loadThemePref, saveThemePref, THEME_COLORS } from './theme'

class MemoryStorage {
  data = new Map<string, string>()
  getItem(k: string) { return this.data.get(k) ?? null }
  setItem(k: string, v: string) { this.data.set(k, v) }
  removeItem(k: string) { this.data.delete(k) }
}

function fakeRoot() {
  const attrs = new Map<string, string>()
  return {
    attrs,
    setAttribute: (k: string, v: string) => void attrs.set(k, v),
    removeAttribute: (k: string) => void attrs.delete(k),
  }
}

describe('theme preference', () => {
  it('defaults to following the system', () => {
    expect(loadThemePref(new MemoryStorage())).toBe('system')
  })

  it('remembers a chosen theme', () => {
    const store = new MemoryStorage()
    saveThemePref(store, 'dark')
    expect(loadThemePref(store)).toBe('dark')
  })

  it('ignores an unknown stored value', () => {
    const store = new MemoryStorage()
    store.setItem('wardrobe:theme', 'purple')
    expect(loadThemePref(store)).toBe('system')
  })
})

const metas = () => [
  { media: '(prefers-color-scheme: light)', content: '' },
  { media: '(prefers-color-scheme: dark)', content: '' },
]

describe('applyTheme', () => {
  it('forces dark or light with a data-theme attribute', () => {
    const root = fakeRoot()
    applyTheme('dark', root, metas())
    expect(root.attrs.get('data-theme')).toBe('dark')
    applyTheme('light', root, metas())
    expect(root.attrs.get('data-theme')).toBe('light')
  })

  it('removes the attribute for system so the CSS media query decides', () => {
    const root = fakeRoot()
    applyTheme('dark', root, metas())
    applyTheme('system', root, metas())
    expect(root.attrs.has('data-theme')).toBe(false)
  })

  it('lets each browser-bar colour tag follow its own media query for system', () => {
    const m = metas()
    applyTheme('system', fakeRoot(), m)
    expect(m.map((x) => x.content)).toEqual([THEME_COLORS.light, THEME_COLORS.dark])
  })

  it('uses the forced colour for both tags when a theme is chosen', () => {
    const m = metas()
    applyTheme('dark', fakeRoot(), m)
    expect(m.map((x) => x.content)).toEqual([THEME_COLORS.dark, THEME_COLORS.dark])
    applyTheme('light', fakeRoot(), m)
    expect(m.map((x) => x.content)).toEqual([THEME_COLORS.light, THEME_COLORS.light])
  })
})
