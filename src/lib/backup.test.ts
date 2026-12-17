import { beforeEach, describe, expect, it } from 'vitest'
import { resetDb } from '../test/resetDb'
import { itemInput } from '../test/fixtures'
import { addItem, getItem, listItems } from '../db/items'
import { addOutfit, listOutfits } from '../db/outfits'
import { BackupError, backupFileName, exportBackup, importBackup } from './backup'

beforeEach(resetDb)

async function seed() {
  const jeans = await addItem(itemInput({ tags: ['denim'], weather: ['cool', 'cold'] }))
  const tee = await addItem(itemInput({ name: 'Tee', category: 'top' }))
  await addOutfit({ date: '2026-12-15', itemIds: [jeans.id, tee.id], notes: 'office' })
  return { jeans, tee }
}

const bytes = async (b: Blob) => [...new Uint8Array(await b.arrayBuffer())]

describe('backup', () => {
  it('round-trips items, outfits and photo bytes', async () => {
    const { jeans } = await seed()
    const blob = await exportBackup()
    expect(blob.type).toBe('application/json')

    await resetDb()
    expect(await importBackup(blob)).toEqual({ items: 2, outfits: 1 })

    const restored = await getItem(jeans.id)
    expect(restored?.tags).toEqual(['denim'])
    expect(restored?.photo.type).toBe('image/jpeg')
    expect(await bytes(restored!.photo)).toEqual(await bytes(jeans.photo))
    expect(await bytes(restored!.thumb)).toEqual(await bytes(jeans.thumb))
    const [outfit] = await listOutfits()
    expect(outfit.notes).toBe('office')
  })

  it('replaces existing data on import', async () => {
    await seed()
    const blob = await exportBackup()
    const extra = await addItem(itemInput({ name: 'Extra' }))
    await importBackup(blob)
    expect(await getItem(extra.id)).toBeUndefined()
    expect(await listItems()).toHaveLength(2)
  })

  it('rejects a foreign JSON file and leaves data untouched', async () => {
    await seed()
    const err = await importBackup(new Blob(['{"hello":1}'])).catch((e) => e)
    expect(err).toBeInstanceOf(BackupError)
    expect(err.message).toBe('This file is not a wardrobe backup.')
    expect(await listItems()).toHaveLength(2)
    expect(await listOutfits()).toHaveLength(1)
  })

  it('rejects a truncated file and leaves data untouched', async () => {
    await seed()
    const text = await (await exportBackup()).text()
    const err = await importBackup(new Blob([text.slice(0, text.length / 2)])).catch((e) => e)
    expect(err).toBeInstanceOf(BackupError)
    expect(await listItems()).toHaveLength(2)
  })

  it('rejects a backup with a damaged item and leaves data untouched', async () => {
    await seed()
    const data = JSON.parse(await (await exportBackup()).text())
    data.items[0].category = 'hat'
    const err = await importBackup(new Blob([JSON.stringify(data)])).catch((e) => e)
    expect(err.message).toBe('The backup file is damaged.')
    expect(await listItems()).toHaveLength(2)
  })

  it('rejects a backup from a newer version', async () => {
    await seed()
    const data = JSON.parse(await (await exportBackup()).text())
    data.version = 2
    const err = await importBackup(new Blob([JSON.stringify(data)])).catch((e) => e)
    expect(err.message).toBe('This backup was made by a newer version of the app.')
  })

  it('removes repeated items within an imported outfit', async () => {
    const { jeans, tee } = await seed()
    const data = JSON.parse(await (await exportBackup()).text())
    data.outfits[0].itemIds = [jeans.id, tee.id, jeans.id]
    await importBackup(new Blob([JSON.stringify(data)]))
    const [outfit] = await listOutfits()
    expect(outfit.itemIds).toEqual([jeans.id, tee.id])
  })

  it('rejects a backup with two outfits sharing an id, with a readable message', async () => {
    await seed()
    const data = JSON.parse(await (await exportBackup()).text())
    data.outfits.push({ ...data.outfits[0] })
    const err = await importBackup(new Blob([JSON.stringify(data)])).catch((e) => e)
    expect(err).toBeInstanceOf(BackupError)
    expect(err.message).toBe('The backup file is damaged.')
    expect(await listOutfits()).toHaveLength(1)
  })

  it('round-trips an empty wardrobe', async () => {
    const blob = await exportBackup()
    expect(JSON.parse(await blob.text()).items).toEqual([])
    expect(await importBackup(blob)).toEqual({ items: 0, outfits: 0 })
  })

  it('round-trips three items as valid JSON', async () => {
    await seed()
    await addItem(itemInput({ name: 'Third' }))
    const blob = await exportBackup()
    expect(JSON.parse(await blob.text()).items).toHaveLength(3)
    await resetDb()
    expect(await importBackup(blob)).toEqual({ items: 3, outfits: 1 })
  })

  it('round-trips the cut-out fields', async () => {
    const cut = await addItem(itemInput({ name: 'Cut-out', transparent: true, outline: false }))
    const blob = await exportBackup()
    await resetDb()
    await importBackup(blob)
    expect(await getItem(cut.id)).toMatchObject({ transparent: true, outline: false })
  })

  it('round-trips the needs-details flag', async () => {
    const draft = await addItem(itemInput({ name: 'Draft', needsDetails: true }))
    const blob = await exportBackup()
    await resetDb()
    await importBackup(blob)
    expect(await getItem(draft.id)).toMatchObject({ needsDetails: true })
  })

  it('imports items from backups made before cut-outs existed', async () => {
    const { jeans } = await seed()
    const data = JSON.parse(await (await exportBackup()).text())
    for (const i of data.items) { delete i.transparent; delete i.outline }
    await importBackup(new Blob([JSON.stringify(data)]))
    const item = await getItem(jeans.id)
    expect(item?.transparent).toBeUndefined()
    expect(item?.outline).toBeUndefined()
  })

  it('rejects a cut-out field of the wrong type as damaged', async () => {
    await seed()
    const data = JSON.parse(await (await exportBackup()).text())
    data.items[0].transparent = 'yes'
    const err = await importBackup(new Blob([JSON.stringify(data)])).catch((e) => e)
    expect(err.message).toBe('The backup file is damaged.')
  })

  it('names the file by date', () => {
    expect(backupFileName('2026-12-15')).toBe('wardrobe-backup-2026-12-15.json')
  })
})
