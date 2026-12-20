/**
 * 『久遠の終端』（Edge of Eternities）コレクター・ブースターに入るプリントの仕様。
 * 番号範囲は Scryfall の EOE/EOS/EOC/SPG/TEOE と、Wizards の「Collecting Edge of Eternities」で確認した。
 */
import { byRange, isPlainNumber, num, type ScryfallLike } from '../scryfall.ts'

export const EOE_TREATMENTS = {
  default: '通常',
  fullartLand: '「天体」ボーダーレス基本土地',
  viewport: '「観測窓」ボーダーレス土地',
  triumphant: '「戦いの余韻」ボーダーレス',
  surreal: '「超常宇宙」ボーダーレス',
  extended: '拡張アート',
  japanShowcase: 'ジャパン・ショーケース',
  stellarSights: '「星景」土地',
  posterSights: '「星景ポスター」土地',
  specialGuests: 'スペシャルゲスト',
  commanderBorderless: '統率者 ボーダーレス',
  commanderExtended: '統率者 拡張アート',
  galaxy: 'ギャラクシー・フォイル',
  fracture: 'フラクチャー・フォイル',
  singularity: 'シンギュラリティ・フォイル',
  token: 'トークン',
} as const

export type EoeTreatment = keyof typeof EOE_TREATMENTS

export const sources = ['eoe', 'eos', 'eoc', 'spg', 'teoe']

export function classify(c: ScryfallLike): EoeTreatment | null {
  if (!isPlainNumber(c.collector_number)) return null
  const n = num(c.collector_number)
  switch (c.set) {
    case 'eoe':
      // 267〜276 の通常の基本土地はコレクター・ブースターに入らない。393 以降はプロモ
      return byRange<EoeTreatment>(n, [
        [1, 261, 'default'],
        [262, 266, 'fullartLand'],
        [277, 286, 'viewport'],
        [287, 302, 'triumphant'],
        [303, 316, 'surreal'],
        [317, 356, 'extended'],
        [357, 366, 'japanShowcase'],
        [367, 381, 'galaxy'], // 天体基本土地（367〜371）と観測窓土地（372〜381）
        [382, 382, 'singularity'], // テキストレスのスーパーヴォイド、ソセラ
        [383, 392, 'fracture'],
      ])
    case 'eos':
      return byRange<EoeTreatment>(n, [
        [1, 45, 'stellarSights'],
        [46, 90, 'posterSights'],
        [91, 180, 'galaxy'], // 91〜135 が星景、136〜180 が星景ポスター
      ])
    case 'eoc':
      return byRange<EoeTreatment>(n, [
        [1, 4, 'commanderBorderless'],
        [25, 44, 'commanderExtended'],
      ])
    case 'spg':
      return n >= 119 && n <= 128 ? 'specialGuests' : null
    case 'teoe':
      // パンチカードなど、フォイルのないトークンはコレクター・ブースターに入らない
      return c.finishes?.includes('foil') ? 'token' : null
  }
  return null
}
