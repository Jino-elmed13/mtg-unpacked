import { isSpecialFoil, isUltraFoil } from './finish'
import { pickOne, pickWeighted, type Rng } from './rng'
import type { Card, Outcome, PackDefinition, Pull, SetDefinition } from './types'

const isFoil = (o: Outcome) => o.finish !== 'nonfoil'

/** プール名 → カード一覧を前計算する（毎パック filter しないため） */
export function buildPools(set: SetDefinition): Map<string, Card[]> {
  const pools = new Map<string, Card[]>()
  for (const [name, pred] of Object.entries(set.pools)) {
    pools.set(name, set.cards.filter(pred))
  }
  return pools
}

/** スロット表に存在しないプール名や空のプールがないか調べる（テスト・開発用） */
export function validatePack(pack: PackDefinition, pools: Map<string, Card[]>): string[] {
  const errors: string[] = []
  for (const slot of pack.slots) {
    for (const o of slot.outcomes) {
      const pool = pools.get(o.pool)
      if (!pool) errors.push(`${slot.name}: プール "${o.pool}" が未定義`)
      else if (pool.length === 0) errors.push(`${slot.name}: プール "${o.pool}" が空`)
      else if (pool.some((c) => !c.finishes.includes(o.finish))) {
        errors.push(`${slot.name}: プール "${o.pool}" に ${o.finish} が存在しないカードがある`)
      }
    }
  }
  return errors
}

/**
 * パックを1つ生成する。
 * - スロットごとに outcome を重みで選び、そのプールから均等に1枚選ぶ
 * - group の maxFoil を超えそうなら、そのスロットは非フォイルの outcome だけで引き直す
 * - 同じパックに同じカード・同じ仕上げが重複しないよう、数回まで引き直す
 */
export function openPack(pack: PackDefinition, pools: Map<string, Card[]>, rng: Rng): Pull[] {
  const pulls: Pull[] = []
  const foilCount: Record<string, number> = {}
  const seen = new Set<string>()

  for (const slot of pack.slots) {
    let outcomes = slot.outcomes
    const rule = slot.group ? pack.groups?.[slot.group] : undefined
    if (slot.group && rule && (foilCount[slot.group] ?? 0) >= rule.maxFoil) {
      outcomes = outcomes.filter((o) => !isFoil(o))
    }

    let outcome = pickWeighted(outcomes, rng)
    let card = pickOne(pools.get(outcome.pool)!, rng)
    for (let i = 0; i < 10 && seen.has(`${card.id}:${outcome.finish}`); i++) {
      outcome = pickWeighted(outcomes, rng)
      card = pickOne(pools.get(outcome.pool)!, rng)
    }
    seen.add(`${card.id}:${outcome.finish}`)
    if (slot.group && isFoil(outcome)) foilCount[slot.group] = (foilCount[slot.group] ?? 0) + 1

    pulls.push({ card, finish: outcome.finish, slotName: slot.name, label: outcome.label, order: slot.order })
  }

  return pulls.sort((a, b) => a.order - b.order)
}

const RARITY_SCORE = { common: 0, uncommon: 1, rare: 3, mythic: 5 } as const

/** 「当たり度」。開封演出の強さと結果一覧の並び順に使う */
export function hitScore(p: Pull): number {
  let s = RARITY_SCORE[p.card.rarity]
  if (p.card.treatment !== 'default' && p.card.treatment !== 'token' && p.card.treatment !== 'fullartLand') s += 1
  if (p.finish === 'foil') s += 1
  if (isSpecialFoil(p.finish)) s += 3
  if (isUltraFoil(p.finish)) s += 5
  if (p.card.treatment === 'chocobo') s += 5
  return s
}

export type HitTier = 'normal' | 'rare' | 'mythic' | 'jackpot'

export function hitTier(p: Pull): HitTier {
  if (p.card.treatment === 'chocobo' || isUltraFoil(p.finish) || (isSpecialFoil(p.finish) && p.card.rarity === 'mythic'))
    return 'jackpot'
  if (p.card.rarity === 'mythic' || isSpecialFoil(p.finish)) return 'mythic'
  if (p.card.rarity === 'rare') return 'rare'
  return 'normal'
}
