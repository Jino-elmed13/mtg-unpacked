/**
 * 『ストリクスヘイヴンの秘密』（Secrets of Strixhaven）コレクター・ブースターに入るプリントの仕様。
 * 番号範囲は Scryfall の SOS/SOA/SOC/SPG/TSOS と、Wizards の「Collecting Secrets of Strixhaven」で確認した。
 */
import { byRange, isPlainNumber, num, type ScryfallLike } from '../scryfall.ts'

export const SOS_TREATMENTS = {
  default: '通常',
  fullartLand: '「魔術」フルアート土地',
  borderless: 'ボーダーレス（PW・エルダー・ドラゴン）',
  borderlessLand: 'ボーダーレス 土地',
  fieldNotes: '「実地調査」ボーダーレス',
  extended: '拡張アート',
  mysticalArchive: 'ミスティカルアーカイブ',
  mysticalArchiveJa: '日本画ミスティカルアーカイブ',
  specialGuests: 'スペシャルゲスト',
  commanderBorderless: '統率者 ボーダーレス',
  commanderExtended: '統率者 拡張アート',
  silverscroll: 'シルバースクロール・フォイル',
  token: 'トークン',
} as const

export type SosTreatment = keyof typeof SOS_TREATMENTS

export const sources = ['sos', 'soa', 'soc', 'spg', 'tsos']

export function classify(c: ScryfallLike): SosTreatment | null {
  if (!isPlainNumber(c.collector_number)) return null
  const n = num(c.collector_number)
  switch (c.set) {
    case 'sos':
      // 272〜281 の通常の基本土地は入らない。306 はシリアル番号入り（再現しない）、363 以降はプロモ
      return byRange<SosTreatment>(n, [
        [1, 266, 'default'],
        [267, 271, 'fullartLand'],
        [282, 288, 'borderless'],
        [289, 300, 'fieldNotes'],
        [301, 305, 'borderlessLand'],
        [307, 362, 'extended'],
      ])
    case 'soa':
      // 66〜195 は日本語版だけのプリント
      return byRange<SosTreatment>(n, [
        [1, 65, 'mysticalArchive'],
        [66, 130, 'mysticalArchiveJa'],
        [131, 195, 'silverscroll'],
      ])
    case 'soc':
      return byRange<SosTreatment>(n, [
        [1, 10, 'commanderBorderless'],
        [61, 108, 'commanderExtended'],
      ])
    case 'spg':
      return n >= 149 && n <= 158 ? 'specialGuests' : null
    case 'tsos':
      // パンチカードなど、フォイルのないトークンはコレクター・ブースターに入らない
      return c.finishes?.includes('foil') ? 'token' : null
  }
  return null
}
