import { useMemo, useRef, useState } from 'react'
import { collection, useCollection, type CollectionData } from '../../core/collection'
import { useSettings } from '../../core/settings'
import type { Card, Finish, Rarity, SetDefinition } from '../../core/types'
import { CardModal } from '../components/CardModal'
import { CardBack, CardView } from '../components/CardView'
import { navigate } from '../nav'

type OwnedFilter = 'all' | 'owned' | 'missing'

const RARITIES: { key: Rarity; label: string }[] = [
  { key: 'common', label: 'C' },
  { key: 'uncommon', label: 'U' },
  { key: 'rare', label: 'R' },
  { key: 'mythic', label: 'M' },
]
const COLORS = [
  { key: 'W', label: '白' },
  { key: 'U', label: '青' },
  { key: 'B', label: '黒' },
  { key: 'R', label: '赤' },
  { key: 'G', label: '緑' },
  { key: 'M', label: '多色' },
  { key: 'C', label: '無色' },
]
const FINISHES: Finish[] = ['nonfoil', 'foil', 'surge']
const FINISH_LABEL: Record<Finish, string> = { nonfoil: '通常', foil: 'フォイル', surge: 'サージ' }

function colorKey(c: Card): string {
  if (c.colors.length === 0) return 'C'
  if (c.colors.length > 1) return 'M'
  return c.colors
}

/** セット → コレクター番号の順に並べる */
const SET_ORDER = ['fin', 'fic', 'fca', 'tfin']
function sortCards(a: Card, b: Card) {
  const s = SET_ORDER.indexOf(a.set) - SET_ORDER.indexOf(b.set)
  if (s !== 0) return s
  return parseInt(a.cn) - parseInt(b.cn) || a.cn.localeCompare(b.cn)
}

function bestFinish(c: Card, data: CollectionData): Finish {
  if (collection.count(c.id, 'surge', data) > 0) return 'surge'
  if (collection.count(c.id, 'foil', data) > 0) return 'foil'
  return 'nonfoil'
}

