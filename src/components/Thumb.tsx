import { useItemImageUrl } from '../hooks/useItemImageUrl'
import { cutoutClass } from '../lib/itemForm'
import type { Item } from '../types'

interface Props {
  item: Item
  size?: number
  selected?: boolean
  onClick?: () => void
}

export function Thumb({ item, size, selected, onClick }: Props) {
  const url = useItemImageUrl(item, 'thumb')
  const cutout = cutoutClass(item)
  const style = size ? { width: size } : undefined
  const img = cutout ? (
    <span className={`thumb cutout-box${selected ? ' selected' : ''}`} style={style}>
      <img className={cutout} src={url} alt={item.name} />
    </span>
  ) : (
    <img className={`thumb${selected ? ' selected' : ''}`} src={url} alt={item.name} style={style} />
  )
  if (!onClick) return img
  return (
    <button type="button" className="tile thumb-wrap" onClick={onClick} aria-pressed={selected}>
      {img}
      {selected && <span className="check" aria-hidden>✓</span>}
      <div className="name">{item.name}</div>
    </button>
  )
}
