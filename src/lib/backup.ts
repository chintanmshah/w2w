import { db } from '../db/db'
import { CATEGORIES, FITS, WEATHERS, type Item, type Outfit } from '../types'

export class BackupError extends Error {}

const APP_ID = 'w2w-wardrobe'
const VERSION = 1

type BackupItem = Omit<Item, 'photo' | 'thumb'> & { photo: string; thumb: string }

export interface BackupFile {
  app: typeof APP_ID
  version: typeof VERSION
  exportedAt: string
  items: BackupItem[]
  outfits: Outfit[]
}

const NOT_A_BACKUP = 'This file is not a wardrobe backup.'
const TOO_NEW = 'This backup was made by a newer version of the app.'
const DAMAGED = 'The backup file is damaged.'

export function backupFileName(today: string): string {
  return `wardrobe-backup-${today}.json`
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  const data = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  const CHUNK = 0x8000
  for (let i = 0; i < data.length; i += CHUNK) {
    binary += String.fromCharCode(...data.subarray(i, i + CHUNK))
  }
  return `data:${blob.type || 'application/octet-stream'};base64,${btoa(binary)}`
}

const DATA_URL = /^data:([^;,]*);base64,([A-Za-z0-9+/=]*)$/

function dataUrlToBlob(url: string): Blob {
  const match = DATA_URL.exec(url)
  if (!match) throw new BackupError(DAMAGED)
  let binary: string
  try {
    binary = atob(match[2])
  } catch {
    throw new BackupError(DAMAGED)
  }
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: match[1] })
}

/**
 * Builds the backup as a Blob of small parts, one per item, so the whole wardrobe never has to
 * exist as one giant string in memory (the browser can keep Blob parts off the JS heap).
 */
export async function exportBackup(): Promise<Blob> {
  const header: Omit<BackupFile, 'items' | 'outfits'> = {
    app: APP_ID,
    version: VERSION,
    exportedAt: new Date().toISOString(),
  }
  const outfits = await db.outfits.toArray()
  const ids = await db.items.toCollection().primaryKeys()

  const parts: BlobPart[] = [JSON.stringify(header).slice(0, -1), ',"items":[']
  let wrote = false
  for (const id of ids) {
    const item = await db.items.get(id)
    if (!item) continue // deleted while exporting
    const entry: BackupItem = {
      ...item,
      photo: await blobToDataUrl(item.photo),
      thumb: await blobToDataUrl(item.thumb),
    }
    parts.push((wrote ? ',' : '') + JSON.stringify(entry))
    wrote = true
  }
  parts.push('],"outfits":', JSON.stringify(outfits), '}')
  return new Blob(parts, { type: 'application/json' })
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const isString = (v: unknown): v is string => typeof v === 'string'
const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every(isString)
const isOneOf = <T extends string>(list: readonly T[], v: unknown): v is T =>
  isString(v) && (list as readonly string[]).includes(v)
const isOptionalBoolean = (v: unknown): v is boolean | undefined => v === undefined || typeof v === 'boolean'
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

function readItem(raw: unknown): Item {
  if (
    !isObject(raw) ||
    !isString(raw.id) ||
    !isString(raw.name) ||
    !isOneOf(CATEGORIES, raw.category) ||
    !isString(raw.type) ||
    !isOneOf(FITS, raw.fit) ||
    !Array.isArray(raw.weather) ||
    !raw.weather.every((w) => isOneOf(WEATHERS, w)) ||
    !isStringArray(raw.tags) ||
    !isString(raw.notes) ||
    !isString(raw.photo) ||
    !isString(raw.thumb) ||
    typeof raw.createdAt !== 'number' ||
    typeof raw.updatedAt !== 'number' ||
    !isOptionalBoolean(raw.transparent) ||
    !isOptionalBoolean(raw.outline) ||
    !isOptionalBoolean(raw.needsDetails)
  ) {
    throw new BackupError(DAMAGED)
  }
  return {
    id: raw.id,
    name: raw.name,
    category: raw.category,
    type: raw.type,
    fit: raw.fit,
    weather: raw.weather,
    tags: raw.tags,
    notes: raw.notes,
    photo: dataUrlToBlob(raw.photo),
    thumb: dataUrlToBlob(raw.thumb),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    ...(raw.transparent !== undefined && { transparent: raw.transparent }),
    ...(raw.outline !== undefined && { outline: raw.outline }),
    ...(raw.needsDetails !== undefined && { needsDetails: raw.needsDetails }),
  }
}

function readOutfit(raw: unknown, itemIds: Set<string>): Outfit {
  if (
    !isObject(raw) ||
    !isString(raw.id) ||
    !isString(raw.date) ||
    !ISO_DATE.test(raw.date) ||
    !isStringArray(raw.itemIds) ||
    raw.itemIds.length === 0 ||
    !raw.itemIds.every((id) => itemIds.has(id)) ||
    !isString(raw.notes) ||
    typeof raw.createdAt !== 'number'
  ) {
    throw new BackupError(DAMAGED)
  }
  return { id: raw.id, date: raw.date, itemIds: [...new Set(raw.itemIds)], notes: raw.notes, createdAt: raw.createdAt }
}

/** Fully validates a backup's text. Throws BackupError with a message fit to show the user. */
export async function parseBackup(text: string): Promise<{ items: Item[]; outfits: Outfit[] }> {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new BackupError(looksLikeOurs(text) ? DAMAGED : NOT_A_BACKUP)
  }
  if (!isObject(data) || data.app !== APP_ID) throw new BackupError(NOT_A_BACKUP)
  if (typeof data.version !== 'number') throw new BackupError(DAMAGED)
  if (data.version > VERSION) throw new BackupError(TOO_NEW)
  if (!Array.isArray(data.items) || !Array.isArray(data.outfits)) throw new BackupError(DAMAGED)

  const items = data.items.map(readItem)
  const ids = new Set(items.map((i) => i.id))
  if (ids.size !== items.length) throw new BackupError(DAMAGED)
  const outfits = data.outfits.map((o) => readOutfit(o, ids))
  if (new Set(outfits.map((o) => o.id)).size !== outfits.length) throw new BackupError(DAMAGED)
  return { items, outfits }
}

function looksLikeOurs(text: string): boolean {
  return text.includes(`"app":"${APP_ID}"`)
}

/** Replaces all wardrobe data with the backup. Nothing changes unless the whole file is valid. */
export async function importBackup(file: Blob): Promise<{ items: number; outfits: number }> {
  const { items, outfits } = await parseBackup(await file.text())
  await db.transaction('rw', db.items, db.outfits, async () => {
    await db.items.clear()
    await db.outfits.clear()
    await db.items.bulkAdd(items)
    await db.outfits.bulkAdd(outfits)
  })
  return { items: items.length, outfits: outfits.length }
}
