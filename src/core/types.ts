export type Rarity = 'common' | 'uncommon' | 'rare' | 'mythic'
/**
 * 仕上げ。surge 以降は特殊フォイル（セットごとに違う。Scryfall では別のプリントとして扱われる）
 */
export type Finish = 'nonfoil' | 'foil' | 'surge' | 'galaxy' | 'fracture' | 'silverscroll' | 'facet' | 'singularity'

/** 1枚のプリント（同梱データの1行） */
export interface Card {
  /** `${set}-${collectorNumber}`。コレクション保存のキー */
  id: string
  set: string
  cn: string
  name: string
  nameJa?: string
  rarity: Rarity
  /** 色。'W','U','B','R','G' の連結（無色は ''） */
  colors: string
  typeLine: string
  /** セットごとに定義される仕様キー（例: 'default', 'extended', 'surge'） */
  treatment: string
  /** そのプリントが存在する仕上げ */
  finishes: Finish[]
  /** Scryfall のカード ID（英語版）。画像 URL の組み立てに使う */
  sid: string
  /** Scryfall のカード ID（日本語版）。ない場合は英語版画像を使う */
  sidJa?: string
  /** 裏面画像があるか（変身・両面カード） */
  dfc?: boolean
  /** 市場価格（USD、データ取得時点）。n: 非フォイル、f: フォイル/サージフォイル */
  usd?: { n?: number; f?: number }
}

/** スロットの1つの抽選結果候補 */
export interface Outcome {
  /** 重み（％で書いておくと読みやすい。合計が100でなくてもよい） */
  weight: number
  /** 候補カードのプール名（セット定義の pools のキー） */
  pool: string
  finish: Finish
  /** 図鑑・演出で使う短い説明（例: 'サージフォイル キャラクター'） */
  label?: string
}

export interface Slot {
  /** 表示用の名前 */
  name: string
  outcomes: Outcome[]
  /** 同じ group を持つスロット間でフォイル（通常フォイル・特殊フォイル）を最大何枚まで許すか */
  group?: string
  /** めくる順（小さいほど先に出る） */
  order: number
}

export interface SlotGroupRule {
  maxFoil: number
}

export interface PackDefinition {
  id: string
  name: string
  /** パック画像（public/ からの相対パス）。ない場合は CSS で描いたパックを表示する */
  image?: string
  /** 1パックの定価（USD）。収支の計算に使う */
  priceUsd: number
  /** 1ボックスのパック数 */
  boxSize: number
  slots: Slot[]
  groups?: Record<string, SlotGroupRule>
}

export interface Pull {
  card: Card
  finish: Finish
  slotName: string
  label?: string
  order: number
}

export interface TreatmentInfo {
  key: string
  label: string
  /** 図鑑の並び順 */
  sort: number
}

export interface SetDefinition {
  code: string
  /** カードを含む Scryfall のセットコード（図鑑の並び順。例: ['fin', 'fic', 'fca', 'tfin']） */
  sources: string[]
  /** 価格データを取得した日（YYYY-MM-DD） */
  pricesAsOf?: string
  name: string
  nameJa: string
  releasedAt: string
  cards: Card[]
  pools: Record<string, (c: Card) => boolean>
  packs: PackDefinition[]
  treatments: TreatmentInfo[]
}
