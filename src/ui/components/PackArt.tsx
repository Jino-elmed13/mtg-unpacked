import type { CSSProperties } from 'react'
import type { PackDefinition, SetDefinition } from '../../core/types'

export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`

/**
 * パックの見た目。パック画像があればそれを、なければ CSS で描いたパックを表示する。
 * 画像は「上端の切り取り部分」と「本体」の2枚に分けて重ね、開封時に上端だけ飛ばす。
 */
export function PackArt({
  set,
  pack,
  className,
  style,
}: {
  set: SetDefinition
  pack: PackDefinition
  className?: string
  style?: CSSProperties
}) {
  if (pack.image) {
    const src = asset(pack.image)
    return (
      <div className={`pack-photo ${className ?? ''}`} style={style}>
        <img className="pack-photo-body" src={src} alt={`${set.name} ${pack.name}`} draggable={false} />
        <img className="pack-photo-top" src={src} alt="" aria-hidden draggable={false} />
      </div>
    )
  }
  return (
    <div className={`pack pack-${set.code} ${className ?? ''}`} style={style}>
      <div className="pack-crimp pack-crimp-top" />
      <div className="pack-body">
        <div className="pack-crystal" />
        <div className="pack-set">{set.name}</div>
        <div className="pack-kind">{pack.name}</div>
        <div className="pack-count">15 CARDS + TOKEN</div>
      </div>
      <div className="pack-crimp pack-crimp-bottom" />
    </div>
  )
}
