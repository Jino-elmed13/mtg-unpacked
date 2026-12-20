import { useSyncExternalStore } from 'react'

const STORAGE_KEY = 'mtg-unpacked:v1:settings'

export interface Settings {
  /** カード画像・カード名の言語 */
  lang: 'ja' | 'en'
  /** 当たりカードで端末を振動させる */
  vibrate: boolean
  /** 効果音を鳴らす */
  sound: boolean
  /** 端末の傾きでフォイルの光を動かす */
  tilt: boolean
  /** ホームで最後に選んだパック（"<セット>/<パック>"） */
  lastPack?: string
}

const defaults: Settings = { lang: 'ja', vibrate: true, sound: true, tilt: false }

function load(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? { ...defaults, ...(JSON.parse(raw) as Partial<Settings>) } : defaults
  } catch {
    return defaults
  }
}

let state = typeof localStorage === 'undefined' ? defaults : load()
const listeners = new Set<() => void>()

export const settings = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  update(patch: Partial<Settings>) {
    state = { ...state, ...patch }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // 保存できなくても動作は続ける
    }
    listeners.forEach((l) => l())
  },
}

export function useSettings(): Settings {
  return useSyncExternalStore(settings.subscribe, settings.get, settings.get)
}
