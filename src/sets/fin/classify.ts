/**
 * Scryfall のプリント情報から FIN コレクターブースター用の「仕様」を判定する。
 * コレクターブースターに入らないプリント（スターターデッキ、統率者デッキ本体、
 * シリアル番号入り、誤植の別バージョンなど）は null を返して同梱データから外す。
 *
 * 番号範囲は Scryfall の FIN/FIC/FCA/TFIN と、Wizards の
 * 「Collecting Magic: The Gathering—FINAL FANTASY」の記事で確認した。
 */
export interface ScryfallLike {
  set: string
  collector_number: string
  rarity: string
  layout: string
  border_color?: string
  frame_effects?: string[]
  promo_types?: string[]
  full_art?: boolean
  variation?: boolean
}

export const FIN_TREATMENTS = {
  default: '通常',
  fullartLand: 'フルアート基本土地',
  cidAlt: 'シドの別アート',
  rendezvousAlt: '密会の別アート',
  extended: '拡張アート',
  borderlessLand: 'ボーダーレス 冒険土地',
  borderlessArtist: 'ボーダーレス FFアーティスト',
  borderlessWoodblock: 'ボーダーレス 浮世絵',
  borderlessCharacter: 'ボーダーレス キャラクター',
  commanderBorderless: 'ボーダーレス 統率者',
  surge: 'サージフォイル キャラクター',
  chocobo: 'カラフルチョコボ',
  throughTheAges: 'Through the Ages',
  token: 'トークン',
} as const

export type FinTreatment = keyof typeof FIN_TREATMENTS

function num(cn: string): number {
  const m = /^(\d+)/.exec(cn)
  return m ? Number(m[1]) : NaN
}

/** 番号に記号（† など）や meld の b 面がついたものは別カードとして扱わない */
function isPlainNumber(cn: string): boolean {
  return /^\d+$/.test(cn)
}

const ARTIST_EXTRA = new Set(['577']) // Y'shtola Rhul（FF アーティスト）は 577 にある

export function classifyFin(c: ScryfallLike): FinTreatment | null {
  const n = num(c.collector_number)
  const cn = c.collector_number
  const promo = c.promo_types ?? []

  switch (c.set) {
    case 'fin': {
      if (/^551[a-d]$/.test(cn)) return 'chocobo' // ネオンインクの4色
      if (cn === '551') return 'chocobo' // 黒チョコボ（日本語のみ）
      if (!isPlainNumber(cn)) return null
      if (n >= 1 && n <= 293) return 'default'
      if (n >= 294 && n <= 309) return 'fullartLand'
      if (n >= 310 && n <= 314) return 'borderlessLand'
      if ((n >= 315 && n <= 323) || ARTIST_EXTRA.has(cn)) return 'borderlessArtist'
      if (n >= 324 && n <= 373) return 'borderlessWoodblock'
      if (n >= 374 && n <= 406) return 'borderlessCharacter'
      if (n >= 407 && n <= 420) return 'cidAlt'
      if (n >= 421 && n <= 518) return 'extended'
      if (n >= 519 && n <= 550 && promo.includes('surgefoil')) return 'surge'
      return null
    }
    case 'fic': {
      if (!isPlainNumber(cn)) return null
      if (n >= 101 && n <= 193) return 'extended'
      if (n >= 194 && n <= 208) return 'commanderBorderless'
      if (n >= 209 && n <= 216) return 'surge'
      if (n >= 217 && n <= 219) return 'rendezvousAlt'
      return null
    }
    case 'fca': {
      if (!isPlainNumber(cn)) return null
      return 'throughTheAges'
    }
    case 'tfin': {
      // 1〜24 が通常のトークン（25 以降はサージフォイル版・パンチカード）
      if (isPlainNumber(cn) && n >= 1 && n <= 24) return 'token'
      return null
    }
  }
  return null
}

/** データ取得スクリプト用 */
export const sources = ['fin', 'fic', 'fca', 'tfin']
export const classify = classifyFin
