/**
 * 端末の傾き（ジャイロ）でフォイルの光を動かす。
 * ルート要素に --tilt-x / --tilt-y / --tilt-hue を書き込み、CSS 側で既定値として使う。
 * iOS では DeviceOrientationEvent.requestPermission() をタップ操作の中で呼ぶ必要がある。
 */

type PermissionFn = () => Promise<'granted' | 'denied'>

const permissionFn = (): PermissionFn | undefined =>
  typeof DeviceOrientationEvent !== 'undefined'
    ? (DeviceOrientationEvent as unknown as { requestPermission?: PermissionFn }).requestPermission
    : undefined

export const tiltSupported = () => typeof window !== 'undefined' && 'DeviceOrientationEvent' in window

/** 許可ダイアログが必要な環境か（iOS Safari） */
export const tiltNeedsPermission = () => typeof permissionFn() === 'function'

/** タップ操作の中で呼ぶ。許可されたら true */
export async function requestTiltPermission(): Promise<boolean> {
  const fn = permissionFn()
  if (!fn) return tiltSupported()
  try {
    return (await fn.call(DeviceOrientationEvent)) === 'granted'
  } catch {
    return false
  }
}

const clamp = (v: number) => Math.max(0, Math.min(1, v))

/** 傾きの監視を始める。戻り値で止める */
export function startTilt(): () => void {
  const root = document.documentElement.style
  let base: { beta: number; gamma: number } | null = null
  let frame = 0
  let last = { x: 0.5, y: 0.5 }

  const onOrient = (e: DeviceOrientationEvent) => {
    if (e.beta == null || e.gamma == null) return
    // 最初の姿勢を基準にして、そこからの傾きを使う（持ち方に左右されないように）
    base ??= { beta: e.beta, gamma: e.gamma }
    // 基準をゆっくり今の姿勢に寄せる（持ち替えに追従する）
    base.beta += (e.beta - base.beta) * 0.01
    base.gamma += (e.gamma - base.gamma) * 0.01
    last = { x: clamp(0.5 + (e.gamma - base.gamma) / 40), y: clamp(0.5 + (e.beta - base.beta) / 40) }
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        root.setProperty('--tilt-x', `${(last.x * 100).toFixed(1)}%`)
        root.setProperty('--tilt-y', `${(last.y * 100).toFixed(1)}%`)
        root.setProperty('--tilt-hue', `${((last.x - 0.5) * 160 + (last.y - 0.5) * 80).toFixed(1)}deg`)
      })
  }

  window.addEventListener('deviceorientation', onOrient)
  return () => {
    window.removeEventListener('deviceorientation', onOrient)
    cancelAnimationFrame(frame)
    root.removeProperty('--tilt-x')
    root.removeProperty('--tilt-y')
    root.removeProperty('--tilt-hue')
  }
}
