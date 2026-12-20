import { useSyncExternalStore } from 'react'
import type { Finish, Pull } from './types'

const STORAGE_KEY = 'mtg-unpacked:v1:collection'

export interface CollectionData {
  version: 1
  /** `${cardId}:${finish}` → 枚数 */
  owned: Record<string, number>
  /** パック ID → 開封数 */
  packsOpened: Record<string, number>
}

const empty = (): CollectionData => ({ version: 1, owned: {}, packsOpened: {} })

export const ownedKey = (cardId: string, finish: Finish) => `${cardId}:${finish}`

function parse(raw: string | null): CollectionData {
  if (!raw) return empty()
  try {
    const d = JSON.parse(raw) as Partial<CollectionData>
    if (d.version !== 1 || typeof d.owned !== 'object' || typeof d.packsOpened !== 'object') return empty()
    return { version: 1, owned: { ...d.owned }, packsOpened: { ...d.packsOpened } }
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
    // 容量超過・プライベートモードなど。メモリ上の状態だけ更新する
  }
  listeners.forEach((l) => l())
}

export const collection = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  /** そのカードをどの仕上げでも1枚以上持っているか */
  hasCard(cardId: string, data: CollectionData = state) {
    return (['nonfoil', 'foil', 'surge'] as Finish[]).some((f) => (data.owned[ownedKey(cardId, f)] ?? 0) > 0)
  },
  count(cardId: string, finish: Finish, data: CollectionData = state) {
    return data.owned[ownedKey(cardId, finish)] ?? 0
  },
  /** 開封結果を追加し、追加前に持っていなかったカード ID を返す */
  addPack(packId: string, pulls: Pull[]): Set<string> {
    const owned = { ...state.owned }
    const fresh = new Set<string>()
    for (const p of pulls) {
      if (!collection.hasCard(p.card.id) && !fresh.has(p.card.id)) fresh.add(p.card.id)
      const k = ownedKey(p.card.id, p.finish)
      owned[k] = (owned[k] ?? 0) + 1
    }
    commit({
      ...state,
      owned,
      packsOpened: { ...state.packsOpened, [packId]: (state.packsOpened[packId] ?? 0) + 1 },
    })
    return fresh
  },
  reset() {
    commit(empty())
  },
  exportJson(): string {
    return JSON.stringify(state)
  },
  importJson(raw: string): boolean {
    const d = parse(raw)
    const ok = d !== null && (Object.keys(d.owned).length > 0 || Object.keys(d.packsOpened).length > 0)
    if (ok) commit(d)
    return ok
  },
}

export function useCollection(): CollectionData {
  return useSyncExternalStore(collection.subscribe, collection.get, collection.get)
}
