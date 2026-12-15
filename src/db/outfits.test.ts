import { beforeEach, describe, expect, it } from 'vitest'
import { resetDb } from '../test/resetDb'
import { addOutfit, deleteOutfit, listOutfits, outfitsWithItem, updateOutfit } from './outfits'

beforeEach(resetDb)

const EMPTY = 'An outfit needs at least one item'

describe('outfits', () => {
  it('de-duplicates item ids within an outfit', async () => {
    const o = await addOutfit({ date: '2026-12-15', itemIds: ['a', 'a', 'b'], notes: '' })
    expect(o.itemIds).toEqual(['a', 'b'])
    const [stored] = await listOutfits()
    expect(stored.itemIds).toEqual(['a', 'b'])
  })

  it('rejects an outfit with no items', async () => {
    await expect(addOutfit({ date: '2026-12-15', itemIds: [], notes: '' })).rejects.toThrow(EMPTY)
  })

  it('rejects an update that empties the outfit', async () => {
    const o = await addOutfit({ date: '2026-12-15', itemIds: ['a'], notes: '' })
    await expect(updateOutfit(o.id, { itemIds: [] })).rejects.toThrow(EMPTY)
  })

  it('de-duplicates on update', async () => {
    const o = await addOutfit({ date: '2026-12-15', itemIds: ['a'], notes: '' })
    await updateOutfit(o.id, { itemIds: ['b', 'b'], notes: 'x' })
    const [stored] = await listOutfits()
    expect(stored.itemIds).toEqual(['b'])
    expect(stored.notes).toBe('x')
  })

  it('keeps two outfits on the same day and lists newest date first', async () => {
    await addOutfit({ date: '2026-12-10', itemIds: ['a'], notes: '' })
    const morning = await addOutfit({ date: '2026-12-15', itemIds: ['a'], notes: '' })
    await new Promise((r) => setTimeout(r, 5))
    const evening = await addOutfit({ date: '2026-12-15', itemIds: ['b'], notes: '' })
    const list = await listOutfits()
    expect(list.map((o) => o.id)).toEqual([evening.id, morning.id, list[2].id])
    expect(list[2].date).toBe('2026-12-10')
  })

  it('finds outfits containing an item', async () => {
    const one = await addOutfit({ date: '2026-12-10', itemIds: ['a', 'b'], notes: '' })
    await addOutfit({ date: '2026-12-11', itemIds: ['b'], notes: '' })
    const found = await outfitsWithItem('a')
    expect(found.map((o) => o.id)).toEqual([one.id])
  })

  it('deletes an outfit', async () => {
    const o = await addOutfit({ date: '2026-12-10', itemIds: ['a'], notes: '' })
    await deleteOutfit(o.id)
    expect(await listOutfits()).toEqual([])
  })
})

describe('updating a missing outfit', () => {
  it('throws so the user is told instead of losing the edit', async () => {
    await expect(updateOutfit('gone', { notes: 'x' })).rejects.toThrow('This outfit no longer exists.')
  })
})

describe('saving an outfit unchanged', () => {
  it('does not report it as missing', async () => {
    const o = await addOutfit({ date: '2026-12-15', itemIds: ['a'], notes: 'same' })
    await expect(updateOutfit(o.id, { date: '2026-12-15', itemIds: ['a'], notes: 'same' })).resolves.toBeUndefined()
  })
})
