import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { collection } from '../../core/collection'
import { buildPools, hitScore, hitTier, openPack, type HitTier } from '../../core/generator'
import { displayName, imageUrl, preload } from '../../core/images'
import { cryptoRng } from '../../core/rng'
import { useSettings } from '../../core/settings'
import type { PackDefinition, Pull, SetDefinition } from '../../core/types'
import { CardBack, CardView } from '../components/CardView'
import { CardModal } from '../components/CardModal'
import { PackArt } from '../components/PackArt'
import { navigate } from '../nav'

type Phase = 'sealed' | 'tearing' | 'reveal' | 'summary'

const FINISH_LABEL = { nonfoil: '', foil: 'フォイル', surge: 'サージフォイル' } as const
const TIER_LABEL: Record<HitTier, string> = { normal: '', rare: 'RARE', mythic: 'MYTHIC', jackpot: 'JACKPOT!!' }

export function Opening({ set, pack }: { set: SetDefinition; pack: PackDefinition }) {
  const prefs = useSettings()
  const pools = useMemo(() => buildPools(set), [set])
  const [pulls, setPulls] = useState(() => openPack(pack, pools, cryptoRng()))
  const [phase, setPhase] = useState<Phase>('sealed')
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [fresh, setFresh] = useState<Set<string>>(new Set())
  const [zoom, setZoom] = useState<Pull | null>(null)

  // パックを破る前に全カードの画像を先読みしておく
  useEffect(() => {
    preload(pulls.map((p) => imageUrl(p.card, { lang: prefs.lang })))
  }, [pulls, prefs.lang])

  const tear = () => {
    if (phase !== 'sealed') return
    setFresh(collection.addPack(pack.id, pulls))
    setPhase('tearing')
    window.setTimeout(() => setPhase('reveal'), 900)
  }

  const flip = () => {
    if (flipped) return
    setFlipped(true)
    const tier = hitTier(pulls[index])
    if (prefs.vibrate && (tier === 'mythic' || tier === 'jackpot')) navigator.vibrate?.(tier === 'jackpot' ? [80, 60, 160] : 60)
  }

  const next = () => {
    if (index + 1 >= pulls.length) {
      setPhase('summary')
      return
    }
    setIndex((i) => i + 1)
    setFlipped(false)
  }

  const again = () => {
    setPulls(openPack(pack, pools, cryptoRng()))
    setPhase('sealed')
    setIndex(0)
    setFlipped(false)
    setZoom(null)
  }

  return (
    <main className={`screen opening phase-${phase}`}>
      <nav className="topbar">
        <button className="btn-link" onClick={() => navigate('/')}>
          ← ホーム
        </button>
        <span className="topbar-title">{set.nameJa}</span>
        {phase === 'reveal' ? (
          <button className="btn-link" onClick={() => setPhase('summary')}>
            スキップ
          </button>
        ) : (
          <span />
        )}
      </nav>

      {(phase === 'sealed' || phase === 'tearing') && (
        <SealedPack set={set} pack={pack} tearing={phase === 'tearing'} onTear={tear} />
      )}

      {phase === 'reveal' && (
        <RevealStack
          pulls={pulls}
          index={index}
          flipped={flipped}
          fresh={fresh}
          lang={prefs.lang}
          onFlip={flip}
          onNext={next}
        />
      )}

      {phase === 'summary' && (
        <Summary pulls={pulls} fresh={fresh} lang={prefs.lang} onZoom={setZoom} onAgain={again} setCode={set.code} />
      )}

      {zoom && (
        <CardModal card={zoom.card} finish={zoom.finish} lang={prefs.lang} onClose={() => setZoom(null)}>
          <p className="pull-label">{zoom.label ?? zoom.slotName}</p>
        </CardModal>
      )}
    </main>
  )
}

