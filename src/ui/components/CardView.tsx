import { useState, type CSSProperties, type PointerEvent } from 'react'
import { displayName, imageUrl, type ImageSize } from '../../core/images'
import { isSpecialFoil } from '../../core/finish'
import type { Card, Finish } from '../../core/types'
import { asset } from './PackArt'

interface Props {
  card: Card
  finish?: Finish
  lang: 'ja' | 'en'
  size?: ImageSize
  back?: boolean
  /** 未所持表示（グレーアウト） */
  dim?: boolean
  lazy?: boolean
  className?: string
  style?: CSSProperties
  onClick?: () => void
}

const RARITY_LABEL = { common: 'C', uncommon: 'U', rare: 'R', mythic: 'M' } as const

/** カード1枚。画像が読めないときはカード名の枠を代わりに表示する */
export function CardView({ card, finish = 'nonfoil', lang, size, back, dim, lazy, className, style, onClick }: Props) {
  const src = imageUrl(card, { lang, size, back })
  const [status, setStatus] = useState<{ src: string; state: 'loading' | 'loaded' | 'failed' }>({ src, state: 'loading' })
  const state = status.src === src ? status.state : 'loading'

  // 触った位置に合わせてフォイルの光り方を動かす
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (finish === 'nonfoil') return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    e.currentTarget.style.setProperty('--mx', `${x * 100}%`)
    e.currentTarget.style.setProperty('--my', `${y * 100}%`)
    e.currentTarget.style.setProperty('--hue', `${(x - 0.5) * 120 + (y - 0.5) * 60}deg`)
  }

  return (
    <div
      className={`card finish-${finish} ${isSpecialFoil(finish) ? 'special-foil' : ''} rarity-${card.rarity} ${dim ? 'dim' : ''} ${className ?? ''}`}
      style={style}
      onClick={onClick}
      onPointerMove={onPointerMove}
      role={onClick ? 'button' : undefined}
      aria-label={displayName(card, lang)}
    >
      {/* 画像の読み込み中・失敗時はカード名の枠が見える */}
      {state !== 'loaded' && (
        <div className="card-fallback">
          <span className="card-fallback-rarity">{RARITY_LABEL[card.rarity]}</span>
          <span className="card-fallback-name">{displayName(card, lang)}</span>
          <span className="card-fallback-cn">
            {card.set.toUpperCase()} #{card.cn}
          </span>
        </div>
      )}
      {state !== 'failed' && (
        <img
          key={src}
          src={src}
          alt={displayName(card, lang)}
          className={state === 'loaded' ? 'loaded' : ''}
          loading={lazy ? 'lazy' : 'eager'}
          decoding="async"
          draggable={false}
          onLoad={() => setStatus({ src, state: 'loaded' })}
          onError={() => setStatus({ src, state: 'failed' })}
        />
      )}
      {finish !== 'nonfoil' && <div className="foil-layer" aria-hidden />}
      {isSpecialFoil(finish) && <div className="surge-glare" aria-hidden />}
    </div>
  )
}

/** MTG のカード裏面（画像は public/img に同梱） */
export function CardBack({
  glow,
  small,
  className,
  style,
  onClick,
}: {
  glow?: string
  /** 図鑑のグリッド用の軽い画像を使う */
  small?: boolean
  className?: string
  style?: CSSProperties
  onClick?: () => void
}) {
  return (
    <div
      className={`card card-back ${glow ? `glow-${glow}` : ''} ${className ?? ''}`}
      style={style}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
    >
      <img className="loaded" src={asset(small ? 'img/card-back-small.webp' : 'img/card-back.webp')} alt="" draggable={false} />
    </div>
  )
}
