import type { ItemInput } from '../types'

export function itemInput(overrides: Partial<ItemInput> = {}): ItemInput {
  return {
    name: 'Blue jeans',
    category: 'bottom',
    type: 'jeans',
    fit: 'just-right',
    weather: ['cool'],
    tags: [],
    notes: '',
    photo: new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/jpeg' }),
    thumb: new Blob([new Uint8Array([5, 6])], { type: 'image/jpeg' }),
    ...overrides,
  }
}
