import type { Card, Outcome, PackDefinition, Rarity, SetDefinition } from '../../core/types'
import { FIN_TREATMENTS, type FinTreatment } from './classify'
import cardsJson from './cards.json'
import meta from './meta.json'

const cards = cardsJson as Card[]

const is =
  (set: string, treatment: FinTreatment | FinTreatment[], rarity?: Rarity | Rarity[]) =>
  (c: Card) =>
    c.set === set &&
    (Array.isArray(treatment) ? treatment.includes(c.treatment as FinTreatment) : c.treatment === treatment) &&
    (rarity === undefined || (Array.isArray(rarity) ? rarity.includes(c.rarity) : c.rarity === rarity))

const legendary = (c: Card) => c.typeLine.startsWith('Legendary')

/** ボーダーレスのメインセット Booster Fun（拡張アート以外） */
const MAIN_BF: FinTreatment[] = ['borderlessLand', 'borderlessArtist', 'borderlessWoodblock', 'borderlessCharacter']

/** スロット表から参照するカードの集まり */
const pools: SetDefinition['pools'] = {
  commons: is('fin', 'default', 'common'),
  uncommons: is('fin', 'default', 'uncommon'),
  rares: is('fin', 'default', 'rare'),
  mythics: is('fin', 'default', 'mythic'),
  cidAlts: is('fin', 'cidAlt'),
  basicLands: is('fin', 'fullartLand'),

  extUncommons: is('fin', 'extended', 'uncommon'),
  extRares: is('fin', 'extended', 'rare'),
  extMythics: is('fin', 'extended', 'mythic'),

  bfCommons: is('fin', 'borderlessWoodblock', 'common'),
  bfUncommons: is('fin', 'borderlessWoodblock', 'uncommon'),
  rendezvous: is('fic', 'rendezvousAlt'),
  surgeUncommons: is('fin', 'surge', 'uncommon'),

  bfRares: is('fin', MAIN_BF, 'rare'),
  bfMythics: is('fin', MAIN_BF, 'mythic'),
  artistRares: is('fin', 'borderlessArtist', 'rare'),
  artistMythics: is('fin', 'borderlessArtist', 'mythic'),
  woodblockRares: is('fin', 'borderlessWoodblock', 'rare'),
  woodblockMythics: is('fin', 'borderlessWoodblock', 'mythic'),
  /** メインセットのボーダーレス（キャラクター・冒険土地） */
  borderlessRares: is('fin', ['borderlessCharacter', 'borderlessLand'], 'rare'),
  borderlessMythics: is('fin', 'borderlessCharacter', 'mythic'),
  surgeRares: is('fin', 'surge', 'rare'),
  surgeMythics: is('fin', 'surge', 'mythic'),
  chocobo: is('fin', 'chocobo'),

  cmdBfRares: is('fic', 'commanderBorderless', 'rare'),
  cmdBfMythics: is('fic', 'commanderBorderless', 'mythic'),
  cmdExtNewRares: (c) => is('fic', 'extended', 'rare')(c) && !legendary(c),
  cmdExtLegendRares: (c) => is('fic', 'extended', 'rare')(c) && legendary(c),
  cmdExtMythics: is('fic', 'extended', 'mythic'),
  cmdSurgeMythics: is('fic', 'surge', 'mythic'),

  ttaUncommons: is('fca', 'throughTheAges', 'uncommon'),
  ttaRares: is('fca', 'throughTheAges', 'rare'),
  ttaMythics: is('fca', 'throughTheAges', 'mythic'),

  tokens: is('tfin', 'token'),
}

const o = (weight: number, pool: string, finish: Outcome['finish'], label?: string): Outcome => ({
  weight,
  pool,
  finish,
  label,
})

/**
 * FIN コレクターブースター（15枚＋トークン）
 * 出典: Wizards of the Coast「Collecting Magic: The Gathering—FINAL FANTASY」
 * 数値は記事の % をそのまま重みとして使っている。
 * シリアル番号入りの金チョコボ（1% 未満、英語版のみ）は再現していない。
 */
