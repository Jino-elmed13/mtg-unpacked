/**
 * 『ローウィンの昏明』（Lorwyn Eclipsed）コレクター・ブースターに入るプリントの仕様。
 * 番号範囲は Scryfall の ECL/ECC/SPG/TECL と、Wizards の「Collecting Lorwyn Eclipsed」で確認した。
 */
import { byRange, isPlainNumber, num, type ScryfallLike } from '../scryfall.ts'

export const ECL_TREATMENTS = {
  default: '通常',
  fullartLand: 'フルアート基本土地',
  borderless: 'ボーダーレス',
  fable: '「寓話」フレーム',
  reversibleShock: 'リバーシブル版ショックランド',
  extended: '拡張アート',
  japanShowcase: 'ジャパン・ショーケース',
  specialGuests: 'スペシャルゲスト',
  commanderBorderless: '統率者 ボーダーレス',
  commanderExtended: '統率者 拡張アート',
  fracture: 'フラクチャー・フォイル',
  token: 'トークン',
} as const

export type EclTreatment = keyof typeof ECL_TREATMENTS

export const sources = ['ecl', 'ecc', 'spg', 'tecl']

export function classify(c: ScryfallLike): EclTreatment | null {
  if (!isPlainNumber(c.collector_number)) return null
  const n = num(c.collector_number)
  switch (c.set) {
    case 'ecl':
      // 269〜273 の通常の基本土地は入らない。352 はシリアル番号入り（再現しない）、402 以降はプロモ
      return byRange<EclTreatment>(n, [
        [1, 268, 'default'],
        [274, 283, 'fullartLand'],
        [284, 296, 'borderless'],
        [297, 346, 'fable'],
        [347, 351, 'reversibleShock'],
        [353, 381, 'extended'],
        [382, 391, 'japanShowcase'],
        [392, 401, 'fracture'],
      ])
    case 'ecc':
      return byRange<EclTreatment>(n, [
        [1, 4, 'commanderBorderless'],
        [25, 44, 'commanderExtended'],
      ])
    case 'spg':
      return n >= 129 && n <= 148 ? 'specialGuests' : null
    case 'tecl':
      // パンチカードなど、フォイルのないトークンはコレクター・ブースターに入らない
      return c.finishes?.includes('foil') ? 'token' : null
  }
  return null
}
