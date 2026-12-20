import { collection, type CollectionData } from './collection'
import { FINISHES, isSpecialFoil } from './finish'
import { packValue } from './prices'
import type { Card, Finish, PackDefinition, Pull, SetDefinition } from './types'

export interface AchievementContext {
  set: SetDefinition
  data: CollectionData
  /** 直前に開けたパック（パックごとの実績を判定するとき） */
  pack?: PackDefinition
  pulls?: Pull[]
}

export interface AchievementDef {
  /** セット内で一意なキー。保存するときは `${set}:${key}` になる */
  key: string
  icon: string
  title: string
  desc: string
  /** このセットで達成できるか（該当カードがないセットでは表示しない） */
  available?: (set: SetDefinition) => boolean
  test: (ctx: AchievementContext) => boolean
}

const packsOf = (ctx: AchievementContext) => ctx.set.packs.reduce((s, p) => s + (ctx.data.packsOpened[p.id] ?? 0), 0)

const SPECIAL = FINISHES.filter(isSpecialFoil)
const FOILS = FINISHES.filter((f) => f !== 'nonfoil')
const hasSpecial = (set: SetDefinition) => set.cards.some((c) => c.finishes.some(isSpecialFoil))

const ownsAny = (ctx: AchievementContext, pred: (c: Card) => boolean, finishes: Finish[] = FINISHES) =>
  ctx.set.cards.some((c) => pred(c) && finishes.some((f) => collection.count(c.id, f, ctx.data) > 0))

const countOf = (ctx: AchievementContext, pred: (c: Card) => boolean, finish: Finish) =>
  ctx.set.cards.reduce((s, c) => s + (pred(c) ? collection.count(c.id, finish, ctx.data) : 0), 0)

export const completion = (set: SetDefinition, data: CollectionData) =>
  set.cards.filter((c) => collection.hasCard(c.id, data)).length / set.cards.length

const hasTreatment = (key: string) => (set: SetDefinition) => set.cards.some((c) => c.treatment === key)

const completionDef = (pct: number, icon: string, title: string): AchievementDef => ({
  key: `complete-${pct}`,
  icon,
  title,
  desc: `図鑑の ${pct}% を集める`,
  test: (ctx) => completion(ctx.set, ctx.data) >= pct / 100,
})

export const ACHIEVEMENTS: AchievementDef[] = [
  { key: 'first-pack', icon: '📦', title: 'はじめの一歩', desc: 'パックを1つ開ける', test: (c) => packsOf(c) >= 1 },
  { key: 'packs-10', icon: '🔟', title: '常連さん', desc: 'パックを10個開ける', test: (c) => packsOf(c) >= 10 },
  { key: 'packs-50', icon: '🛒', title: '箱買いの民', desc: 'パックを50個開ける', test: (c) => packsOf(c) >= 50 },
  { key: 'packs-100', icon: '💯', title: '開封マスター', desc: 'パックを100個開ける', test: (c) => packsOf(c) >= 100 },
  { key: 'first-box', icon: '🎁', title: 'ボックス開封', desc: '1ボックスを最後まで開ける', test: (c) => c.set.packs.some((p) => (c.data.boxesOpened?.[p.id] ?? 0) >= 1) },
  { key: 'first-mythic', icon: '🔶', title: '神話との遭遇', desc: '神話レアを引く', test: (c) => ownsAny(c, (x) => x.rarity === 'mythic') },
  {
    // 保存済みの実績と互換を保つため、キーは first-surge のまま
    key: 'first-surge',
    icon: '🌈',
    title: '特別な輝き',
    desc: '特殊フォイル（サージ・ギャラクシーなど）を引く',
    available: hasSpecial,
    test: (c) => ownsAny(c, () => true, SPECIAL),
  },
  {
    key: 'surge-10',
    icon: '✨',
    title: '虹の収集家',
    desc: '特殊フォイルを10枚集める',
    available: hasSpecial,
    test: (c) => SPECIAL.reduce((s, f) => s + countOf(c, () => true, f), 0) >= 10,
  },
  {
    key: 'chocobo',
    icon: '🐤',
    title: 'チョコボの奇跡',
    desc: 'カラフルチョコボを引く',
    available: hasTreatment('chocobo'),
    test: (c) => ownsAny(c, (x) => x.treatment === 'chocobo'),
  },
  {
    key: 'tta-foil',
    icon: '📜',
    title: '時を超えて',
    desc: 'Through the Ages をフォイルで引く',
    available: hasTreatment('throughTheAges'),
    test: (c) => ownsAny(c, (x) => x.treatment === 'throughTheAges', FOILS),
  },
  {
    key: 'all-lands',
    icon: '⛰️',
    title: '大地の巡礼',
    desc: 'フルアート土地を全種類集める',
    available: hasTreatment('fullartLand'),
    test: (c) => c.set.cards.filter((x) => x.treatment === 'fullartLand').every((x) => collection.hasCard(x.id, c.data)),
  },
  {
    key: 'profit',
    icon: '💰',
    title: '元が取れた',
    desc: '定価を超える価値のパックを引く',
    test: (c) => !!c.pack && !!c.pulls && packValue(c.pulls) > c.pack.priceUsd,
  },
  {
    key: 'pack-100',
    icon: '💎',
    title: '大当たりパック',
    desc: '1パックで $100 を超える',
    test: (c) => !!c.pulls && packValue(c.pulls) >= 100,
  },
  {
    key: 'pack-500',
    icon: '👑',
    title: '神引き',
    desc: '1パックで $500 を超える',
    test: (c) => !!c.pulls && packValue(c.pulls) >= 500,
  },
  completionDef(10, '🥉', 'コレクター見習い'),
  completionDef(25, '🥈', '一人前のコレクター'),
  completionDef(50, '🥇', '半分制覇'),
  completionDef(100, '🏆', 'コンプリート'),
]

export const achievementId = (set: SetDefinition, key: string) => `${set.code}:${key}`

export function achievementsFor(set: SetDefinition): (AchievementDef & { id: string })[] {
  return ACHIEVEMENTS.filter((a) => !a.available || a.available(set)).map((a) => ({ ...a, id: achievementId(set, a.key) }))
}

/** いまの状態で条件を満たしている実績の ID（解除済みかどうかは問わない） */
export function evaluate(ctx: AchievementContext): string[] {
  return achievementsFor(ctx.set)
    .filter((a) => a.test(ctx))
    .map((a) => a.id)
}

export function findAchievement(id: string): AchievementDef | undefined {
  const key = id.slice(id.indexOf(':') + 1)
  return ACHIEVEMENTS.find((a) => a.key === key)
}