const collector: PackDefinition = {
  id: 'fin-collector',
  name: 'コレクター・ブースター',
  image: 'img/fin-collector-booster.webp',
  priceUsd: 37.99,
  boxSize: 12,
  groups: {
    // 「Booster Fun レア/神話レア 3枚」の枠には、フォイル/サージは最大1枚まで
    boosterFunRares: { maxFoil: 1 },
  },
  slots: [
    { name: 'トークン', order: 0, outcomes: [o(1, 'tokens', 'foil', 'フォイル 両面トークン')] },
    ...[1, 2, 3].map((i) => ({
      name: `フォイル コモン ${i}`,
      order: 10 + i,
      outcomes: [o(1, 'commons', 'foil' as const)],
    })),
    ...[1, 2, 3].map((i) => ({
      name: `フォイル アンコモン ${i}`,
      order: 20 + i,
      // シドの別アート14種は、それぞれ通常アンコモン1種の 1/15 の頻度
      outcomes: [o(109, 'uncommons', 'foil' as const), o(14 / 15, 'cidAlts', 'foil' as const, 'シドの別アート')],
    })),
    { name: '基本土地', order: 30, outcomes: [o(1, 'basicLands', 'foil', 'フォイル フルアート基本土地')] },
    {
      name: 'Booster Fun コモン/アンコモン',
      order: 40,
      outcomes: [
        o(66.7, 'extUncommons', 'nonfoil', '拡張アート'),
        o(5, 'bfCommons', 'nonfoil', 'ボーダーレス 浮世絵'),
        o(26.7, 'bfUncommons', 'nonfoil', 'ボーダーレス 浮世絵'),
        o(1.6, 'rendezvous', 'nonfoil', '密会の別アート'),
      ],
    },
    {
      name: 'フォイル Booster Fun コモン/アンコモン',
      order: 41,
      outcomes: [
        o(13.75, 'bfCommons', 'foil', 'フォイル 浮世絵'),
        o(72.75, 'bfUncommons', 'foil', 'フォイル 浮世絵'),
        o(4.5, 'rendezvous', 'foil', 'フォイル 密会の別アート'),
        o(9, 'surgeUncommons', 'surge', 'サージフォイル キャラクター'),
      ],
    },
    {
      name: 'フォイル レア/神話レア',
      order: 50,
      outcomes: [o(87.75, 'rares', 'foil', 'フォイル'), o(12.25, 'mythics', 'foil', 'フォイル')],
    },
    ...[1, 2, 3].map((i) => ({
      name: `Booster Fun レア/神話レア ${i}`,
      order: 60 + i,
      group: 'boosterFunRares',
      outcomes: [
        o(23.1, 'bfRares', 'nonfoil' as const, 'ボーダーレス'),
        o(3.8, 'bfMythics', 'nonfoil' as const, 'ボーダーレス'),
        o(18.2, 'extRares', 'nonfoil' as const, '拡張アート'),
        o(2.9, 'extMythics', 'nonfoil' as const, '拡張アート'),
        o(2.9, 'cmdBfRares', 'nonfoil' as const, '統率者 ボーダーレス'),
        o(3.3, 'cmdBfMythics', 'nonfoil' as const, '統率者 ボーダーレス'),
        o(11.6, 'cmdExtNewRares', 'nonfoil' as const, '統率者 拡張アート'),
        o(23.6, 'cmdExtLegendRares', 'nonfoil' as const, '統率者 拡張アート'),
        o(1.6, 'cmdExtMythics', 'nonfoil' as const, '統率者 拡張アート'),
        o(1.4, 'cmdBfRares', 'foil' as const, 'フォイル 統率者 ボーダーレス'),
        o(5.8, 'cmdExtNewRares', 'foil' as const, 'フォイル 統率者 拡張アート'),
        o(0.8, 'cmdBfMythics', 'foil' as const, 'フォイル 統率者 ボーダーレス'),
        o(1, 'cmdSurgeMythics', 'surge' as const, 'サージフォイル 統率者'),
      ],
    })),
    {
      name: 'Through the Ages',
      order: 70,
      // 50% でフォイル
      outcomes: [
        o(68.3 / 2, 'ttaUncommons', 'nonfoil', 'Through the Ages'),
        o(25.7 / 2, 'ttaRares', 'nonfoil', 'Through the Ages'),
        o(6 / 2, 'ttaMythics', 'nonfoil', 'Through the Ages'),
        o(68.3 / 2, 'ttaUncommons', 'foil', 'フォイル Through the Ages'),
        o(25.7 / 2, 'ttaRares', 'foil', 'フォイル Through the Ages'),
        o(6 / 2, 'ttaMythics', 'foil', 'フォイル Through the Ages'),
      ],
    },
    {
      name: 'フォイル/サージ/チョコボ',
      order: 80,
      outcomes: [
        o(1.9, 'artistRares', 'foil', 'フォイル FFアーティスト'),
        o(2.2, 'artistMythics', 'foil', 'フォイル FFアーティスト'),
        o(36.5, 'woodblockRares', 'foil', 'フォイル 浮世絵'),
        o(3.8, 'woodblockMythics', 'foil', 'フォイル 浮世絵'),
        o(31.6, 'borderlessRares', 'foil', 'フォイル ボーダーレス'),
        o(5.6, 'borderlessMythics', 'foil', 'フォイル ボーダーレス'),
        o(15.1, 'surgeRares', 'surge', 'サージフォイル キャラクター'),
        o(3, 'surgeMythics', 'surge', 'サージフォイル キャラクター'),
        // 記事では「1% 未満」。残りの 0.3% をチョコボに割り当てた
        o(0.3, 'chocobo', 'foil', 'カラフルチョコボ'),
      ],
    },
  ],
}

const TREATMENT_ORDER: FinTreatment[] = [
  'default',
  'fullartLand',
  'cidAlt',
  'rendezvousAlt',
  'extended',
  'borderlessLand',
  'borderlessArtist',
  'borderlessWoodblock',
  'borderlessCharacter',
  'commanderBorderless',
  'surge',
  'chocobo',
  'throughTheAges',
  'token',
]

export const fin: SetDefinition = {
  code: 'fin',
  sources: ['fin', 'fic', 'fca', 'tfin'],
  name: 'FINAL FANTASY',
  nameJa: 'ファイナルファンタジー',
  releasedAt: '2025-06-13',
  pricesAsOf: meta.pricesAsOf,
  cards,
  pools,
  packs: [collector],
  treatments: TREATMENT_ORDER.map((key, i) => ({ key, label: FIN_TREATMENTS[key], sort: i })),
}
