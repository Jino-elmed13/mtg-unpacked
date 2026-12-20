/**
 * 『リアリティ・フラクチャー』（Reality Fracture）コレクター・ブースターに入るプリントの仕様。
 * 番号範囲は Scryfall の FRA/FRC/SPG/TFRA と、Wizards の「Collecting Reality Fracture」で確認した。
 */
import { byRange, isPlainNumber, num, type ScryfallLike } from '../scryfall.ts'

export const FRA_TREATMENTS = {
  default: '通常',
  echoed: '模倣宇宙の片割れ',
  fullartLand: '「塔」ボーダーレス基本土地',
  borderlessEchoed: 'ボーダーレス 模倣宇宙の片割れ',
  shatteredMirror: '「砕けし鏡像」',
  sculptor: '「刻む者の要塞」',
  braintwister: 'ブレインツイスター・シリーズ',
  portalView: '「ポータルの眺め」ボーダーレス土地',
  extended: '拡張アート',
  japanShowcase: 'ジャパン・ショーケース',
  specialGuests: 'スペシャルゲスト',
  commanderBorderless: '統率者 ボーダーレス',
  commanderExtended: '統率者 拡張アート',
  fracture: 'フラクチャー・フォイル',
  facet: 'ファセット・フォイル',
  token: 'トークン',
} as const

export type FraTreatment = keyof typeof FRA_TREATMENTS

export const sources = ['fra', 'frc', 'spg', 'tfra']

export function classify(c: ScryfallLike): FraTreatment | null {
  if (!isPlainNumber(c.collector_number)) return null
  const n = num(c.collector_number)
  switch (c.set) {
    case 'fra':
      // 281〜290 の通常の基本土地は入らない。402 はシリアル番号入り、432〜448 はプロモ・Secret Lair Bundle 限定
      return byRange<FraTreatment>(n, [
        [1, 194, 'default'],
        [195, 280, 'echoed'],
        [291, 320, 'borderlessEchoed'],
        [321, 333, 'shatteredMirror'],
        [334, 358, 'sculptor'],
        [359, 381, 'braintwister'],
        [382, 396, 'fullartLand'],
        [397, 401, 'portalView'],
        [403, 412, 'japanShowcase'],
        [413, 422, 'fracture'],
        [423, 431, 'extended'],
        [449, 461, 'facet'],
      ])
    case 'frc':
      return byRange<FraTreatment>(n, [
        [1, 2, 'commanderBorderless'],
        [88, 103, 'commanderExtended'],
      ])
    case 'spg':
      return n >= 159 && n <= 168 ? 'specialGuests' : null
    case 'tfra':
      // パンチカードなど、フォイルのないトークンはコレクター・ブースターに入らない
      return c.finishes?.includes('foil') ? 'token' : null
  }
  return null
}
