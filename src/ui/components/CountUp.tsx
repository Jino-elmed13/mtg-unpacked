import { useEffect, useRef, useState } from 'react'

/**
 * 数値を from から to まで数え上げる。
 * onStep は表示が一定量進むたびに呼ばれる（効果音のカチカチ用）。
 */
export function useCountUp(
  to: number,
  { from = 0, duration = 900, delay = 0, onStep, onDone }: { from?: number; duration?: number; delay?: number; onStep?: (p: number) => void; onDone?: () => void } = {},
): number {
  const [value, setValue] = useState(from)
  const cb = useRef({ onStep, onDone })
  useEffect(() => {
    cb.current = { onStep, onDone }
  })

  useEffect(() => {
    let raf = 0
    let start = 0
    let lastStep = -1
    const timer = window.setTimeout(() => {
      const tick = (t: number) => {
        start ||= t
        const p = Math.min(1, (t - start) / duration)
        // 最後に向かってゆっくりになる
        const eased = 1 - (1 - p) ** 3
        setValue(from + (to - from) * eased)
        const step = Math.floor(eased * 14)
        if (step !== lastStep && p < 1) {
          lastStep = step
          cb.current.onStep?.(eased)
        }
        if (p < 1) raf = requestAnimationFrame(tick)
        else cb.current.onDone?.()
      }
      raf = requestAnimationFrame(tick)
    }, delay)
    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(raf)
    }
  }, [to, from, duration, delay])

  return value
}

/** 金額によってカウントアップの長さを変える（高いほど長く溜める） */
export const countDuration = (usd: number) => Math.min(2200, 450 + Math.log10(1 + usd) * 650)
