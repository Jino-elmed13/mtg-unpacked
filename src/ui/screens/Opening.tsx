import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { evaluate } from '../../core/achievements'
import { collection } from '../../core/collection'
import { buildPools, openPack } from '../../core/generator'
import { imageUrl, preload } from '../../core/images'
import { planReveal, type CardPlan } from '../../core/omen'
import { formatUsd, packValue, pullValue } from '../../core/prices'
import { cryptoRng } from '../../core/rng'
import { useSettings } from '../../core/settings'
import { sfx } from '../../core/sound'
import type { PackDefinition, Pull, SetDefinition } from '../../core/types'
import { CardModal } from '../components/CardModal'
import { useCountUp } from '../components/CountUp'
import { PackArt } from '../components/PackArt'
import { ShareSheet } from '../components/ShareSheet'
import { coins, flash } from '../fx'
import { navigate } from '../nav'
import type { ShareInput } from '../share'
import { BoxSummary, rankPulls, type PackRecord } from '../opening/BoxSummary'
import { announceAchievements, celebrate, type RevealInfo } from '../opening/celebrate'
import { Reveal } from '../opening/Reveal'
import { Summary } from '../opening/Summary'

type Phase = 'sealed' | 'tearing' | 'reveal' | 'summary' | 'boxSummary'

interface Deal {
  pulls: Pull[]
  plan: CardPlan[]
}

export function Opening({ set, pack, box = false }: { set: SetDefinition; pack: PackDefinition; box?: boolean }) {
  const prefs = useSettings()
  const pools = useMemo(() => buildPools(set), [set])
  const newDeal = (): Deal => {
    const rng = cryptoRng()
    const pulls = openPack(pack, pools, rng)
    return { pulls, plan: planReveal(pulls, rng) }
  }
  const [deal, setDeal] = useState(newDeal)
  const [phase, setPhase] = useState<Phase>('sealed')
  const [index, setIndex] = useState(0)
  const [records, setRecords] = useState<PackRecord[]>([])
  const [hud, setHud] = useState({ from: 0, to: 0 })
  const [brokeEven, setBrokeEven] = useState(false)
  const [zoom, setZoom] = useState<Pull | null>(null)
  const [share, setShare] = useState<ShareInput | null>(null)
  const pendingAch = useRef<string[]>([])
  const revealed = useRef(0)

  const { pulls, plan } = deal
  const current = records[records.length - 1] as PackRecord | undefined
  /** ボックスの中で、いま何パック目を扱っているか（0 始まり） */
  const boxIndex = phase === 'sealed' || phase === 'tearing' ? records.length : records.length - 1

  // パックを破る前に全カードの画像を先読みしておく
  useEffect(() => {
    preload(pulls.map((p) => imageUrl(p.card, { lang: prefs.lang })))
  }, [pulls, prefs.lang])

  // 実績は結果画面で知らせる（めくる前に当たりがばれないように）
  useEffect(() => {
    if ((phase === 'summary' || phase === 'boxSummary') && pendingAch.current.length) {
      announceAchievements(pendingAch.current.splice(0))
    }
  }, [phase])

  /** 1パックをコレクションに入れ、実績を判定する */
  const commitPack = (p: Pull[], lastOfBox: boolean): PackRecord => {
    const result = collection.addPack(pack.id, p)
    if (lastOfBox) collection.recordBox(pack.id)
    pendingAch.current.push(...collection.unlock(evaluate({ set, data: collection.get(), pack, pulls: p })))
    return { pulls: p, result }
  }

  const tear = () => {
    if (phase !== 'sealed') return
    sfx.tear()
    const rec = commitPack(pulls, box && records.length + 1 === pack.boxSize)
    setRecords((r) => [...(box ? r : []), rec])
    setPhase('tearing')
    window.setTimeout(() => setPhase('reveal'), 900)
  }

  /** そのカードが今回はじめて手に入れたものか（同じパックに2枚あれば最初の1枚だけ） */
  const isNewAt = (i: number) =>
    !!current?.result.fresh.has(pulls[i].card.id) && pulls.findIndex((p) => p.card.id === pulls[i].card.id) === i

  const onRevealed = (info: RevealInfo, el: Element | null) => {
    const pull = pulls[index]
    const value = pullValue(pull)
    const before = revealed.current
    revealed.current = before + value
    setHud({ from: before, to: revealed.current })
    celebrate(pull, {
      ...info,
      surprise: plan[index].surprise,
      isNew: isNewAt(index),
      value,
      el,
      vibrate: prefs.vibrate,
    })
    if (before < pack.priceUsd && revealed.current >= pack.priceUsd) {
      // パックの定価を超えた瞬間
      window.setTimeout(() => {
        setBrokeEven(true)
        sfx.coin()
        coins(30)
      }, 700)
    }
  }

  const next = () => {
    if (index + 1 >= pulls.length) setPhase('summary')
    else setIndex((i) => i + 1)
  }

  const again = () => {
    if (box && records.length >= pack.boxSize) setRecords([])
    setDeal(newDeal())
    setPhase('sealed')
    setIndex(0)
    setHud({ from: 0, to: 0 })
    setBrokeEven(false)
    revealed.current = 0
    setZoom(null)
  }

  /** ボックスの残りのパックをまとめて開ける */
  const openRest = () => {
    const recs = [...records]
    // まだ破っていないパックがあれば、それも含める
    let firstPulls: Pull[] | null = phase === 'sealed' ? pulls : null
    while (recs.length < pack.boxSize) {
      const p = firstPulls ?? newDeal().pulls
      firstPulls = null
      recs.push(commitPack(p, recs.length + 1 === pack.boxSize))
    }
    sfx.tear()
    flash('#ffffff', 0.5, 400)
    setRecords(recs)
    setPhase('boxSummary')
  }


  const title = `${set.nameJa} ${pack.name}`
  const shareSummary = () =>
    setShare({
      title,
      subtitle: box ? `ボックス ${boxIndex + 1} パック目` : '1パック開封',
      value: packValue(pulls),
      cost: pack.priceUsd,
      pulls: rankPulls(pulls),
      lang: prefs.lang,
    })
  const shareBox = () => {
    const all = records.flatMap((r) => r.pulls)
    setShare({
      title,
      subtitle: `1ボックス（${records.length} パック）開封`,
      value: packValue(all),
      cost: pack.priceUsd * records.length,
      pulls: rankPulls(all),
      lang: prefs.lang,
    })
  }

  return (
    <main className={`screen opening phase-${phase}`}>
      <nav className="topbar">
        <button className="btn-link" onClick={() => navigate('/')}>
          ← ホーム
        </button>
        <span className="topbar-title">{box ? `ボックス開封 ${Math.min(boxIndex + 1, pack.boxSize)} / ${pack.boxSize}` : set.nameJa}</span>
        {phase === 'reveal' ? (
          <button className="btn-link" onClick={() => setPhase('summary')}>
            スキップ
          </button>
        ) : (
          <span />
        )}
      </nav>

      {(phase === 'sealed' || phase === 'tearing') && (
        <SealedPack
          set={set}
          pack={pack}
          tearing={phase === 'tearing'}
          onTear={tear}
          onOpenRest={box ? openRest : undefined}
          restCount={pack.boxSize - records.length}
        />
      )}

      {phase === 'reveal' && (
        <>
          <PackHud index={index} total={pulls.length} hud={hud} price={pack.priceUsd} brokeEven={brokeEven} />
          <Reveal
            key={index}
            pull={pulls[index]}
            plan={plan[index]}
            under={pulls.slice(index + 1, index + 4)}
            isNew={isNewAt(index)}
            lang={prefs.lang}
            onRevealed={onRevealed}
            onNext={next}
          />
        </>
      )}

      {phase === 'summary' && current && (
        <Summary
          set={set}
          pack={pack}
          pulls={pulls}
          result={current.result}
          lang={prefs.lang}
          box={box ? { index: boxIndex, size: pack.boxSize } : undefined}
          onZoom={setZoom}
          onShare={shareSummary}
          onAgain={again}
          onSkipBox={openRest}
          onBoxSummary={() => setPhase('boxSummary')}
        />
      )}

      {phase === 'boxSummary' && records.length > 0 && (
        <BoxSummary set={set} pack={pack} records={records} lang={prefs.lang} onZoom={setZoom} onShare={shareBox} onAgain={again} />
      )}

      {zoom && (
        <CardModal card={zoom.card} finish={zoom.finish} lang={prefs.lang} onClose={() => setZoom(null)}>
          <p className="pull-label">{zoom.label ?? zoom.slotName}</p>
        </CardModal>
      )}
      {share && <ShareSheet input={share} onClose={() => setShare(null)} />}
    </main>
  )
}

