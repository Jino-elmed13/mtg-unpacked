import type { Card, PackDefinition, SetDefinition } from '../../core/types'
import { is, o, repeat, treatmentList } from '../helpers'
import cardsJson from './cards.json'
import { SOS_TREATMENTS } from './classify'
import meta from './meta.json'

const pools: SetDefinition['pools'] = {
  commons: is('sos', 'default', 'common'),
  uncommons: is('sos', 'default', 'uncommon'),
  rares: is('sos', 'default', 'rare'),
  mythics: is('sos', 'default', 'mythic'),
  spellcraftLands: is('sos', 'fullartLand'),

  extRares: is('sos', 'extended', 'rare'),
  extMythics: is('sos', 'extended', 'mythic'),
  /** ボーダーレスのエルダー・ドラゴン・PW（すべて神話）と土地（すべてレア） */
  borderlessRares: is('sos', ['borderless', 'borderlessLand'], 'rare'),
  borderlessMythics: is('sos', ['borderless', 'borderlessLand'], 'mythic'),
  fieldNotesRares: is('sos', 'fieldNotes', 'rare'),
  fieldNotesMythics: is('sos', 'fieldNotes', 'mythic'),

  archiveUncommons: is('soa', 'mysticalArchive', 'uncommon'),
  archiveRares: is('soa', 'mysticalArchive', 'rare'),
  archiveMythics: is('soa', 'mysticalArchive', 'mythic'),
  jaArchiveUncommons: is('soa', 'mysticalArchiveJa', 'uncommon'),
  jaArchiveRares: is('soa', 'mysticalArchiveJa', 'rare'),
  jaArchiveMythics: is('soa', 'mysticalArchiveJa', 'mythic'),
  scrollUncommons: is('soa', 'silverscroll', 'uncommon'),
  scrollRares: is('soa', 'silverscroll', 'rare'),
  scrollMythics: is('soa', 'silverscroll', 'mythic'),

  cmdBorderless: is('soc', 'commanderBorderless'),
  cmdExtended: is('soc', 'commanderExtended'),

  specialGuests: is('spg', 'specialGuests'),
  tokens: is('tsos', 'token'),
}

/**
 * 『ストリクスヘイヴンの秘密』コレクター・ブースター（15枚＋トークン）
 * 出典: Wizards of the Coast「Collecting Secrets of Strixhaven」。記事の % をそのまま重みにしている。
 * シリアル番号入りの《観念の名誉教授》（1% 未満）は再現していない。
 */
const collector: PackDefinition = {
  id: 'sos-collector',
  name: 'コレクター・ブースター',
  image: 'img/sos-collector-booster.webp',
  priceUsd: 26.99,
  boxSize: 12,
  slots: [
    { name: 'トークン', order: 0, outcomes: [o(1, 'tokens', 'foil', 'フォイル 両面トークン')] },
    ...repeat(4, 'フォイル コモン', 10, [o(1, 'commons', 'foil')]),
    ...repeat(3, 'フォイル アンコモン', 20, [o(1, 'uncommons', 'foil')]),
    ...repeat(2, 'ミスティカルアーカイブ アンコモン', 30, [
      o(31.7, 'archiveUncommons', 'nonfoil', 'ミスティカルアーカイブ'),
      o(31.7, 'archiveUncommons', 'foil', 'フォイル ミスティカルアーカイブ'),
      o(31.7, 'jaArchiveUncommons', 'nonfoil', '日本画ミスティカルアーカイブ'),
      o(5, 'scrollUncommons', 'silverscroll', 'シルバースクロール・フォイル 日本画ミスティカルアーカイブ'),
    ]),
    { name: '「魔術」フルアート土地', order: 40, outcomes: [o(1, 'spellcraftLands', 'foil', 'フォイル 「魔術」フルアート土地')] },
    {
      name: '統率者デッキのカード',
      order: 50,
      outcomes: [o(9, 'cmdBorderless', 'nonfoil', '統率者 ボーダーレス'), o(91, 'cmdExtended', 'nonfoil', '統率者 拡張アート')],
    },
    {
      name: 'Booster Fun',
      order: 60,
      outcomes: [
        o(70, 'extRares', 'nonfoil', '拡張アート'),
        o(5, 'extMythics', 'nonfoil', '拡張アート'),
        o(7.1, 'borderlessRares', 'nonfoil', 'ボーダーレス'),
        o(5, 'borderlessMythics', 'nonfoil', 'ボーダーレス'),
        o(8.6, 'fieldNotesRares', 'nonfoil', '「実地調査」'),
        o(4.3, 'fieldNotesMythics', 'nonfoil', '「実地調査」'),
      ],
    },
    {
      name: 'ミスティカルアーカイブ レア/神話レア',
      order: 65,
      outcomes: [
        o(25.6, 'archiveRares', 'nonfoil', 'ミスティカルアーカイブ'),
        o(7.7, 'archiveMythics', 'nonfoil', 'ミスティカルアーカイブ'),
        o(25.6, 'jaArchiveRares', 'nonfoil', '日本画ミスティカルアーカイブ'),
        o(7.7, 'jaArchiveMythics', 'nonfoil', '日本画ミスティカルアーカイブ'),
        o(25.6, 'archiveRares', 'foil', 'フォイル ミスティカルアーカイブ'),
        o(7.7, 'archiveMythics', 'foil', 'フォイル ミスティカルアーカイブ'),
      ],
    },
    {
      name: 'フォイル レア/神話レア',
      order: 70,
      outcomes: [o(85.7, 'rares', 'foil', 'フォイル'), o(14.3, 'mythics', 'foil', 'フォイル')],
    },
    {
      name: 'フォイル Booster Fun',
      order: 80,
      outcomes: [
        o(59.9, 'extRares', 'foil', 'フォイル 拡張アート'),
        o(4.3, 'extMythics', 'foil', 'フォイル 拡張アート'),
        o(6.1, 'borderlessRares', 'foil', 'フォイル ボーダーレス'),
        o(4.3, 'borderlessMythics', 'foil', 'フォイル ボーダーレス'),
        o(7.3, 'fieldNotesRares', 'foil', 'フォイル 「実地調査」'),
        o(3.7, 'fieldNotesMythics', 'foil', 'フォイル 「実地調査」'),
        o(7.7, 'scrollRares', 'silverscroll', 'シルバースクロール・フォイル 日本画ミスティカルアーカイブ'),
        o(2.3, 'scrollMythics', 'silverscroll', 'シルバースクロール・フォイル 日本画ミスティカルアーカイブ'),
        o(4.5, 'specialGuests', 'foil', 'フォイル スペシャルゲスト'),
      ],
    },
  ],
}

export const sos: SetDefinition = {
  code: 'sos',
  sources: ['sos', 'soa', 'soc', 'spg', 'tsos'],
  name: 'Secrets of Strixhaven',
  nameJa: 'ストリクスヘイヴンの秘密',
  releasedAt: '2026-04-24',
  pricesAsOf: meta.pricesAsOf,
  cards: cardsJson as Card[],
  pools,
  packs: [collector],
  treatments: treatmentList(SOS_TREATMENTS),
}
