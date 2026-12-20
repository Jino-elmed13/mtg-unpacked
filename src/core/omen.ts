import { isSpecialFoil } from './finish'
import type { Pull } from './types'

/**
 * めくる前のカード裏面の光（予兆）。
 * gold = レア、orange = 神話レア、rainbow = 特殊フォイル（サージ・ギャラクシーなど）・チョコボ。
 */
export type Omen = 'none' | 'gold' | 'orange' | 'rainbow'

export function omenOf(p: Pull): Omen {
  if (isSpecialFoil(p.finish) || p.card.treatment === 'chocobo') return 'rainbow'
  if (p.card.rarity === 'mythic') return 'orange'
  if (p.card.rarity === 'rare') return 'gold'
  return 'none'
}

/** 予兆があるはずなのに光らせない（サプライズ）確率。虹は必ず光らせる */
export const SURPRISE_RATE = 0.12

export interface CardPlan {
  /** 裏面に見せる光 */
  omen: Omen
  /** 本当は当たりだが、光らせずに隠している */
  surprise: boolean
}

export function planReveal(pulls: Pull[], rng: () => number): CardPlan[] {
  return pulls.map((p) => {
    const omen = omenOf(p)
    const surprise = (omen === 'gold' || omen === 'orange') && rng() < SURPRISE_RATE
    return { omen: surprise ? 'none' : omen, surprise }
  })
}
