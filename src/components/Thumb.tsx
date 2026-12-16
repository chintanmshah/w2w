import { useItemImageUrl } from '../hooks/useItemImageUrl'
import { cutoutClass } from '../lib/itemForm'
import type { Item } from '../types'

interface Props {
  item: Item
  size?: number
  selected?: boolean
  onClick?: () => void
  /** Small label in the image's bottom-right corner, such as time since last worn. */
  badge?: string
}

export function Thumb({ item, size, selected, onClick, badge }: Props) {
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
  const pic = badge ? (
    <span className="thumb-frame">
      {img}
      <span className="worn-badge" title={`Last worn ${badge} ago`}>{badge}</span>
    </span>
  ) : (
    img
  )
  if (!onClick) return pic
  return (
    <button type="button" className="tile thumb-wrap" onClick={onClick} aria-pressed={selected}>
      {pic}
      {selected && <span className="check" aria-hidden>✓</span>}
      <div className="name">{item.name}</div>
    </button>
  )
}
