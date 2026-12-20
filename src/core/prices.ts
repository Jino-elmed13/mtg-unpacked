import type { Card, Finish, Pull, SetDefinition } from './types'

/** そのカード・仕上げの市場価格（USD）。価格がなければ 0 */
export function priceOf(card: Card, finish: Finish): number {
  const p = finish === 'nonfoil' ? card.usd?.n : card.usd?.f
  return p ?? 0
}

export const pullValue = (p: Pull) => priceOf(p.card, p.finish)

export const packValue = (pulls: Pull[]) => pulls.reduce((s, p) => s + pullValue(p), 0)

export function formatUsd(v: number, opts: { sign?: boolean } = {}): string {
  const sign = opts.sign ? (v > 0 ? '+' : v < 0 ? '-' : '±') : v < 0 ? '-' : ''
  return `${sign}$${Math.abs(v).toFixed(2)}`
}

/** 所持カードの参考価格の合計 */
export function collectionValue(cards: Card[], owned: Record<string, number>): number {
  let sum = 0
  for (const c of cards) {
    const n = owned[`${c.id}:nonfoil`] ?? 0
    const f = (owned[`${c.id}:foil`] ?? 0) + (owned[`${c.id}:surge`] ?? 0)
    if (n) sum += n * priceOf(c, 'nonfoil')
    if (f) sum += f * priceOf(c, 'foil')
  }
  return sum
}

/** そのセットのパックに使った金額（定価 × 開封数） */
export function spentOn(set: SetDefinition, packsOpened: Record<string, number>): number {
  return set.packs.reduce((s, p) => s + (packsOpened[p.id] ?? 0) * p.priceUsd, 0)
}
