import { useEffect, useState } from 'react'
import { completion } from '../../core/achievements'
import type { AddPackResult } from '../../core/collection'
import { hitScore, hitTier } from '../../core/generator'
import { formatUsd, packValue, pullValue } from '../../core/prices'
import { sfx } from '../../core/sound'
import type { PackDefinition, Pull, SetDefinition } from '../../core/types'
import { CardView } from '../components/CardView'
import { useCountUp } from '../components/CountUp'
import { coins, confetti, PALETTE } from '../fx'

/** 金額のカウントアップのあとに、定価との差（WIN / LOSE）を出す */
export function ProfitBanner({ value, cost, label }: { value: number; cost: number; label: string }) {
  const [done, setDone] = useState(false)
  const diff = value - cost
  const win = diff >= 0
  const shown = useCountUp(value, {
    duration: 1400,
    delay: 250,
    onStep: (p) => sfx.tick(p),
    onDone: () => {
      setDone(true)
      if (win) {
        sfx.coin()
        coins(diff > cost ? 80 : 35)
        if (diff > cost * 2) confetti(PALETTE.gold, 120, 'top')
      } else sfx.lose()
    },
  })
  return (
    <div className={`profit ${done ? (win ? 'is-win' : 'is-lose') : ''}`}>
      <div className="profit-label">{label}</div>
      <div className="profit-value">{formatUsd(shown)}</div>
      <div className="profit-diff">
        定価 {formatUsd(cost)} → {done ? <strong>{formatUsd(diff, { sign: true })}</strong> : '…'}
        {done && <span className="profit-verdict">{win ? 'WIN!' : 'LOSE…'}</span>}
      </div>
    </div>
  )
}

/** 図鑑のコンプ率を、開封前から開封後まで伸ばして見せる */
export function CompletionGain({ set, result }: { set: SetDefinition; result: Pick<AddPackResult, 'before' | 'after'> }) {
  const before = completion(set, result.before)
  const after = completion(set, result.after)
  const [width, setWidth] = useState(before)
  useEffect(() => {
    const t = window.setTimeout(() => setWidth(after), 500)
    return () => clearTimeout(t)
  }, [after])
  const gained = Math.round((after - before) * set.cards.length)
  return (
    <div className="completion gain">
      <div className="completion-head">
        <span>図鑑コンプ率</span>
        <strong>
          {(after * 100).toFixed(1)}%
          {gained > 0 && <span className="gain-delta"> +{((after - before) * 100).toFixed(1)}%</span>}
        </strong>
      </div>
      <div className="bar">
        <div style={{ width: `${before * 100}%` }} className="bar-before" />
        <div style={{ width: `${width * 100}%` }} className="bar-after" />
      </div>
      <p className="muted small">{gained > 0 ? `新しいカード ${gained} 種を図鑑に登録しました` : '今回は新しいカードはありませんでした'}</p>
    </div>
  )
}

export function PullGrid({
  pulls,
  fresh,
  lang,
  onZoom,
  rank,
}: {
  pulls: Pull[]
  fresh: Set<string>
  lang: 'ja' | 'en'
  onZoom: (p: Pull) => void
  /** 順位を表示する */
  rank?: boolean
}) {
  return (
    <div className="grid summary-grid">
      {pulls.map((p, i) => (
        <figure key={i} className={`grid-item tier-${hitTier(p)}`} style={{ animationDelay: `${Math.min(i, 16) * 40}ms` }}>
          <CardView card={p.card} finish={p.finish} lang={lang} size="normal" onClick={() => onZoom(p)} />
          {rank && <span className={`rank rank-${i + 1}`}>{i + 1}</span>}
          {fresh.has(p.card.id) && <span className="badge badge-new grid-badge">NEW</span>}
          <figcaption>
            <span className={pullValue(p) >= 20 ? 'price-hi' : ''}>{pullValue(p) > 0 ? formatUsd(pullValue(p)) : '—'}</span>
            <span className="muted"> {p.label ?? p.slotName}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

export function Summary({
  set,
  pack,
  pulls,
  result,
  lang,
  box,
  onZoom,
  onShare,
  onAgain,
  onSkipBox,
  onBoxSummary,
}: {
  set: SetDefinition
  pack: PackDefinition
  pulls: Pull[]
  result: AddPackResult
  lang: 'ja' | 'en'
  /** ボックス開封中なら何パック目か */
  box?: { index: number; size: number }
  onZoom: (p: Pull) => void
  onShare: () => void
  onAgain: () => void
  onSkipBox: () => void
  onBoxSummary: () => void
}) {
  const sorted = [...pulls].sort((a, b) => hitScore(b) - hitScore(a) || pullValue(b) - pullValue(a))
  const value = packValue(pulls)
  const lastOfBox = box && box.index + 1 >= box.size

  return (
    <section className="summary">
      <h2>{box ? `${box.index + 1} / ${box.size} パック目の結果` : '開封結果'}</h2>
      <ProfitBanner value={value} cost={pack.priceUsd} label="このパックの価値" />
      <CompletionGain set={set} result={result} />

      <div className="summary-actions">
        {!box && (
          <button className="btn btn-primary" onClick={onAgain}>
            もう1パック開ける
          </button>
        )}
        {box && !lastOfBox && (
          <>
            <button className="btn btn-primary" onClick={onAgain}>
              次のパック（{box.index + 2} / {box.size}）
            </button>
            <button className="btn" onClick={onSkipBox}>
              残り {box.size - box.index - 1} パックをまとめて開ける
            </button>
          </>
        )}
        {lastOfBox && (
          <button className="btn btn-primary" onClick={onBoxSummary}>
            ボックスの結果を見る
          </button>
        )}
        <button className="btn" onClick={onShare}>
          結果を画像でシェア
        </button>
      </div>

      <PullGrid pulls={sorted} fresh={result.fresh} lang={lang} onZoom={onZoom} />
    </section>
  )
}
