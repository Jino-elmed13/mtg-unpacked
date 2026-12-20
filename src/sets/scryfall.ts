/**
 * セットごとの classify.ts（Scryfall のプリント → 仕様）で共通に使う型と関数。
 * scripts/fetch-scryfall.ts から Node で直接読み込むので、実行時の import は拡張子付きで書く。
 */
export interface ScryfallLike {
  set: string
  collector_number: string
  rarity: string
  layout: string
  lang?: string
  finishes?: string[]
  border_color?: string
  frame_effects?: string[]
  promo_types?: string[]
  full_art?: boolean
  variation?: boolean
}

/** コレクター番号の数字部分 */
export function num(cn: string): number {
  const m = /^(\d+)/.exec(cn)
  return m ? Number(m[1]) : NaN
}

/** 番号に記号（† ★ など）や a/b が付いていない、ふつうの番号か */
export const isPlainNumber = (cn: string) => /^\d+$/.test(cn)

/** [from, to, 仕様] の表から番号に合う仕様を探す */
export function byRange<T extends string>(n: number, table: [number, number, T][]): T | null {
  for (const [a, b, t] of table) if (n >= a && n <= b) return t
  return null
}

/** セットの classify.ts が公開するもの */
export interface SetSource {
  /** Scryfall のセットコード */
  sources: string[]
  /** コレクター・ブースターに入らないプリントは null */
  classify: (c: ScryfallLike) => string | null
}
