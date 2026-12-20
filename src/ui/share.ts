import { isSpecialFoil } from '../core/finish'
import { displayName, imageUrl } from '../core/images'
import { formatUsd, pullValue } from '../core/prices'
import type { Pull } from '../core/types'

export interface ShareInput {
  /** 1行目（例: 'FINAL FANTASY コレクター・ブースター'） */
  title: string
  /** 2行目（例: '1パック開封' / '1ボックス（12パック）開封'） */
  subtitle: string
  value: number
  cost: number
  /** 見せたいカード（先頭6枚を使う） */
  pulls: Pull[]
  lang: 'ja' | 'en'
}

const W = 1080
const H = 1350
const FONT = `system-ui, -apple-system, 'Hiragino Sans', 'Noto Sans JP', sans-serif`

/**
 * カード画像は CORS 付きで取り直す。
 * Service Worker が <img> 用に保存した（CORS なしの）レスポンスを使い回さないよう、クエリを付けて別の URL にする。
 */
async function loadImage(url: string): Promise<ImageBitmap | null> {
  try {
    const res = await fetch(`${url}?share=1`, { mode: 'cors' })
    if (!res.ok) return null
    return await createImageBitmap(await res.blob())
  } catch {
    return null
  }
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
}

export async function renderShareImage(o: ShareInput): Promise<Blob> {
  const cards = o.pulls.slice(0, 6)
  const images = await Promise.all(cards.map((p) => loadImage(imageUrl(p.card, { lang: o.lang, size: 'normal' }))))

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')!

  // 背景
  const bg = g.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#0b1020')
  bg.addColorStop(1, '#22164a')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)
  const glow = g.createRadialGradient(W / 2, 260, 0, W / 2, 260, 700)
  glow.addColorStop(0, 'rgba(111, 211, 255, 0.25)')
  glow.addColorStop(1, 'transparent')
  g.fillStyle = glow
  g.fillRect(0, 0, W, H)

  // 見出し
  g.textAlign = 'center'
  g.fillStyle = '#9aa5c4'
  g.font = `700 30px ${FONT}`
  g.fillText('MTG Unpacked', W / 2, 70)
  g.fillStyle = '#eef2ff'
  g.font = `800 44px ${FONT}`
  g.fillText(o.title, W / 2, 130, W - 80)
  g.fillStyle = '#9aa5c4'
  g.font = `600 32px ${FONT}`
  g.fillText(o.subtitle, W / 2, 178, W - 80)

  // 合計額と収支
  const diff = o.value - o.cost
  const win = diff >= 0
  g.font = `900 96px ${FONT}`
  const valueGrad = g.createLinearGradient(W / 2 - 250, 0, W / 2 + 250, 0)
  valueGrad.addColorStop(0, win ? '#ffe08a' : '#eef2ff')
  valueGrad.addColorStop(1, win ? '#f5c851' : '#c9d2ee')
  g.fillStyle = valueGrad
  g.fillText(formatUsd(o.value), W / 2, 286)
  g.font = `800 38px ${FONT}`
  g.fillStyle = win ? '#4cf0a0' : '#ff5d6c'
  g.fillText(`定価 ${formatUsd(o.cost)} → ${formatUsd(diff, { sign: true })}${win ? '  WIN!' : ''}`, W / 2, 344)

  // カード（3列 × 2段）
  const cw = 300
  const ch = Math.round((cw * 88) / 63)
  const gap = 30
  const left = (W - (cw * 3 + gap * 2)) / 2
  const top = 384
  cards.forEach((p, i) => {
    const x = left + (i % 3) * (cw + gap)
    const y = top + Math.floor(i / 3) * (ch + gap)
    const r = 16
    g.save()
    g.shadowColor = 'rgba(0,0,0,0.5)'
    g.shadowBlur = 24
    g.shadowOffsetY = 8
    roundRect(g, x, y, cw, ch, r)
    g.fillStyle = '#1b2240'
    g.fill()
    g.restore()

    g.save()
    roundRect(g, x, y, cw, ch, r)
    g.clip()
    const img = images[i]
    if (img) g.drawImage(img, x, y, cw, ch)
    else {
      g.fillStyle = '#eef2ff'
      g.font = `700 26px ${FONT}`
      g.textAlign = 'left'
      g.fillText(displayName(p.card, o.lang), x + 20, y + 50, cw - 40)
      g.textAlign = 'center'
    }
    if (p.finish !== 'nonfoil') {
      // フォイルの光沢
      const sheen = g.createLinearGradient(x, y, x + cw, y + ch)
      sheen.addColorStop(0.2, 'rgba(255,255,255,0)')
      sheen.addColorStop(0.45, 'rgba(255,120,200,0.25)')
      sheen.addColorStop(0.55, 'rgba(120,230,255,0.25)')
      sheen.addColorStop(0.7, 'rgba(255,255,255,0)')
      g.globalCompositeOperation = 'screen'
      g.fillStyle = sheen
      g.fillRect(x, y, cw, ch)
      g.globalCompositeOperation = 'source-over'
    }
    g.restore()

    if (isSpecialFoil(p.finish)) {
      const rb = g.createLinearGradient(x, y, x + cw, y + ch)
      ;['#ff5dd2', '#6fd3ff', '#f5c851', '#b48cff'].forEach((c, k) => rb.addColorStop(k / 3, c))
      g.lineWidth = 6
      g.strokeStyle = rb
      roundRect(g, x, y, cw, ch, r)
      g.stroke()
    }

    // 価格タグ
    const usd = pullValue(p)
    if (usd > 0) {
      const label = formatUsd(usd)
      g.font = `800 28px ${FONT}`
      const tw = g.measureText(label).width + 28
      roundRect(g, x + cw / 2 - tw / 2, y + ch - 56, tw, 42, 21)
      g.fillStyle = 'rgba(8, 10, 22, 0.82)'
      g.fill()
      g.fillStyle = usd >= 20 ? '#f5c851' : '#eef2ff'
      g.fillText(label, x + cw / 2, y + ch - 25)
    }
  })

  g.fillStyle = '#6b7596'
  g.font = `500 22px ${FONT}`
  g.fillText('非公式ファンコンテンツ ・ 価格は参考値（USD） ・ 画像: Scryfall', W / 2, H - 36)

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('画像を作れませんでした'))), 'image/png'),
  )
}
