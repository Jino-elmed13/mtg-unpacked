import { hitScore } from '../../core/generator'
import { formatUsd, packValue, pullValue } from '../../core/prices'
import type { AddPackResult } from '../../core/collection'
import type { PackDefinition, Pull, SetDefinition } from '../../core/types'
import { navigate } from '../nav'
import { CompletionGain, ProfitBanner, PullGrid } from './Summary'

export interface PackRecord {
  pulls: Pull[]
  result: AddPackResult
}

/** ボックスの中で当たりの良い順に並べる（価格 → 当たりの強さ） */
export const rankPulls = (pulls: Pull[]) => [...pulls].sort((a, b) => pullValue(b) - pullValue(a) || hitScore(b) - hitScore(a))

export function BoxSummary({
  set,
  pack,
  records,
  lang,
  onZoom,
  onShare,
  onAgain,
}: {
  set: SetDefinition
  pack: PackDefinition
  records: PackRecord[]
  lang: 'ja' | 'en'
  onZoom: (p: Pull) => void
  onShare: () => void
  onAgain: () => void
}) {
  const all = records.flatMap((r) => r.pulls)
  const values = records.map((r) => packValue(r.pulls))
  const total = values.reduce((s, v) => s + v, 0)
  const cost = pack.priceUsd * records.length
  const max = Math.max(pack.priceUsd * 1.5, ...values)
  const bestIndex = values.indexOf(Math.max(...values))
  const top = rankPulls(all).slice(0, 10)
  const fresh = new Set(records.flatMap((r) => [...r.result.fresh]))
  const span = { before: records[0].result.before, after: records[records.length - 1].result.after }

  return (
    <section className="summary box-summary">
      <h2>ボックス開封結果</h2>
      <ProfitBanner value={total} cost={cost} label={`${records.length} パックの合計`} />

      <div className="box-chart" aria-label="パックごとの価値">
        <div className="box-chart-line" style={{ bottom: `${(pack.priceUsd / max) * 100}%` }}>
          <span>定価 {formatUsd(pack.priceUsd)}</span>
        </div>
        {values.map((v, i) => (
          <div key={i} className="box-chart-col">
            <div
              className={`box-chart-bar ${v >= pack.priceUsd ? 'is-win' : ''} ${i === bestIndex ? 'is-best' : ''}`}
              style={{ height: `${(v / max) * 100}%`, animationDelay: `${i * 70}ms` }}
              title={formatUsd(v)}
            />
            <span>{i + 1}</span>
          </div>
        ))}
      </div>
      <p className="muted small">
        いちばん良かったのは {bestIndex + 1} パック目（{formatUsd(values[bestIndex])}）。定価超えは{' '}
        {values.filter((v) => v >= pack.priceUsd).length} / {records.length} パック。
      </p>

      <CompletionGain set={set} result={span} />

      <div className="summary-actions">
        <button className="btn btn-primary" onClick={onAgain}>
          もう1ボックス開ける
        </button>
        <button className="btn" onClick={onShare}>
          結果を画像でシェア
        </button>
        <button className="btn" onClick={() => navigate(`/records/${set.code}`)}>
          記録を見る
        </button>
      </div>

      <h3>当たりランキング TOP10</h3>
      <PullGrid pulls={top} fresh={fresh} lang={lang} onZoom={onZoom} rank />
    </section>
  )
}
