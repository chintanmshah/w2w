import { useCallback } from 'react'
import { useNavigate } from 'react-router'

/**
 * Where "back" should go. React Router keeps its position in history.state.idx; at 0 the
 * previous history entry is outside the app (or there is none), so use the fallback instead.
 */
export function backTarget(state: { idx?: number } | null | undefined, fallback: string): -1 | string {
  return state?.idx && state.idx > 0 ? -1 : fallback
}

/** Returns a function that goes back within the app, or replaces the page with `fallback`. */
export function useGoBack(fallback: string): () => void {
  const navigate = useNavigate()
  return useCallback(() => {
    const target = backTarget(window.history.state, fallback)
    if (target === -1) navigate(-1)
    else navigate(target, { replace: true })
  }, [navigate, fallback])
}
