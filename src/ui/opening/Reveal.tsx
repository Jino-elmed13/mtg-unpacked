import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { hitTier, type HitTier } from '../../core/generator'
import { displayName } from '../../core/images'
import type { CardPlan } from '../../core/omen'
import { formatUsd, pullValue } from '../../core/prices'
import { sfx } from '../../core/sound'
import type { Pull } from '../../core/types'
import { CardBack, CardView } from '../components/CardView'
import { countDuration, useCountUp } from '../components/CountUp'
import type { RevealInfo } from './celebrate'

const FINISH_LABEL = { nonfoil: '', foil: 'フォイル', surge: 'サージフォイル' } as const
const TIER_LABEL: Record<HitTier, string> = { normal: '', rare: 'RARE', mythic: 'MYTHIC', jackpot: 'JACKPOT!!' }

/** めくるアニメーションの長さ。大当たりはスローモーションにする */
const FLIP_MS: Record<HitTier, number> = { normal: 520, rare: 620, mythic: 900, jackpot: 1500 }

/** 長押しがこの時間を超えたら「溜め」に入る */
const CHARGE_DELAY = 260
/** 溜めが最大になるまでの時間 */
const CHARGE_FULL = 1300
/** 絞りがこの割合を超えて指を離したら、めくり切る */
const SQUEEZE_DONE = 0.55

type Mode = 'idle' | 'charging' | 'squeeze' | 'flipping' | 'shown'

interface Gesture {
  x: number
  y: number
  h: number
  moved: boolean
  timer: number
}

/** 長押しの溜め。指の動き（Gesture）とは別に持ち、どの経路でも必ず止められるようにする */
interface Charge {
  raf: number
  start: number
  level: number
  sound: ReturnType<typeof sfx.charge>
}

