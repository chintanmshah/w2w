import { CATEGORIES, type Category } from '../types'

type KV = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export interface LogDraft {
  date: string
  selected: string[]
  notes: string
}

const LOG_DRAFT_KEY = 'wardrobe:log-draft'

export function saveLogDraft(store: KV, draft: LogDraft): void {
  store.setItem(LOG_DRAFT_KEY, JSON.stringify(draft))
}

export function loadLogDraft(store: KV): LogDraft | null {
  try {
    const raw = JSON.parse(store.getItem(LOG_DRAFT_KEY) ?? 'null')
    if (
      raw &&
      typeof raw.date === 'string' &&
      typeof raw.notes === 'string' &&
      Array.isArray(raw.selected) &&
      raw.selected.every((x: unknown) => typeof x === 'string')
    ) {
      return { date: raw.date, selected: raw.selected, notes: raw.notes }
    }
  } catch {
    // corrupted draft: start fresh
  }
  return null
}

export function clearLogDraft(store: KV): void {
  store.removeItem(LOG_DRAFT_KEY)
}

export function parseCategory(value: string | null): Category | undefined {
  return (CATEGORIES as readonly string[]).includes(value ?? '') ? (value as Category) : undefined
}
