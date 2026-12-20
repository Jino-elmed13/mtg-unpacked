import type { Finish } from './types.ts'

/** 仕上げの一覧（表示・集計の順） */
export const FINISHES: Finish[] = ['nonfoil', 'foil', 'surge', 'galaxy', 'fracture', 'silverscroll', 'facet', 'singularity']

export const FINISH_LABEL: Record<Finish, string> = {
  nonfoil: '通常',
  foil: 'フォイル',
  surge: 'サージ・フォイル',
  galaxy: 'ギャラクシー・フォイル',
  fracture: 'フラクチャー・フォイル',
  silverscroll: 'シルバースクロール・フォイル',
  facet: 'ファセット・フォイル',
  singularity: 'シンギュラリティ・フォイル',
}

/** Scryfall の promo_types → 特殊フォイル */
export const PROMO_FINISH: Record<string, Finish> = {
  surgefoil: 'surge',
  galaxyfoil: 'galaxy',
  fracturefoil: 'fracture',
  silverscroll: 'silverscroll',
  silverscrollfoil: 'silverscroll',
  facetfoil: 'facet',
  singularityfoil: 'singularity',
}

export const isFoil = (f: Finish) => f !== 'nonfoil'

/** 通常のフォイル以外の特別なフォイル */
export const isSpecialFoil = (f: Finish) => f !== 'nonfoil' && f !== 'foil'

/** 1% 未満しか出ない、特に珍しいフォイル */
export const isUltraFoil = (f: Finish) => f === 'singularity' || f === 'facet'
