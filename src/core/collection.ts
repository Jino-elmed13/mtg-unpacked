import { useSyncExternalStore } from 'react'
import { FINISHES } from './finish'
import { pullValue } from './prices'
import type { Finish, Pull } from './types'

const STORAGE_KEY = 'mtg-unpacked:v1:collection'

/** 殿堂入りに残す当たりの件数 */
export const HOF_SIZE = 30

export interface HofEntry {
  cardId: string
  finish: Finish
  /** 引いた時点の参考価格（USD） */
  usd: number
  /** 引いた日時（epoch ms） */
  at: number
  /** 開けたパックの ID（殿堂はパックごとに HOF_SIZE 件まで残す。古いデータにはない） */
  pack?: string
}

export interface CollectionData {
  version: 1
  /** `${cardId}:${finish}` → 枚数 */
  owned: Record<string, number>
  /** パック ID → 開封数 */
  packsOpened: Record<string, number>
  /** パック ID → ボックス開封を最後まで終えた数 */
  boxesOpened?: Record<string, number>
  /** パック ID → 1パックの最高額（USD） */
  bestPack?: Record<string, number>
  /** 高額カードの記録（価格の高い順、HOF_SIZE 件まで） */
  hof?: HofEntry[]
  /** 実績 ID → 解除日時（epoch ms） */
  achievements?: Record<string, number>
}

export interface AddPackResult {
  /** 追加前に持っていなかったカード ID */
  fresh: Set<string>
  before: CollectionData
  after: CollectionData
}

const empty = (): CollectionData => ({ version: 1, owned: {}, packsOpened: {} })

export const ownedKey = (cardId: string, finish: Finish) => `${cardId}:${finish}`

const isObj = (v: unknown): v is Record<string, number> => typeof v === 'object' && v !== null && !Array.isArray(v)

function parse(raw: string | null): CollectionData {
  if (!raw) return empty()
  try {
    const d = JSON.parse(raw) as Partial<CollectionData>
    if (d.version !== 1 || !isObj(d.owned) || !isObj(d.packsOpened)) return empty()
    return {
      version: 1,
      owned: { ...d.owned },
      packsOpened: { ...d.packsOpened },
      boxesOpened: isObj(d.boxesOpened) ? { ...d.boxesOpened } : {},
      bestPack: isObj(d.bestPack) ? { ...d.bestPack } : {},
      hof: Array.isArray(d.hof) ? d.hof.filter((h) => h && typeof h.cardId === 'string' && typeof h.usd === 'number') : [],
      achievements: isObj(d.achievements) ? { ...d.achievements } : {},
    }
  } catch {
    return empty()
  }
}

let state: CollectionData = parse(typeof localStorage === 'undefined' ? null : localStorage.getItem(STORAGE_KEY))
const listeners = new Set<() => void>()

function commit(next: CollectionData) {
  state = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // 容量超過・プライベートモード・テスト環境など。メモリ上の状態だけ更新する
  }
  listeners.forEach((l) => l())
}

const byValue = (a: HofEntry, b: HofEntry) => b.usd - a.usd || a.at - b.at

/** 殿堂に今回の当たりを入れ、そのパックの中で価格の高い順に HOF_SIZE 件まで残す（ほかのパックの記録はそのまま） */
export function mergeHof(hof: HofEntry[], pulls: Pull[], at: number, pack?: string): HofEntry[] {
  const added: HofEntry[] = pulls
    .map((p) => ({ cardId: p.card.id, finish: p.finish, usd: pullValue(p), at, pack }))
    .filter((h) => h.usd > 0)
  const same = [...hof.filter((h) => h.pack === pack), ...added].sort(byValue).slice(0, HOF_SIZE)
  return [...hof.filter((h) => h.pack !== pack), ...same].sort(byValue)
}

export const collection = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  /** そのカードをどの仕上げでも1枚以上持っているか */
  hasCard(cardId: string, data: CollectionData = state) {
    return FINISHES.some((f) => (data.owned[ownedKey(cardId, f)] ?? 0) > 0)
  },
  count(cardId: string, finish: Finish, data: CollectionData = state) {
    return data.owned[ownedKey(cardId, finish)] ?? 0
  },
  /** 開封結果を追加する。新しく手に入れたカードと、追加前後のデータを返す */
  addPack(packId: string, pulls: Pull[], now = Date.now()): AddPackResult {
    const before = state
    const owned = { ...state.owned }
    const fresh = new Set<string>()
    for (const p of pulls) {
      if (!collection.hasCard(p.card.id, before)) fresh.add(p.card.id)
      const k = ownedKey(p.card.id, p.finish)
      owned[k] = (owned[k] ?? 0) + 1
    }
    const value = pulls.reduce((s, p) => s + pullValue(p), 0)
    const best = state.bestPack?.[packId] ?? 0
    commit({
      ...state,
      owned,
      packsOpened: { ...state.packsOpened, [packId]: (state.packsOpened[packId] ?? 0) + 1 },
      bestPack: { ...state.bestPack, [packId]: Math.max(best, value) },
      hof: mergeHof(state.hof ?? [], pulls, now, packId),
    })
    return { fresh, before, after: state }
  },
  /** ボックス（12パック）を最後まで開けたことを記録する */
  recordBox(packId: string) {
    commit({ ...state, boxesOpened: { ...state.boxesOpened, [packId]: (state.boxesOpened?.[packId] ?? 0) + 1 } })
  },
  /** 実績を解除する。今回はじめて解除されたものだけを返す */
  unlock(ids: string[], now = Date.now()): string[] {
    const have = state.achievements ?? {}
    const added = [...new Set(ids)].filter((id) => !(id in have))
    if (added.length) commit({ ...state, achievements: { ...have, ...Object.fromEntries(added.map((id) => [id, now])) } })
    return added
  },
  reset() {
    commit(empty())
  },
  exportJson(): string {
    return JSON.stringify(state)
  },
  importJson(raw: string): boolean {
    const d = parse(raw)
    const ok = Object.keys(d.owned).length > 0 || Object.keys(d.packsOpened).length > 0
    if (ok) commit(d)
    return ok
  },
}

export function useCollection(): CollectionData {
  return useSyncExternalStore(collection.subscribe, collection.get, collection.get)
}
