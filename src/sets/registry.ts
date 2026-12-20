import type { SetDefinition } from '../core/types'
import { fin } from './fin'

/** 遊べるセットの一覧。新しいセットはここに追加する */
export const SETS: SetDefinition[] = [fin]

export function getSet(code: string): SetDefinition | undefined {
  return SETS.find((s) => s.code === code)
}
