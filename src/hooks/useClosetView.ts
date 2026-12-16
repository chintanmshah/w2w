import { useEffect, useState } from 'react'
import { resetCombined } from './useBrowse'
import { loadClosetView, saveClosetView, type ClosetView } from '../lib/closetView'

const listeners = new Set<(view: ClosetView) => void>()
let current: ClosetView = typeof localStorage === 'undefined' ? 'sections' : loadClosetView(localStorage)

export function setClosetView(view: ClosetView): void {
  if (view === 'grid' && current !== 'grid') resetCombined()
  current = view
  saveClosetView(localStorage, view)
  listeners.forEach((l) => l(view))
}

export function useClosetView(): ClosetView {
  const [view, setView] = useState(current)
  useEffect(() => {
    listeners.add(setView)
    return () => void listeners.delete(setView)
  }, [])
  return view
}
