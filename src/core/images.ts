import type { Card } from './types'

export type ImageSize = 'small' | 'normal' | 'large'

/** Scryfall の画像 CDN の URL を組み立てる */
export function imageUrl(card: Card, opts: { lang: 'ja' | 'en'; size?: ImageSize; back?: boolean }): string {
  const id = opts.lang === 'ja' && card.sidJa ? card.sidJa : card.sid
  const size = opts.size ?? 'normal'
  const face = opts.back ? 'back' : 'front'
  return `https://cards.scryfall.io/${size}/${face}/${id[0]}/${id[1]}/${id}.jpg`
}

export function displayName(card: Card, lang: 'ja' | 'en'): string {
  return lang === 'ja' && card.nameJa ? card.nameJa : card.name
}

export function scryfallUrl(card: Card): string {
  return `https://scryfall.com/card/${card.set}/${encodeURIComponent(card.cn)}`
}

/** 次に表示するカード画像を先読みする */
export function preload(urls: string[]) {
  for (const u of urls) {
    const img = new Image()
    img.decoding = 'async'
    img.src = u
  }
}
