/**
 * 画面全体の演出（紙吹雪・光の粒・フラッシュ・画面の揺れ）。
 * React の外で、body に置いた1枚の canvas と div に描く。
 */

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  vr: number
  size: number
  color: string
  life: number
  maxLife: number
  shape: 'rect' | 'spark' | 'coin'
  gravity: number
  drag: number
}

let canvas: HTMLCanvasElement | null = null
let g: CanvasRenderingContext2D | null = null
let particles: Particle[] = []
let frame = 0
let lastT = 0

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

function ensureCanvas() {
  if (canvas) return
  canvas = document.createElement('canvas')
  canvas.className = 'fx-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.appendChild(canvas)
  g = canvas.getContext('2d')
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas!.width = window.innerWidth * dpr
    canvas!.height = window.innerHeight * dpr
    g?.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  resize()
  window.addEventListener('resize', resize)
}

function loop(t: number) {
  const dt = Math.min(0.05, (t - (lastT || t)) / 1000)
  lastT = t
  if (!g || !canvas) return
  g.clearRect(0, 0, window.innerWidth, window.innerHeight)
  particles = particles.filter((p) => (p.life += dt) < p.maxLife)
  for (const p of particles) {
    p.vx *= 1 - p.drag * dt
    p.vy = p.vy * (1 - p.drag * dt) + p.gravity * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.rot += p.vr * dt
    const fade = Math.min(1, (p.maxLife - p.life) / 0.4)
    g.save()
    g.globalAlpha = fade
    g.translate(p.x, p.y)
    g.rotate(p.rot)
    if (p.shape === 'rect') {
      // くるくる回る紙吹雪（縦方向を潰して裏返りを表現）
      g.scale(1, Math.cos(p.rot * 3))
      g.fillStyle = p.color
      g.fillRect(-p.size / 2, -p.size / 3, p.size, (p.size * 2) / 3)
    } else if (p.shape === 'coin') {
      g.scale(Math.cos(p.rot * 2), 1)
      g.fillStyle = '#f5c851'
      g.beginPath()
      g.arc(0, 0, p.size, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#fff3b0'
      g.beginPath()
      g.arc(-p.size * 0.25, -p.size * 0.25, p.size * 0.35, 0, Math.PI * 2)
      g.fill()
    } else {
      g.globalCompositeOperation = 'lighter'
      const r = p.size * (1 - p.life / p.maxLife / 2)
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, r * 2.5)
      grad.addColorStop(0, '#ffffff')
      grad.addColorStop(0.25, p.color)
      grad.addColorStop(1, 'transparent')
      g.fillStyle = grad
      g.beginPath()
      g.arc(0, 0, r * 2.5, 0, Math.PI * 2)
      g.fill()
    }
    g.restore()
  }
  frame = particles.length ? requestAnimationFrame(loop) : 0
  if (!frame) {
    lastT = 0
    g.clearRect(0, 0, window.innerWidth, window.innerHeight)
  }
}

function spawn(list: Particle[]) {
  ensureCanvas()
  particles.push(...list)
  if (!frame) frame = requestAnimationFrame(loop)
}

const rand = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]

export const PALETTE = {
  gold: ['#f5c851', '#ffe08a', '#fff6cf', '#e0a82e'],
  mythic: ['#ff8a3d', '#ffb36b', '#ffd27a', '#ff5d3d'],
  rainbow: ['#ff5dd2', '#6fd3ff', '#f5c851', '#b48cff', '#4cf0a0', '#ff8a3d'],
  white: ['#ffffff', '#dfe8ff'],
}

export interface Point {
  x: number
  y: number
}

/** 中心から放射状に飛び散る光の粒 */
export function sparks(at: Point, colors: string[], count = 30, speed = 520) {
  const n = reduced() ? Math.ceil(count / 4) : count
  spawn(
    Array.from({ length: n }, () => {
      const a = rand(0, Math.PI * 2)
      const v = rand(0.3, 1) * speed
      return {
        x: at.x,
        y: at.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        rot: 0,
        vr: 0,
        size: rand(2, 5),
        color: pick(colors),
        life: 0,
        maxLife: rand(0.5, 1.1),
        shape: 'spark' as const,
        gravity: 260,
        drag: 2.2,
      }
    }),
  )
}

/** 紙吹雪。from: 'top' なら画面上から降らせ、Point なら上方向に打ち上げる */
export function confetti(colors: string[], count = 120, from: 'top' | Point = 'top') {
  const n = reduced() ? Math.ceil(count / 5) : count
  const w = window.innerWidth
  spawn(
    Array.from({ length: n }, () => {
      const top = from === 'top'
      const a = rand(-Math.PI * 0.85, -Math.PI * 0.15)
      const v = rand(450, 1100)
      return {
        x: top ? rand(0, w) : (from as Point).x,
        y: top ? rand(-80, -10) : (from as Point).y,
        vx: top ? rand(-60, 60) : Math.cos(a) * v,
        vy: top ? rand(80, 260) : Math.sin(a) * v,
        rot: rand(0, Math.PI * 2),
        vr: rand(-8, 8),
        size: rand(7, 13),
        color: pick(colors),
        life: 0,
        maxLife: rand(2.2, 3.6),
        shape: 'rect' as const,
        gravity: top ? 120 : 900,
        drag: top ? 0.6 : 1.4,
      }
    }),
  )
}

/** コインが降る（高額カード・収支プラス） */
export function coins(count = 30) {
  const n = reduced() ? Math.ceil(count / 4) : count
  const w = window.innerWidth
  spawn(
    Array.from({ length: n }, () => ({
      x: rand(0, w),
      y: rand(-120, -10),
      vx: rand(-30, 30),
      vy: rand(150, 380),
      rot: rand(0, Math.PI * 2),
      vr: rand(-6, 6),
      size: rand(7, 11),
      color: '#f5c851',
      life: 0,
      maxLife: rand(1.8, 2.8),
      shape: 'coin' as const,
      gravity: 700,
      drag: 0.4,
    })),
  )
}

/** 画面全体を一瞬光らせる */
export function flash(color = '#ffffff', strength = 0.85, ms = 450) {
  if (reduced()) strength *= 0.4
  const el = document.createElement('div')
  el.className = 'fx-flash'
  el.style.background = color
  el.style.setProperty('--strength', String(strength))
  el.style.animationDuration = `${ms}ms`
  document.body.appendChild(el)
  window.setTimeout(() => el.remove(), ms + 50)
}

/** 画面を揺らす（強さ 1〜3） */
export function shake(level: 1 | 2 | 3 = 1) {
  if (reduced()) return
  const root = document.getElementById('root')
  if (!root) return
  root.classList.remove('fx-shake-1', 'fx-shake-2', 'fx-shake-3')
  void root.offsetWidth // アニメーションを最初からやり直す
  root.classList.add(`fx-shake-${level}`)
  window.setTimeout(() => root.classList.remove(`fx-shake-${level}`), 650)
}

/** Android の振動。iOS Safari は未対応なので何もしない */
export function buzz(pattern: number | number[], enabled: boolean) {
  if (enabled) navigator.vibrate?.(pattern)
}

export const centerOf = (el: Element | null): Point => {
  if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 2 }
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}
