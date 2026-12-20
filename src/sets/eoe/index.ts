import type { Card, PackDefinition, SetDefinition } from '../../core/types'
import { is, o, repeat, treatmentList } from '../helpers'
import cardsJson from './cards.json'
import { EOE_TREATMENTS } from './classify'
import meta from './meta.json'

const pools: SetDefinition['pools'] = {
  commons: is('eoe', 'default', 'common'),
  uncommons: is('eoe', 'default', 'uncommon'),
  rares: is('eoe', 'default', 'rare'),
  mythics: is('eoe', 'default', 'mythic'),

  celestialBasics: is('eoe', 'fullartLand'),
  galaxyBasics: is('eoe', 'galaxy', 'common'),

  extRares: is('eoe', 'extended', 'rare'),
  extMythics: is('eoe', 'extended', 'mythic'),
  viewportRares: is('eoe', 'viewport', 'rare'),
  viewportMythics: is('eoe', 'viewport', 'mythic'),
  galaxyViewportRares: is('eoe', 'galaxy', 'rare'),
  galaxyViewportMythics: is('eoe', 'galaxy', 'mythic'),
  triumphantRares: is('eoe', 'triumphant', 'rare'),
  triumphantMythics: is('eoe', 'triumphant', 'mythic'),
  surrealRares: is('eoe', 'surreal', 'rare'),
  surrealMythics: is('eoe', 'surreal', 'mythic'),

  sightsRares: is('eos', 'stellarSights', 'rare'),
  sightsMythics: is('eos', 'stellarSights', 'mythic'),
  posterRares: is('eos', 'posterSights', 'rare'),
  posterMythics: is('eos', 'posterSights', 'mythic'),
  galaxySightsRares: is('eos', 'galaxy', 'rare', [91, 135]),
  galaxySightsMythics: is('eos', 'galaxy', 'mythic', [91, 135]),
  galaxyPosterRares: is('eos', 'galaxy', 'rare', [136, 180]),
  galaxyPosterMythics: is('eos', 'galaxy', 'mythic', [136, 180]),

  cmdBorderless: is('eoc', 'commanderBorderless'),
  cmdExtended: is('eoc', 'commanderExtended'),

  specialGuests: is('spg', 'specialGuests'),
  japanShowcase: is('eoe', 'japanShowcase'),
  fractureShowcase: is('eoe', 'fracture'),
  singularity: is('eoe', 'singularity'),

  tokens: is('teoe', 'token'),
}

/**
 * 『久遠の終端』コレクター・ブースター（15枚＋トークン）
 * 出典: Wizards of the Coast「Collecting Edge of Eternities」。記事の % をそのまま重みにしている。
 * 「1% 未満」は 0.5%（シンギュラリティ・フォイルのソセラは 0.2%）とした。
 */
