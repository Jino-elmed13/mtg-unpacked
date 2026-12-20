import { useMemo, useState } from 'react'
import { achievementsFor, completion } from '../../core/achievements'
import { HOF_SIZE, useCollection } from '../../core/collection'
import { collectionValue, formatUsd, spentOn } from '../../core/prices'
import { useSettings } from '../../core/settings'
import type { Card, Finish, SetDefinition } from '../../core/types'
import { CardModal } from '../components/CardModal'
import { CardView } from '../components/CardView'
import { navigate } from '../nav'

const dateLabel = (ms: number) => {
  const d = new Date(ms)
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`
}

/** 収支・殿堂・実績 */
export function Records({ set }: { set: SetDefinition }) {
  const data = useCollection()
  const prefs = useSettings()
  const [zoom, setZoom] = useState<{ card: Card; finish: Finish } | null>(null)
  const byId = useMemo(() => new Map(set.cards.map((c) => [c.id, c])), [set])

  const packs = set.packs.reduce((s, p) => s + (data.packsOpened[p.id] ?? 0), 0)
  const boxes = set.packs.reduce((s, p) => s + (data.boxesOpened?.[p.id] ?? 0), 0)
  const spent = spentOn(set, data.packsOpened)
  const value = collectionValue(set.cards, data.owned)
  const diff = value - spent
  const best = Math.max(0, ...set.packs.map((p) => data.bestPack?.[p.id] ?? 0))
  const hof = (data.hof ?? [])
    .filter((h) => byId.has(h.cardId))
    .sort((a, b) => b.usd - a.usd || a.at - b.at)
    .slice(0, HOF_SIZE)
  const achievements = achievementsFor(set)
  const unlocked = achievements.filter((a) => data.achievements?.[a.id])

  return (
    <main className="screen records">
      <nav className="topbar">
        <button className="btn-link" onClick={() => navigate('/')}>
          ← ホーム
        </button>
        <span className="topbar-title">記録</span>
        <span />
      </nav>

      <section className={`profit records-profit ${packs ? (diff >= 0 ? 'is-win' : 'is-lose') : ''}`}>
        <div className="profit-label">通算収支</div>
        <div className="profit-value">{formatUsd(diff, { sign: true })}</div>
        <div className="profit-diff">
          コレクションの価値 {formatUsd(value)} − 使った金額 {formatUsd(spent)}
        </div>
      </section>

      <dl className="stats records-stats">
        <div>
          <dt>開封パック</dt>
          <dd>{packs}</dd>
        </div>
        <div>
          <dt>ボックス</dt>
          <dd>{boxes}</dd>
        </div>
        <div>
          <dt>最高のパック</dt>
          <dd>{best ? formatUsd(best) : '—'}</dd>
        </div>
        <div>
          <dt>コンプ率</dt>
          <dd>{(completion(set, data) * 100).toFixed(1)}%</dd>
        </div>
      </dl>
      <p className="muted small">
        価格は Scryfall の参考価格（USD、{set.pricesAsOf ?? '取得日不明'} 時点）です。パックの定価は{' '}
        {set.packs.map((p) => `${p.name} ${formatUsd(p.priceUsd)}`).join('、')} で計算しています。
      </p>

      <h2>殿堂入り</h2>
      {hof.length === 0 ? (
        <p className="empty">まだ記録がありません。パックを開けてみましょう。</p>
      ) : (
        <div className="grid summary-grid">
          {hof.map((h, i) => {
            const card = byId.get(h.cardId)!
            return (
              <figure key={`${h.cardId}-${h.at}-${i}`} className="grid-item">
                <CardView card={card} finish={h.finish} lang={prefs.lang} size="normal" lazy onClick={() => setZoom({ card, finish: h.finish })} />
                <span className={`rank rank-${i + 1}`}>{i + 1}</span>
                <figcaption>
                  <span className={h.usd >= 20 ? 'price-hi' : ''}>{formatUsd(h.usd)}</span>
                  <span className="muted"> {dateLabel(h.at)}</span>
                </figcaption>
              </figure>
            )
          })}
        </div>
      )}

      <h2>
        実績 <small className="muted">{unlocked.length} / {achievements.length}</small>
      </h2>
      <ul className="achievements">
        {achievements.map((a) => {
          const at = data.achievements?.[a.id]
          return (
            <li key={a.id} className={at ? 'is-unlocked' : ''}>
              <span className="ach-icon">{at ? a.icon : '🔒'}</span>
              <div>
                <div className="ach-title">{a.title}</div>
                <div className="ach-desc">{a.desc}</div>
                {at && <div className="ach-date">{dateLabel(at)}</div>}
              </div>
            </li>
          )
        })}
      </ul>

      {zoom && <CardModal card={zoom.card} finish={zoom.finish} lang={prefs.lang} onClose={() => setZoom(null)} />}
    </main>
  )
}