export function Collection({ set }: { set: SetDefinition }) {
  const data = useCollection()
  const prefs = useSettings()
  const [treatment, setTreatment] = useState<string>('all')
  const [rarity, setRarity] = useState<Rarity | null>(null)
  const [color, setColor] = useState<string | null>(null)
  const [owned, setOwned] = useState<OwnedFilter>('all')
  const [zoom, setZoom] = useState<Card | null>(null)
  const [menu, setMenu] = useState(false)

  const all = useMemo(() => [...set.cards].sort(sortCards), [set])

  const byTreatment = useMemo(() => {
    const m = new Map<string, { total: number; owned: number }>()
    for (const c of all) {
      const e = m.get(c.treatment) ?? { total: 0, owned: 0 }
      e.total++
      if (collection.hasCard(c.id, data)) e.owned++
      m.set(c.treatment, e)
    }
    return m
  }, [all, data])

  const totalOwned = [...byTreatment.values()].reduce((s, e) => s + e.owned, 0)

  const shown = all.filter(
    (c) =>
      (treatment === 'all' || c.treatment === treatment) &&
      (!rarity || c.rarity === rarity) &&
      (!color || colorKey(c) === color) &&
      (owned === 'all' || (owned === 'owned') === collection.hasCard(c.id, data)),
  )

  const pct = (n: number, d: number) => (d === 0 ? 0 : Math.floor((n / d) * 1000) / 10)

  return (
    <main className="screen collection">
      <nav className="topbar">
        <button className="btn-link" onClick={() => navigate('/')}>
          ← ホーム
        </button>
        <span className="topbar-title">図鑑</span>
        <button className="btn-link" onClick={() => setMenu(true)}>
          管理
        </button>
      </nav>

      <section className="completion">
        <div className="completion-head">
          <span>{set.nameJa}</span>
          <strong>{pct(totalOwned, all.length)}%</strong>
        </div>
        <div className="bar">
          <div style={{ width: `${pct(totalOwned, all.length)}%` }} />
        </div>
        <div className="muted small">
          {totalOwned} / {all.length} 種 ・ 開封 {Object.values(data.packsOpened).reduce((a, b) => a + b, 0)} パック
        </div>
      </section>

      <section className="filters">
        <div className="chips scroll-x">
          <button className={`chip ${treatment === 'all' ? 'on' : ''}`} onClick={() => setTreatment('all')}>
            すべて
          </button>
          {set.treatments.map((t) => {
            const e = byTreatment.get(t.key)
            if (!e) return null
            return (
              <button
                key={t.key}
                className={`chip ${treatment === t.key ? 'on' : ''}`}
                onClick={() => setTreatment(t.key)}
              >
                {t.label}
                <small>
                  {e.owned}/{e.total}
                </small>
              </button>
            )
          })}
        </div>
        <div className="chips">
          {RARITIES.map((r) => (
            <button
              key={r.key}
              className={`chip chip-rarity rarity-${r.key} ${rarity === r.key ? 'on' : ''}`}
              onClick={() => setRarity(rarity === r.key ? null : r.key)}
            >
              {r.label}
            </button>
          ))}
          <span className="chip-sep" />
          {(['all', 'owned', 'missing'] as OwnedFilter[]).map((k) => (
            <button key={k} className={`chip ${owned === k ? 'on' : ''}`} onClick={() => setOwned(k)}>
              {{ all: '全部', owned: '所持', missing: '未所持' }[k]}
            </button>
          ))}
        </div>
        <div className="chips">
          {COLORS.map((c) => (
            <button
              key={c.key}
              className={`chip chip-color color-${c.key} ${color === c.key ? 'on' : ''}`}
              onClick={() => setColor(color === c.key ? null : c.key)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </section>

      <div className="grid collection-grid">
        {shown.map((c) => {
          const has = collection.hasCard(c.id, data)
          const total = FINISHES.reduce((s, f) => s + collection.count(c.id, f, data), 0)
          return (
            <figure key={c.id} className="grid-item">
              {has ? (
                <CardView card={c} finish={bestFinish(c, data)} lang={prefs.lang} lazy onClick={() => setZoom(c)} />
              ) : (
                <CardBack small onClick={() => setZoom(c)} />
              )}
              {total > 0 && <span className="count-badge">×{total}</span>}
              <figcaption>#{c.cn}</figcaption>
            </figure>
          )
        })}
        {shown.length === 0 && <p className="muted empty">該当するカードはありません</p>}
      </div>

      {zoom && (
        <CardModal card={zoom} finish={bestFinish(zoom, data)} lang={prefs.lang} onClose={() => setZoom(null)}>
          <p className="muted">
            {set.treatments.find((t) => t.key === zoom.treatment)?.label}
            {!collection.hasCard(zoom.id, data) && ' ・ 未取得'}
          </p>
          <ul className="owned-list">
            {zoom.finishes.map((f) => (
              <li key={f}>
                <span>{FINISH_LABEL[f]}</span>
                <strong>{collection.count(zoom.id, f, data)} 枚</strong>
              </li>
            ))}
          </ul>
          {prefs.lang === 'ja' && !zoom.nameJa && <p className="muted small">日本語名のデータがないため英語名で表示しています</p>}
        </CardModal>
      )}

      {menu && <ManageSheet onClose={() => setMenu(false)} />}
    </main>
  )
}

/** コレクションのエクスポート・インポート・リセット */
function ManageSheet({ onClose }: { onClose: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')

  const exportFile = () => {
    const blob = new Blob([collection.exportJson()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `mtg-unpacked-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const importFile = async (file: File) => {
    const ok = collection.importJson(await file.text())
    setMessage(ok ? '読み込みました' : '読み込めないファイルです')
  }

  return (
    <div className="modal" onClick={onClose} role="dialog" aria-modal>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h3>コレクションの管理</h3>
        <p className="muted small">データはこの端末のブラウザにだけ保存されています。機種変更のときはエクスポートしてください。</p>
        <button className="btn" onClick={exportFile}>
          エクスポート（JSON を保存）
        </button>
        <button className="btn" onClick={() => fileRef.current?.click()}>
          インポート（JSON を読み込む）
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])}
        />
        <button
          className="btn btn-danger"
          onClick={() => {
            if (window.confirm('コレクションと開封数をすべて消去します。よろしいですか？')) {
              collection.reset()
              setMessage('リセットしました')
            }
          }}
        >
          コレクションをリセット
        </button>
        {message && <p className="sheet-message">{message}</p>}
        <button className="btn btn-primary" onClick={onClose}>
          閉じる
        </button>
      </div>
    </div>
  )
}
