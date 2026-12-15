import { beforeEach, describe, expect, it } from 'vitest'
import { resetDb } from '../test/resetDb'
import { itemInput } from '../test/fixtures'
import { addItem, deleteItem, getItem, listItems, updateItem } from './items'
import { addOutfit, listOutfits } from './outfits'

beforeEach(resetDb)

describe('items', () => {
  it('adds an item with an id and matching timestamps', async () => {
    const item = await addItem(itemInput())
    expect(item.id).toMatch(/\S+/)
    expect(item.createdAt).toBe(item.updatedAt)
    expect(item.name).toBe('Blue jeans')
  })

  it('stores the photo as a jpeg Blob', async () => {
    const { id } = await addItem(itemInput())
    const stored = await getItem(id)
    expect(stored?.photo).toBeInstanceOf(Blob)
    expect(stored?.photo.type).toBe('image/jpeg')
  })

  it('updates fields and bumps updatedAt', async () => {
    const item = await addItem(itemInput())
    await new Promise((r) => setTimeout(r, 5))
    await updateItem(item.id, { name: 'Black jeans' })
    const stored = await getItem(item.id)
    expect(stored?.name).toBe('Black jeans')
    expect(stored!.updatedAt).toBeGreaterThan(item.updatedAt)
    expect(stored!.createdAt).toBe(item.createdAt)
  })

  it('lists by category, most recently updated first', async () => {
    const a = await addItem(itemInput({ name: 'A' }))
    await addItem(itemInput({ name: 'Tee', category: 'top' }))
    await new Promise((r) => setTimeout(r, 5))
    await addItem(itemInput({ name: 'B' }))
    await new Promise((r) => setTimeout(r, 5))
    await updateItem(a.id, { notes: 'touched' })
    const bottoms = await listItems('bottom')
    expect(bottoms.map((i) => i.name)).toEqual(['A', 'B'])
    expect(await listItems()).toHaveLength(3)
  })

  it('removes a deleted item from past outfits and drops outfits left empty', async () => {
    const jeans = await addItem(itemInput())
    const tee = await addItem(itemInput({ name: 'Tee', category: 'top' }))
    const a = await addOutfit({ date: '2026-12-01', itemIds: [jeans.id, tee.id], notes: '' })
    await addOutfit({ date: '2026-12-02', itemIds: [jeans.id], notes: '' })

    await deleteItem(jeans.id)

    expect(await getItem(jeans.id)).toBeUndefined()
    const outfits = await listOutfits()
    expect(outfits).toHaveLength(1)
    expect(outfits[0].id).toBe(a.id)
    expect(outfits[0].itemIds).toEqual([tee.id])
  })
})

describe('updating a missing item', () => {
  it('throws so the user is told instead of losing the edit', async () => {
    await expect(updateItem('gone', { name: 'x' })).rejects.toThrow('This item no longer exists.')
  })
})
