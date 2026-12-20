import type { Card, PackDefinition, SetDefinition } from '../../core/types'
import { is, o, repeat, treatmentList } from '../helpers'
import cardsJson from './cards.json'
import { FRA_TREATMENTS } from './classify'
import meta from './meta.json'

const pools: SetDefinition['pools'] = {
  commons: is('fra', 'default', 'common'),
  /** 「模倣宇宙の片割れ」以外のアンコモン43種 */
  uncommons: is('fra', 'default', 'uncommon'),
  /** レア枠は「模倣宇宙の片割れ」も含む（64種・26種） */
  rares: is('fra', ['default', 'echoed'], 'rare'),
  mythics: is('fra', ['default', 'echoed'], 'mythic'),
  echoedUncommons: is('fra', 'echoed', 'uncommon'),
  towerBasics: is('fra', 'fullartLand'),

  bdlEchoedUncommons: is('fra', 'borderlessEchoed', 'uncommon'),
  bdlEchoedRares: is('fra', 'borderlessEchoed', 'rare'),
  bdlEchoedMythics: is('fra', 'borderlessEchoed', 'mythic'),
  braintwisterUncommons: is('fra', 'braintwister', 'uncommon'),
  braintwisterRares: is('fra', 'braintwister', 'rare'),
  braintwisterMythics: is('fra', 'braintwister', 'mythic'),
  mirrorRares: is('fra', 'shatteredMirror', 'rare'),
  mirrorMythics: is('fra', 'shatteredMirror', 'mythic'),
  facetRares: is('fra', 'facet', 'rare'),
  facetMythics: is('fra', 'facet', 'mythic'),
  sculptorRares: is('fra', 'sculptor', 'rare'),
  sculptorMythics: is('fra', 'sculptor', 'mythic'),
  portalLands: is('fra', 'portalView'),
  extRares: is('fra', 'extended', 'rare'),
  extMythics: is('fra', 'extended', 'mythic'),

  cmdBorderless: is('frc', 'commanderBorderless'),
  cmdExtended: is('frc', 'commanderExtended'),

  specialGuests: is('spg', 'specialGuests'),
  japanShowcase: is('fra', 'japanShowcase'),
  fractureShowcase: is('fra', 'fracture'),

  tokens: is('tfra', 'token'),
}

/**
 * 『リアリティ・フラクチャー』コレクター・ブースター（15枚＋トークン）
 * 出典: Wizards of the Coast「Collecting Reality Fracture」。記事の % をそのまま重みにしている。
 * ・「模倣宇宙の片割れ」のアンコモン3枚は、実物では同じ組の2枚を含むが、ここでは別々に抽選する
 * ・ファセット・フォイルの「砕けし鏡像」（1% 未満）はレア 0.3%・神話レア 0.2% とした
 * ・シリアル番号入りの《血統想起者》は再現していない
 */
