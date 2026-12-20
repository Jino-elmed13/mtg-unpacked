import { findAchievement } from '../../core/achievements'
import { hitTier } from '../../core/generator'
import { sfx } from '../../core/sound'
import type { Pull } from '../../core/types'
import { showToast } from '../components/Toasts'
import { buzz, centerOf, coins, confetti, flash, PALETTE, shake, sparks } from '../fx'

export interface RevealInfo {
  /** 長押しの溜め（0〜1） */
  charge: number
  /** 絞りでめくった */
  squeezed: boolean
}

/** カードが表になった瞬間の演出 */
export function celebrate(
  p: Pull,
  o: RevealInfo & { surprise: boolean; isNew: boolean; value: number; el: Element | null; vibrate: boolean },
) {
  const tier = hitTier(p)
  const at = centerOf(o.el)
  const boost = 1 + o.charge // 溜めたぶんだけ派手にする

  sfx.flip()
  if (o.charge > 0.3) {
    flash('#ffffff', 0.25 + o.charge * 0.3, 300)
    sparks(at, PALETTE.white, Math.round(24 * boost), 600)
  }

  switch (tier) {
    case 'rare':
      sfx.rare()
      sparks(at, PALETTE.gold, Math.round(40 * boost))
      break
    case 'mythic':
      sfx.mythic()
      flash('#ff8a3d', 0.35)
      sparks(at, PALETTE.mythic, Math.round(80 * boost), 640)
      confetti(PALETTE.mythic, Math.round(60 * boost), at)
      shake(o.charge > 0.5 ? 2 : 1)
      buzz(60, o.vibrate)
      break
    case 'jackpot':
      sfx.jackpot()
      flash('#ffffff', 0.95, 700)
      sparks(at, PALETTE.rainbow, Math.round(150 * boost), 900)
      confetti(PALETTE.rainbow, 90, at)
      window.setTimeout(() => confetti(PALETTE.rainbow, 200, 'top'), 250)
      shake(3)
      buzz([80, 60, 160, 60, 240], o.vibrate)
      break
    default:
      if (o.charge > 0.5) shake(1)
  }

  if (o.surprise) {
    flash('#ffffff', 0.6, 380)
    shake(2)
  }
  if (o.value >= 20) window.setTimeout(() => coins(o.value >= 100 ? 70 : 25), 450)
  if (o.isNew) window.setTimeout(() => sfx.fresh(), 380)
}

/** 実績の解除をトーストと効果音で知らせる（少しずつずらして出す） */
export function announceAchievements(ids: string[], delay = 600) {
  ids.forEach((id, i) => {
    const a = findAchievement(id)
    if (!a) return
    window.setTimeout(
      () => {
        sfx.achievement()
        showToast({ icon: a.icon, title: `実績解除: ${a.title}`, body: a.desc })
      },
      delay + i * 900,
    )
  })
}
