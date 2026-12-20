import type { Card, Finish, Outcome, Rarity, Slot } from '../core/types'
import { num } from './scryfall.ts'

/** セット・仕様・レアリティでカードを選ぶ条件 */
export const is =
  (set: string, treatment: string | string[], rarity?: Rarity | Rarity[], cn?: [number, number]) =>
  (c: Card) =>
    c.set === set &&
    (Array.isArray(treatment) ? treatment.includes(c.treatment) : c.treatment === treatment) &&
    (rarity === undefined || (Array.isArray(rarity) ? rarity.includes(c.rarity) : c.rarity === rarity)) &&
    (cn === undefined || (num(c.cn) >= cn[0] && num(c.cn) <= cn[1]))

export const o = (weight: number, pool: string, finish: Finish, label?: string): Outcome => ({ weight, pool, finish, label })

/** 同じ中身のスロットを n 個 */
export const repeat = (n: number, name: string, order: number, outcomes: Outcome[], group?: string): Slot[] =>
  Array.from({ length: n }, (_, i) => ({ name: n > 1 ? `${name} ${i + 1}` : name, order: order + i, outcomes, group }))

/** 仕様のラベル表から図鑑の並び順を作る */
export const treatmentList = (labels: Record<string, string>) =>
  Object.entries(labels).map(([key, label], sort) => ({ key, label, sort }))
