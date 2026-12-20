import type { SetDefinition } from '../core/types'
import { ecl } from './ecl'
import { eoe } from './eoe'
import { fin } from './fin'
import { fra } from './fra'
import { sos } from './sos'

/** 遊べるセットの一覧（新しい順）。新しいセットはここに追加する */
export const SETS: SetDefinition[] = [fra, sos, ecl, eoe, fin]

export function getSet(code: string): SetDefinition | undefined {
  return SETS.find((s) => s.code === code)
}