export function Reveal({
  pull,
  plan,
  under,
  isNew,
  lang,
  onRevealed,
  onNext,
}: {
  pull: Pull
  plan: CardPlan
  /** 下に重なっているカード */
  under: Pull[]
  isNew: boolean
  lang: 'ja' | 'en'
  /** カードが表を向いた瞬間 */
  onRevealed: (info: RevealInfo, el: Element | null) => void
  onNext: () => void
}) {
  const tier = hitTier(pull)
  const [mode, setMode] = useState<Mode>('idle')
  const [charge, setCharge] = useState(0)
  const [squeeze, setSqueeze] = useState(0)
  const [squeezeHeld, setSqueezeHeld] = useState(false)
  const [instant, setInstant] = useState(false)
  const [drag, setDrag] = useState({ x: 0, y: 0 })
  const [leaving, setLeaving] = useState<null | number>(null)
  const g = useRef<Gesture | null>(null)
  const chargeRef = useRef<Charge | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))

  // 長押ししたままアプリを切り替えた・画面を消したときも溜めを止める
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') cancelRef.current()
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onHide)
    }
  }, [])

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout)
      if (g.current) clearTimeout(g.current.timer)
      stopCharge()
    },
    [],
  )

  const flipped = mode === 'flipping' || mode === 'shown'
  const flipMs = FLIP_MS[tier]

  const flip = (chargeLevel: number) => {
    setMode('flipping')
    // 表が見え始める（半分回った）瞬間に演出を出す
    later(() => onRevealed({ charge: chargeLevel, squeezed: false }, cardRef.current), flipMs * 0.45)
    later(() => setMode('shown'), flipMs)
  }

  const finishSqueeze = () => {
    setSqueezeHeld(false)
    setSqueeze(1)
    later(() => {
      setInstant(true)
      setMode('shown')
      setSqueeze(0)
      onRevealed({ charge: 0, squeezed: true }, cardRef.current)
    }, 160)
  }

  const startCharge = () => {
    if (!g.current || chargeRef.current) return
    setMode('charging')
    const c: Charge = { raf: 0, start: performance.now(), level: 0, sound: sfx.charge() }
    chargeRef.current = c
    const step = (t: number) => {
      if (chargeRef.current !== c) return
      c.level = Math.min(1, (t - c.start) / CHARGE_FULL)
      setCharge(c.level)
      c.sound.level(c.level)
      c.raf = requestAnimationFrame(step)
    }
    c.raf = requestAnimationFrame(step)
  }

  /** 溜めを止めて、溜まった量（0〜1）を返す */
  function stopCharge(): number {
    const c = chargeRef.current
    if (!c) return 0
    chargeRef.current = null
    cancelAnimationFrame(c.raf)
    c.sound.stop()
    return c.level
  }

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (leaving !== null || mode === 'flipping') return
    e.currentTarget.setPointerCapture(e.pointerId)
    const r = e.currentTarget.getBoundingClientRect()
    g.current = { x: e.clientX, y: e.clientY, h: r.height, moved: false, timer: 0 }
    if (mode === 'idle') g.current.timer = window.setTimeout(startCharge, CHARGE_DELAY)
  }

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = g.current
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (mode === 'shown') {
      setDrag({ x: dx, y: dy })
      return
    }
    if (mode === 'idle' && dy < -12 && Math.abs(dy) > Math.abs(dx)) {
      // 上になぞると絞りに入る
      clearTimeout(s.timer)
      setMode('squeeze')
      setSqueezeHeld(true)
    }
    if (mode === 'squeeze' || (mode === 'idle' && dy < -12)) {
      setSqueeze(Math.max(0, Math.min(1, -dy / (s.h * 0.85))))
      return
    }
    if (mode === 'idle' && Math.hypot(dx, dy) > 14) {
      s.moved = true
      clearTimeout(s.timer)
    }
  }

  const up = (e: PointerEvent<HTMLDivElement>) => {
    const s = g.current
    g.current = null
    if (!s) return
    clearTimeout(s.timer)
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y

    // 溜めが始まった直後で画面がまだ切り替わっていなくても、溜めの有無で判断する
    if (mode === 'charging' || chargeRef.current) {
      flip(stopCharge())
    } else if (mode === 'squeeze') {
      if (squeeze >= SQUEEZE_DONE) finishSqueeze()
      else {
        setSqueezeHeld(false)
        setSqueeze(0)
        later(() => setMode((m) => (m === 'squeeze' ? 'idle' : m)), 220)
      }
    } else if (mode === 'idle') {
      if (!s.moved) flip(0)
    } else if (mode === 'shown') {
      const moved = Math.hypot(dx, dy)
      if (moved < 10 || Math.abs(dx) > 70 || Math.abs(dy) > 90) {
        // タップか十分なスワイプで次のカードへ
        const dir = moved < 10 ? -1 : Math.sign(dx || -1)
        sfx.swipe()
        setLeaving(dir)
        later(onNext, 260)
      } else {
        setDrag({ x: 0, y: 0 })
      }
    }
  }

  const cancel = () => {
    const s = g.current
    g.current = null
    if (s) clearTimeout(s.timer)
    if (mode === 'charging' || chargeRef.current) {
      stopCharge()
      setCharge(0)
      setMode('idle')
    } else if (mode === 'squeeze') {
      setSqueezeHeld(false)
      setSqueeze(0)
      setMode('idle')
    }
    setDrag({ x: 0, y: 0 })
  }

  const cancelRef = useRef(cancel)
  useEffect(() => {
    cancelRef.current = cancel
  })

  const transform =
    leaving !== null
      ? `translate(${leaving * 140}vw, -10vh) rotate(${leaving * 30}deg)`
      : `translate(${drag.x}px, ${drag.y}px) rotate(${drag.x / 18}deg)`

  const showPeek = mode === 'squeeze' || squeeze > 0
  const omen = flipped ? 'none' : plan.omen

  return (
    <section className={`reveal ${mode === 'flipping' && tier === 'jackpot' ? 'is-slowmo' : ''}`}>
      <div className="reveal-stage">
        {under.map((_, i) => (
          <CardBack
            key={i}
            className="stack-under"
            style={{ transform: `translateY(${(i + 1) * 6}px) scale(${1 - (i + 1) * 0.02})`, zIndex: 10 - i }}
          />
        ))}

        <div
          ref={cardRef}
          className={[
            'reveal-card',
            `tier-${tier}`,
            `omen-${omen}`,
            `mode-${mode}`,
            flipped ? 'is-flipped' : '',
            instant ? 'is-instant' : '',
            leaving !== null ? 'is-leaving' : '',
            drag.x || drag.y ? 'is-dragging' : '',
          ].join(' ')}
          style={{ transform, zIndex: 20, '--charge': charge, '--flip-ms': `${flipMs}ms` } as CSSProperties}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
        >
          <div className="charge-wrap">
            <div className="flip">
              <CardBack className="flip-back" />
              <div className="flip-front">
                <CardView card={pull.card} finish={pull.finish} lang={lang} />
              </div>
            </div>

            {/* 絞り: 表を下に置き、裏面を下からめくっていく */}
            {showPeek && (
              <div className={`peek ${squeezeHeld ? 'is-held' : ''}`}>
                <CardView card={pull.card} finish={pull.finish} lang={lang} />
                <div className="peek-cover" style={{ clipPath: `inset(0 0 ${squeeze * 100}% 0)` }}>
                  <CardBack />
                </div>
                <div className="peek-edge" style={{ top: `${(1 - squeeze) * 100}%`, opacity: squeeze > 0 && squeeze < 1 ? 1 : 0 }} />
              </div>
            )}
          </div>

          {mode === 'shown' && tier !== 'normal' && <div className={`burst burst-${tier}`} aria-hidden />}
          {mode === 'shown' && tier === 'jackpot' && <div className="rays" aria-hidden />}
          {mode === 'shown' && isNew && <div className="stamp-new">NEW!</div>}
          {mode === 'shown' && plan.surprise && <div className="stamp-surprise">SURPRISE!</div>}
        </div>
      </div>

      <div className={`reveal-caption ${mode === 'shown' ? 'show' : ''}`}>
        {mode === 'shown' ? (
          <Caption pull={pull} tier={tier} isNew={isNew} surprise={plan.surprise} lang={lang} />
        ) : mode === 'charging' ? (
          <div className="hint charge-hint">溜めて…離してめくる！</div>
        ) : mode === 'squeeze' ? (
          <div className="hint">そのまま上へ…</div>
        ) : (
          <div className="hint">タップでめくる・長押しで溜める・上になぞって絞る</div>
        )}
      </div>
    </section>
  )
}

