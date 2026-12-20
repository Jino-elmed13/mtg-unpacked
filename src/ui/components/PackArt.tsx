import type { CSSProperties } from 'react'
import type { PackDefinition, SetDefinition } from '../../core/types'

/** CSS だけで描いたパック（公式のパッケージ画像は使わない） */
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