const collector: PackDefinition = {
  id: 'eoe-collector',
  name: 'コレクター・ブースター',
  image: 'img/eoe-collector-booster.webp',
  priceUsd: 24.99,
  boxSize: 12,
  slots: [
    { name: 'トークン', order: 0, outcomes: [o(1, 'tokens', 'foil', 'フォイル 両面トークン')] },
    ...repeat(5, 'フォイル コモン', 10, [o(1, 'commons', 'foil')]),
    ...repeat(4, 'フォイル アンコモン', 20, [o(1, 'uncommons', 'foil')]),
    {
      name: '「天体」基本土地',
      order: 30,
      outcomes: [
        o(66.6, 'celestialBasics', 'foil', 'フォイル 「天体」基本土地'),
        o(33.3, 'galaxyBasics', 'galaxy', 'ギャラクシー・フォイル 「天体」基本土地'),
      ],
    },
    {
      name: '統率者デッキのカード',
      order: 40,
      outcomes: [o(9, 'cmdBorderless', 'nonfoil', '統率者 ボーダーレス'), o(91, 'cmdExtended', 'nonfoil', '統率者 拡張アート')],
    },
    {
      name: 'Booster Fun',
      order: 50,
      outcomes: [
        o(47, 'extRares', 'nonfoil', '拡張アート'),
        o(5, 'extMythics', 'nonfoil', '拡張アート'),
        o(7, 'viewportRares', 'nonfoil', '「観測窓」土地'),
        o(4, 'viewportMythics', 'nonfoil', '「観測窓」土地'),
        o(17, 'triumphantRares', 'nonfoil', '「戦いの余韻」'),
        o(3, 'triumphantMythics', 'nonfoil', '「戦いの余韻」'),
        o(15, 'surrealRares', 'nonfoil', '「超常宇宙」'),
        o(2, 'surrealMythics', 'nonfoil', '「超常宇宙」'),
      ],
    },
    {
      name: '「星景」土地',
      order: 60,
      outcomes: [
        o(36, 'sightsRares', 'nonfoil', '「星景」土地'),
        o(9, 'sightsMythics', 'nonfoil', '「星景」土地'),
        o(18, 'posterRares', 'nonfoil', '「星景ポスター」土地'),
        o(4, 'posterMythics', 'nonfoil', '「星景ポスター」土地'),
        o(12, 'sightsRares', 'foil', 'フォイル 「星景」土地'),
        o(3, 'sightsMythics', 'foil', 'フォイル 「星景」土地'),
        o(6, 'posterRares', 'foil', 'フォイル 「星景ポスター」土地'),
        o(1.5, 'posterMythics', 'foil', 'フォイル 「星景ポスター」土地'),
        o(6, 'galaxySightsRares', 'galaxy', 'ギャラクシー・フォイル 「星景」土地'),
        o(1.5, 'galaxySightsMythics', 'galaxy', 'ギャラクシー・フォイル 「星景」土地'),
        o(3, 'galaxyPosterRares', 'galaxy', 'ギャラクシー・フォイル 「星景ポスター」土地'),
        o(0.5, 'galaxyPosterMythics', 'galaxy', 'ギャラクシー・フォイル 「星景ポスター」土地'),
      ],
    },
    {
      name: 'フォイル レア/神話レア',
      order: 70,
      outcomes: [o(86, 'rares', 'foil', 'フォイル'), o(14, 'mythics', 'foil', 'フォイル')],
    },
    {
      name: 'フォイル Booster Fun',
      order: 80,
      outcomes: [
        o(38, 'extRares', 'foil', 'フォイル 拡張アート'),
        o(4, 'extMythics', 'foil', 'フォイル 拡張アート'),
        o(6, 'viewportRares', 'foil', 'フォイル 「観測窓」土地'),
        o(3, 'viewportMythics', 'foil', 'フォイル 「観測窓」土地'),
        o(13, 'triumphantRares', 'foil', 'フォイル 「戦いの余韻」'),
        o(2, 'triumphantMythics', 'foil', 'フォイル 「戦いの余韻」'),
        o(12, 'surrealRares', 'foil', 'フォイル 「超常宇宙」'),
        o(2, 'surrealMythics', 'foil', 'フォイル 「超常宇宙」'),
        o(6, 'specialGuests', 'foil', 'フォイル スペシャルゲスト'),
        o(9, 'japanShowcase', 'foil', 'フォイル ジャパン・ショーケース'),
        o(1, 'fractureShowcase', 'fracture', 'フラクチャー・フォイル ジャパン・ショーケース'),
        o(2, 'galaxyViewportRares', 'galaxy', 'ギャラクシー・フォイル 「観測窓」土地'),
        o(1, 'galaxyViewportMythics', 'galaxy', 'ギャラクシー・フォイル 「観測窓」土地'),
        o(0.2, 'singularity', 'singularity', 'シンギュラリティ・フォイル テキストレス'),
      ],
    },
  ],
}

export const eoe: SetDefinition = {
  code: 'eoe',
  sources: ['eoe', 'eos', 'eoc', 'spg', 'teoe'],
  name: 'Edge of Eternities',
  nameJa: '久遠の終端',
  releasedAt: '2025-08-01',
  pricesAsOf: meta.pricesAsOf,
  cards: cardsJson as Card[],
  pools,
  packs: [collector],
  treatments: treatmentList(EOE_TREATMENTS),
}