const collector: PackDefinition = {
  id: 'fra-collector',
  name: 'コレクター・ブースター',
  image: 'img/fra-collector-booster.webp',
  priceUsd: 26.99,
  boxSize: 12,
  slots: [
    { name: 'トークン', order: 0, outcomes: [o(1, 'tokens', 'foil', 'フォイル 両面トークン')] },
    ...repeat(4, 'フォイル コモン', 10, [o(1, 'commons', 'foil')]),
    ...repeat(2, 'フォイル アンコモン', 20, [
      o(89.6, 'uncommons', 'foil'),
      o(10.4, 'braintwisterUncommons', 'foil', 'フォイル ブレインツイスター・シリーズ'),
    ]),
    ...repeat(3, 'フォイル 模倣宇宙の片割れ', 25, [
      o(86.8, 'echoedUncommons', 'foil', 'フォイル 模倣宇宙の片割れ'),
      o(13.2, 'bdlEchoedUncommons', 'foil', 'フォイル ボーダーレス 模倣宇宙の片割れ'),
    ]),
    { name: '「塔」基本土地', order: 30, outcomes: [o(1, 'towerBasics', 'foil', 'フォイル 「塔」基本土地')] },
    {
      name: 'ブレインツイスター／統率者デッキのカード',
      order: 40,
      outcomes: [
        o(44.8, 'braintwisterRares', 'nonfoil', 'ブレインツイスター・シリーズ'),
        o(4.5, 'braintwisterMythics', 'nonfoil', 'ブレインツイスター・シリーズ'),
        o(3, 'cmdBorderless', 'nonfoil', '統率者 ボーダーレス'),
        o(47.8, 'cmdExtended', 'nonfoil', '統率者 拡張アート'),
      ],
    },
    ...repeat(2, 'Booster Fun', 50, [
      o(23.1, 'bdlEchoedRares', 'nonfoil', 'ボーダーレス 模倣宇宙の片割れ'),
      o(5, 'bdlEchoedMythics', 'nonfoil', 'ボーダーレス 模倣宇宙の片割れ'),
      o(8.3, 'mirrorRares', 'nonfoil', '「砕けし鏡像」'),
      o(6.6, 'mirrorMythics', 'nonfoil', '「砕けし鏡像」'),
      o(29.8, 'sculptorRares', 'nonfoil', '「刻む者の要塞」'),
      o(5.8, 'sculptorMythics', 'nonfoil', '「刻む者の要塞」'),
      o(8.3, 'portalLands', 'nonfoil', '「ポータルの眺め」土地'),
      o(11.6, 'extRares', 'nonfoil', '拡張アート'),
      o(1.7, 'extMythics', 'nonfoil', '拡張アート'),
    ]),
    {
      name: 'フォイル レア/神話レア',
      order: 70,
      outcomes: [o(83.1, 'rares', 'foil', 'フォイル'), o(16.9, 'mythics', 'foil', 'フォイル')],
    },
    {
      name: 'フォイル Booster Fun',
      order: 80,
      outcomes: [
        o(17.1, 'bdlEchoedRares', 'foil', 'フォイル ボーダーレス 模倣宇宙の片割れ'),
        o(3.7, 'bdlEchoedMythics', 'foil', 'フォイル ボーダーレス 模倣宇宙の片割れ'),
        o(22, 'sculptorRares', 'foil', 'フォイル 「刻む者の要塞」'),
        o(4.3, 'sculptorMythics', 'foil', 'フォイル 「刻む者の要塞」'),
        o(18.3, 'braintwisterRares', 'foil', 'フォイル ブレインツイスター・シリーズ'),
        o(1.8, 'braintwisterMythics', 'foil', 'フォイル ブレインツイスター・シリーズ'),
        o(6.1, 'portalLands', 'foil', 'フォイル 「ポータルの眺め」土地'),
        o(8.5, 'extRares', 'foil', 'フォイル 拡張アート'),
        o(1.2, 'extMythics', 'foil', 'フォイル 拡張アート'),
        o(6.1, 'specialGuests', 'foil', 'フォイル スペシャルゲスト'),
        o(9, 'japanShowcase', 'foil', 'フォイル ジャパン・ショーケース'),
        o(1, 'fractureShowcase', 'fracture', 'フラクチャー・フォイル ジャパン・ショーケース'),
        o(0.3, 'facetRares', 'facet', 'ファセット・フォイル 「砕けし鏡像」'),
        o(0.2, 'facetMythics', 'facet', 'ファセット・フォイル 「砕けし鏡像」'),
      ],
    },
  ],
}

export const fra: SetDefinition = {
  code: 'fra',
  sources: ['fra', 'frc', 'spg', 'tfra'],
  name: 'Reality Fracture',
  nameJa: 'リアリティ・フラクチャー',
  releasedAt: '2026-10-02',
  pricesAsOf: meta.pricesAsOf,
  cards: cardsJson as Card[],
  pools,
  packs: [collector],
  treatments: treatmentList(FRA_TREATMENTS),
}
