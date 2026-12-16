import { useEffect, useState } from 'react'
import { clearAllFilters, defaultSettings, loadBrowse, saveBrowse, type BrowseState, type Settings } from '../lib/browse'
import type { Category } from '../types'

const listeners = new Set<(state: BrowseState) => void>()
let current: BrowseState =
  typeof localStorage === 'undefined' ? { categories: {}, combined: defaultSettings() } : loadBrowse(localStorage)

function set(next: BrowseState) {
  current = next
  saveBrowse(localStorage, next)
  listeners.forEach((l) => l(next))
}

export function setCategorySettings(category: Category, settings: Settings): void {
  set({ ...current, categories: { ...current.categories, [category]: settings } })
}

export function setCombinedSettings(settings: Settings): void {
  set({ ...current, combined: settings })
}

/** The combined grid starts fresh each time it is switched on. */
export function resetCombined(): void {
  set({ ...current, combined: defaultSettings() })
}

export function clearFilters(): void {
  set(clearAllFilters(current))
}

/** Shared by the Closet and Log, so a filter set in one is already set in the other. */
export function useBrowseState(): BrowseState {
  const [state, setState] = useState(current)
  useEffect(() => {
    listeners.add(setState)
    return () => void listeners.delete(setState)
  }, [])
  return state
}
