import { expect, it } from 'vitest'

it('has IndexedDB available in tests', () => {
  expect(typeof indexedDB.open).toBe('function')
})
