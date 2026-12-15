import { useEffect, useState } from 'react'
import { applyTheme, loadThemePref, saveThemePref, type ThemePref } from '../lib/theme'

const listeners = new Set<(pref: ThemePref) => void>()
let current: ThemePref = typeof localStorage === 'undefined' ? 'system' : loadThemePref(localStorage)

function apply(pref: ThemePref) {
  applyTheme(pref, document.documentElement, document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'))
}

/** Applies the saved theme. 'System' then follows the phone through CSS media queries alone. */
export function initTheme(): void {
  apply(current)
}

export function setTheme(pref: ThemePref): void {
  current = pref
  saveThemePref(localStorage, pref)
  apply(pref)
  listeners.forEach((l) => l(pref))
}

export function useThemePref(): ThemePref {
  const [pref, setPref] = useState(current)
  useEffect(() => {
    listeners.add(setPref)
    return () => void listeners.delete(setPref)
  }, [])
  return pref
}