/** パック上部を横になぞると破れる。ボタンでも開けられる */
function SealedPack({
  set,
  pack,
  tearing,
  onTear,
}: {
  set: SetDefinition
  pack: PackDefinition
  tearing: boolean
  onTear: () => void
}) {
  const [progress, setProgress] = useState(0)
  const start = useRef<{ x: number; min: number; max: number } | null>(null)

  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    start.current = { x: e.clientX, min: e.clientX, max: e.clientX }
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = start.current
    if (!s) return
    s.min = Math.min(s.min, e.clientX)
    s.max = Math.max(s.max, e.clientX)
    const width = e.currentTarget.getBoundingClientRect().width
    const p = Math.min(1, (s.max - s.min) / (width * 0.6))
    setProgress(p)
    if (p >= 1) {
      start.current = null
      onTear()
    }
  }
  const up = () => {
    start.current = null
    if (!tearing) setProgress(0)
  }

  return (
    <section className="sealed">
      <div
        className={`sealed-pack ${tearing ? 'is-tearing' : ''}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        style={{ ['--tear' as string]: tearing ? 1 : progress }}
      >
        <PackArt set={set} pack={pack} />
        <div className="tear-line" />
      </div>
      <p className="hint">{tearing ? '開封中…' : 'パックを横になぞって開封'}</p>
      {!tearing && (
        <button className="btn btn-primary" onClick={onTear}>
          タップで開封
        </button>
      )}
    </section>
  )
}

function RevealStack({
  pulls,
  index,
  flipped,
  fresh,
  lang,
  onFlip,
  onNext,
}: {
  pulls: Pull[]
  index: number
  flipped: boolean
  fresh: Set<string>
  lang: 'ja' | 'en'
  onFlip: () => void
  onNext: () => void
}) {
  const [drag, setDrag] = useState({ x: 0, y: 0 })
  const [leaving, setLeaving] = useState<null | number>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const current = pulls[index]
  const tier = hitTier(current)

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (leaving !== null) return
    e.currentTarget.setPointerCapture(e.pointerId)
    start.current = { x: e.clientX, y: e.clientY }
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!start.current || !flipped) return
    setDrag({ x: e.clientX - start.current.x, y: e.clientY - start.current.y })
  }
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const s = start.current
    start.current = null
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    const moved = Math.hypot(dx, dy)
    if (!flipped) {
      onFlip()
      return
    }
    if (moved < 10 || Math.abs(dx) > 70 || Math.abs(dy) > 90) {
      // タップか十分なスワイプで次のカードへ
      const dir = moved < 10 ? -1 : Math.sign(dx || -1)
      setLeaving(dir)
      window.setTimeout(() => {
        setLeaving(null)
        setDrag({ x: 0, y: 0 })
        onNext()
      }, 260)
    } else {
      setDrag({ x: 0, y: 0 })
    }
  }

  const transform =
    leaving !== null
      ? `translate(${leaving * 140}vw, -10vh) rotate(${leaving * 30}deg)`
      : `translate(${drag.x}px, ${drag.y}px) rotate(${drag.x / 18}deg)`

  return (
    <section className="reveal">
      <div className="reveal-counter">
        {index + 1} / {pulls.length}
      </div>

      <div className="reveal-stage">
        {/* 下に重なっているカード（裏向き） */}
        {pulls.slice(index + 1, index + 4).map((p, i) => (
          <CardBack
            key={`${p.card.id}-${index + 1 + i}`}
            className="stack-under"
            style={{ transform: `translateY(${(i + 1) * 6}px) scale(${1 - (i + 1) * 0.02})`, zIndex: 10 - i }}
          />
        ))}

        <div
          key={index}
          className={`reveal-card tier-${tier} ${flipped ? 'is-flipped' : ''} ${leaving !== null ? 'is-leaving' : ''} ${drag.x || drag.y ? 'is-dragging' : ''}`}
          style={{ transform, zIndex: 20 }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => {
            start.current = null
            setDrag({ x: 0, y: 0 })
          }}
        >
          <div className="flip">
            <CardBack className="flip-back" glow={tier === 'normal' ? undefined : tier} />
            <div className="flip-front">
              <CardView card={current.card} finish={current.finish} lang={lang} />
              {flipped && tier !== 'normal' && <div className={`burst burst-${tier}`} aria-hidden />}
            </div>
          </div>
        </div>
      </div>

      <div className={`reveal-caption ${flipped ? 'show' : ''}`}>
        {flipped ? (
          <>
            <div className="reveal-badges">
              {TIER_LABEL[tier] && <span className={`badge badge-${tier}`}>{TIER_LABEL[tier]}</span>}
              {fresh.has(current.card.id) && <span className="badge badge-new">NEW</span>}
              {FINISH_LABEL[current.finish] && <span className="badge">{FINISH_LABEL[current.finish]}</span>}
            </div>
            <div className="reveal-name">{displayName(current.card, lang)}</div>
            <div className="muted">{current.label ?? current.slotName}</div>
          </>
        ) : (
          <div className="hint">タップでめくる</div>
        )}
      </div>
    </section>
  )
}

function Summary({
  pulls,
  fresh,
  lang,
  onZoom,
  onAgain,
  setCode,
}: {
  pulls: Pull[]
  fresh: Set<string>
  lang: 'ja' | 'en'
  onZoom: (p: Pull) => void
  onAgain: () => void
  setCode: string
}) {
  const sorted = [...pulls].sort((a, b) => hitScore(b) - hitScore(a))
  const newCount = new Set(pulls.filter((p) => fresh.has(p.card.id)).map((p) => p.card.id)).size

  return (
    <section className="summary">
      <h2>開封結果</h2>
      <p className="muted">
        新しく手に入れたカード: <strong>{newCount}</strong> 種
      </p>
      <div className="grid summary-grid">
        {sorted.map((p, i) => (
          <figure key={i} className={`grid-item tier-${hitTier(p)}`}>
            <CardView card={p.card} finish={p.finish} lang={lang} size="normal" onClick={() => onZoom(p)} />
            {fresh.has(p.card.id) && <span className="badge badge-new grid-badge">NEW</span>}
            <figcaption>{p.label ?? p.slotName}</figcaption>
          </figure>
        ))}
      </div>
      <div className="summary-actions">
        <button className="btn btn-primary" onClick={onAgain}>
          もう1パック開ける
        </button>
        <button className="btn" onClick={() => navigate(`/collection/${setCode}`)}>
          図鑑を見る
        </button>
      </div>
    </section>
  )
}
