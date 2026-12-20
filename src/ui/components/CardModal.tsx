import { useState, type ReactNode } from 'react'
import { displayName, scryfallUrl } from '../../core/images'
import type { Card, Finish } from '../../core/types'
import { CardView } from './CardView'

/** カードの拡大表示。両面カードはボタンで裏面に切り替える */
export function CardModal({
  card,
  finish,
  lang,
  onClose,
  children,
}: {
  card: Card
  finish: Finish
  lang: 'ja' | 'en'
  onClose: () => void
  children?: ReactNode
}) {
  const [back, setBack] = useState(false)
  return (
    <div className="modal" onClick={onClose} role="dialog" aria-modal>
      <div className="modal-body" onClick={(e) => e.stopPropagation()}>
        <CardView card={card} finish={finish} lang={lang} size="large" back={back} className="modal-card" />
        <div className="modal-info">
          <h3>{displayName(card, lang)}</h3>
          <p className="muted">
            {card.set.toUpperCase()} #{card.cn} ・ {card.typeLine}
          </p>
          {children}
          <div className="modal-actions">
            {card.dfc && (
              <button className="btn" onClick={() => setBack((b) => !b)}>
                {back ? '表面を見る' : '裏面を見る'}
              </button>
            )}
            <a className="btn" href={scryfallUrl(card)} target="_blank" rel="noreferrer">
              Scryfall で見る
            </a>
            <button className="btn btn-primary" onClick={onClose}>
              閉じる
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
