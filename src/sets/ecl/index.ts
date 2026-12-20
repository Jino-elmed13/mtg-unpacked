import type { Card, PackDefinition, SetDefinition } from '../../core/types'
import { is, o, repeat, treatmentList } from '../helpers'
import cardsJson from './cards.json'
import { ECL_TREATMENTS } from './classify'
import meta from './meta.json'

const pools: SetDefinition['pools'] = {
  commons: is('ecl', 'default', 'common'),
  uncommons: is('ecl', 'default', 'uncommon'),
  rares: is('ecl', 'default', 'rare'),
  mythics: is('ecl', 'default', 'mythic'),
  fullartBasics: is('ecl', 'fullartLand'),

  fableUncommons: is('ecl', 'fable', 'uncommon'),
  fableRares: is('ecl', 'fable', 'rare'),
  fableMythics: is('ecl', 'fable', 'mythic'),
  extRares: is('ecl', 'extended', 'rare'),
  borderlessRares: is('ecl', 'borderless', 'rare'),
  borderlessMythics: is('ecl', 'borderless', 'mythic'),
  shockLands: is('ecl', 'reversibleShock'),

  cmdBorderless: is('ecc', 'commanderBorderless'),
  cmdExtended: is('ecc', 'commanderExtended'),

  specialGuests: is('spg', 'specialGuests'),
  japanShowcase: is('ecl', 'japanShowcase'),
  fractureShowcase: is('ecl', 'fracture'),

  tokens: is('tecl', 'token'),
}

const nonfoilBoosterFun = [
  o(37.7, 'extRares', 'nonfoil', '拡張アート'),
  o(33.7, 'fableRares', 'nonfoil', '「寓話」フレーム'),
  o(9.1, 'fableMythics', 'nonfoil', '「寓話」フレーム'),
  o(13, 'borderlessRares', 'nonfoil', 'ボーダーレス'),
  o(4.5, 'borderlessMythics', 'nonfoil', 'ボーダーレス'),
  o(2, 'shockLands', 'nonfoil', 'リバーシブル版ショックランド'),
]

/**
 * 『ローウィンの昏明』コレクター・ブースター（15枚＋トークン）
 * 出典: Wizards of the Coast「Collecting Lorwyn Eclipsed」。記事の % をそのまま重みにしている。
 * シリアル番号入りの《苦花を携える者》（1% 未満）は再現していない。
 */
const collector: PackDefinition = {
  id: 'ecl-collector',
  name: 'コレクター・ブースター',
  image: 'img/ecl-collector-booster.webp',
  priceUsd: 26.99,
  boxSize: 12,
  slots: [
    { name: 'トークン', order: 0, outcomes: [o(1, 'tokens', 'foil', 'フォイル 両面トークン')] },
    ...repeat(5, 'フォイル コモン', 10, [o(1, 'commons', 'foil')]),
    // 「寓話」フレームのアンコモン10種が 36.4% で出る
    ...repeat(4, 'フォイル アンコモン', 20, [
      o(63.6, 'uncommons', 'foil'),
      o(36.4, 'fableUncommons', 'foil', 'フォイル 「寓話」フレーム'),
    ]),
    { name: 'フルアート基本土地', order: 30, outcomes: [o(1, 'fullartBasics', 'foil', 'フォイル フルアート基本土地')] },
    {
      name: '統率者デッキのカード',
      order: 40,
      outcomes: [o(9, 'cmdBorderless', 'nonfoil', '統率者 ボーダーレス'), o(91, 'cmdExtended', 'nonfoil', '統率者 拡張アート')],
    },
    ...repeat(2, 'Booster Fun', 50, nonfoilBoosterFun),
    {
      name: 'フォイル レア/神話レア',
      order: 70,
      outcomes: [o(85.5, 'rares', 'foil', 'フォイル'), o(14.5, 'mythics', 'foil', 'フォイル')],
    },
    {
      name: 'フォイル Booster Fun',
      order: 80,
      outcomes: [
        o(30.4, 'extRares', 'foil', 'フォイル 拡張アート'),
        o(27.2, 'fableRares', 'foil', 'フォイル 「寓話」フレーム'),
        o(7.3, 'fableMythics', 'foil', 'フォイル 「寓話」フレーム'),
        o(5.2, 'borderlessRares', 'foil', 'フォイル ボーダーレス'),
        o(4.2, 'borderlessMythics', 'foil', 'フォイル ボーダーレス'),
        o(5.2, 'shockLands', 'foil', 'フォイル リバーシブル版ショックランド'),
        o(10.5, 'specialGuests', 'foil', 'フォイル スペシャルゲスト'),
        o(9, 'japanShowcase', 'foil', 'フォイル ジャパン・ショーケース'),
        o(1, 'fractureShowcase', 'fracture', 'フラクチャー・フォイル ジャパン・ショーケース'),
      ],
    },
  ],
}

export const ecl: SetDefinition = {
  code: 'ecl',
  sources: ['ecl', 'ecc', 'spg', 'tecl'],
  name: 'Lorwyn Eclipsed',
  nameJa: 'ローウィンの昏明',
  releasedAt: '2026-01-23',
  pricesAsOf: meta.pricesAsOf,
  cards: cardsJson as Card[],
  pools,
  packs: [collector],
  treatments: treatmentList(ECL_TREATMENTS),
}