/** めくった分の合計額と、定価までのゲージ */
function PackHud({
  index,
  total,
  hud,
  price,
  brokeEven,
}: {
  index: number
  total: number
  hud: { from: number; to: number }
  price: number
  brokeEven: boolean
}) {
  const shown = useCountUp(hud.to, { from: hud.from, duration: 700 })
  return (
    <div className={`pack-hud ${brokeEven ? 'is-broke' : ''}`}>
      <span className="hud-count">
        {index + 1} / {total}
      </span>
      <div className="hud-value">
        <span className="hud-amount">{formatUsd(shown)}</span>
        <small> / {formatUsd(price)}</small>
        {brokeEven && <span className="hud-broke">元取り！</span>}
      </div>
      <div className="hud-bar">
        <div style={{ width: `${Math.min(1, shown / price) * 100}%` }} />
      </div>
    </div>
  )
}

/** パック上部を横になぞると破れる。ボタンでも開けられる */
function SealedPack({
  set,
  pack,
  tearing,
  onTear,
  onOpenRest,
  restCount,
}: {
  set: SetDefinition
  pack: PackDefinition
  tearing: boolean
  onTear: () => void
  /** ボックス開封のときだけ: 残りをまとめて開ける */
  onOpenRest?: () => void
  restCount: number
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
      {!tearing && onOpenRest && restCount > 1 && (
        <button className="btn" onClick={onOpenRest}>
          残り {restCount} パックをまとめて開ける
        </button>
      )}
    </section>
  )
}