function Caption({
  pull,
  tier,
  isNew,
  surprise,
  lang,
}: {
  pull: Pull
  tier: HitTier
  isNew: boolean
  surprise: boolean
  lang: 'ja' | 'en'
}) {
  const value = pullValue(pull)
  const shown = useCountUp(value, {
    duration: countDuration(value),
    delay: 120,
    onStep: (p) => sfx.tick(p),
  })
  const priceClass = value >= 100 ? 'is-huge' : value >= 20 ? 'is-pricey' : value >= 3 ? 'is-good' : ''
  return (
    <>
      <div className="reveal-badges">
        {surprise && <span className="badge badge-surprise">SURPRISE!</span>}
        {TIER_LABEL[tier] && <span className={`badge badge-${tier}`}>{TIER_LABEL[tier]}</span>}
        {isNew && <span className="badge badge-new">NEW</span>}
        {FINISH_LABEL[pull.finish] && <span className="badge">{FINISH_LABEL[pull.finish]}</span>}
      </div>
      <div className="reveal-name">{displayName(pull.card, lang)}</div>
      <div className="muted">{pull.label ?? pull.slotName}</div>
      <div className={`reveal-price ${priceClass}`}>{value > 0 ? formatUsd(shown) : '価格情報なし'}</div>
    </>
  )
}
