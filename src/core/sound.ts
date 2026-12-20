import { settings } from './settings'

/**
 * 効果音。音源ファイルは使わず Web Audio で合成する。
 * iOS では最初のタップ（unlockAudio）まで AudioContext を鳴らせない。
 * マナーモードの iPhone では Web Audio の音は鳴らない。
 */

let ctx: AudioContext | null = null
let master: GainNode | null = null
let noiseBuf: AudioBuffer | null = null

function audio(): { ac: AudioContext; out: GainNode } | null {
  if (!settings.get().sound) return null
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  if (!ctx) {
    ctx = new AC()
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.ratio.value = 6
    master = ctx.createGain()
    master.gain.value = 0.55
    master.connect(comp).connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return { ac: ctx, out: master! }
}

/** ユーザー操作の中で呼ぶと、以降の効果音が鳴るようになる */
export function unlockAudio() {
  const a = audio()
  if (!a) return
  // 無音を一瞬鳴らして iOS のロックを解除する
  const g = a.ac.createGain()
  g.gain.value = 0
  const o = a.ac.createOscillator()
  o.connect(g).connect(a.out)
  o.start()
  o.stop(a.ac.currentTime + 0.01)
}

function noise(ac: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ac.sampleRate) return noiseBuf
  const len = ac.sampleRate
  noiseBuf = ac.createBuffer(1, len, ac.sampleRate)
  const d = noiseBuf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
  return noiseBuf
}

interface ToneOpts {
  type?: OscillatorType
  gain?: number
  attack?: number
  /** 周波数をこの値まで滑らせる */
  slideTo?: number
  detune?: number
}

function tone(a: { ac: AudioContext; out: AudioNode }, freq: number, at: number, dur: number, o: ToneOpts = {}) {
  const t = a.ac.currentTime + at
  const osc = a.ac.createOscillator()
  const g = a.ac.createGain()
  osc.type = o.type ?? 'sine'
  osc.frequency.setValueAtTime(freq, t)
  if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(o.slideTo, t + dur)
  if (o.detune) osc.detune.value = o.detune
  const peak = o.gain ?? 0.3
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + (o.attack ?? 0.005))
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g).connect(a.out)
  osc.start(t)
  osc.stop(t + dur + 0.05)
}

function hiss(
  a: { ac: AudioContext; out: AudioNode },
  at: number,
  dur: number,
  o: { freq: number; freqTo?: number; q?: number; gain?: number; type?: BiquadFilterType },
) {
  const t = a.ac.currentTime + at
  const src = a.ac.createBufferSource()
  src.buffer = noise(a.ac)
  src.loop = true
  const f = a.ac.createBiquadFilter()
  f.type = o.type ?? 'bandpass'
  f.Q.value = o.q ?? 1
  f.frequency.setValueAtTime(o.freq, t)
  if (o.freqTo) f.frequency.exponentialRampToValueAtTime(o.freqTo, t + dur)
  const g = a.ac.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(o.gain ?? 0.3, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(f).connect(g).connect(a.out)
  src.start(t, Math.random() * 0.5)
  src.stop(t + dur + 0.05)
}

const NOTE = (semitonesFromA4: number) => 440 * 2 ** (semitonesFromA4 / 12)

export const sfx = {
  /** パックを破る音 */
  tear() {
    const a = audio()
    if (!a) return
    for (let i = 0; i < 6; i++) hiss(a, i * 0.045, 0.09, { freq: 1800 + i * 500, q: 0.8, gain: 0.35 })
    hiss(a, 0, 0.45, { freq: 900, freqTo: 4000, q: 0.6, gain: 0.25 })
  },
  /** カードをめくる音 */
  flip() {
    const a = audio()
    if (!a) return
    hiss(a, 0, 0.14, { freq: 2500, freqTo: 900, q: 0.7, gain: 0.3 })
    tone(a, 180, 0, 0.06, { type: 'triangle', gain: 0.15 })
  },
  /** カードを払いのける音 */
  swipe() {
    const a = audio()
    if (!a) return
    hiss(a, 0, 0.18, { freq: 600, freqTo: 3000, q: 0.5, gain: 0.12 })
  },
  /** 価格のカウントアップ */
  tick(pitch = 0) {
    const a = audio()
    if (!a) return
    tone(a, 1500 + pitch * 600, 0, 0.035, { type: 'square', gain: 0.04 })
  },
  rare() {
    const a = audio()
    if (!a) return
    tone(a, NOTE(19), 0, 0.5, { type: 'triangle', gain: 0.25 }) // E6
    tone(a, NOTE(26), 0.09, 0.7, { type: 'triangle', gain: 0.22 }) // B6
  },
  mythic() {
    const a = audio()
    if (!a) return
    tone(a, 82, 0, 0.5, { type: 'sine', gain: 0.5, slideTo: 50 })
    ;[15, 19, 22, 27].forEach((n, i) => tone(a, NOTE(n), i * 0.07, 0.8, { type: 'triangle', gain: 0.2 }))
    hiss(a, 0.05, 0.9, { freq: 6000, q: 0.5, gain: 0.08, type: 'highpass' })
  },
  jackpot() {
    const a = audio()
    if (!a) return
    tone(a, 70, 0, 0.9, { type: 'sine', gain: 0.6, slideTo: 40 })
    hiss(a, 0, 0.5, { freq: 200, freqTo: 80, q: 0.7, gain: 0.4, type: 'lowpass' })
    const fanfare = [3, 7, 10, 15, 19, 22, 27, 31]
    fanfare.forEach((n, i) => {
      tone(a, NOTE(n), 0.1 + i * 0.06, 1.2, { type: 'sawtooth', gain: 0.06 })
      tone(a, NOTE(n), 0.1 + i * 0.06, 1.2, { type: 'triangle', gain: 0.14, detune: 6 })
    })
    ;[27, 31, 34].forEach((n) => tone(a, NOTE(n), 0.7, 1.6, { type: 'triangle', gain: 0.12, attack: 0.05 }))
    hiss(a, 0.1, 1.8, { freq: 7000, q: 0.4, gain: 0.08, type: 'highpass' })
  },
  /** 元が取れたとき・収支プラス */
  coin() {
    const a = audio()
    if (!a) return
    tone(a, NOTE(26), 0, 0.12, { type: 'square', gain: 0.08 })
    tone(a, NOTE(31), 0.08, 0.45, { type: 'square', gain: 0.08 })
  },
  /** 収支マイナス */
  lose() {
    const a = audio()
    if (!a) return
    tone(a, NOTE(-2), 0, 0.35, { type: 'triangle', gain: 0.18, slideTo: NOTE(-6) })
  },
  /** 実績解除 */
  achievement() {
    const a = audio()
    if (!a) return
    ;[22, 26, 29, 34].forEach((n, i) => tone(a, NOTE(n), i * 0.08, 0.6, { type: 'triangle', gain: 0.16 }))
  },
  /** 新しいカード */
  fresh() {
    const a = audio()
    if (!a) return
    tone(a, NOTE(24), 0, 0.12, { type: 'sine', gain: 0.12 })
    tone(a, NOTE(31), 0.06, 0.25, { type: 'sine', gain: 0.12 })
  },
  /** 長押しの溜め。level(0〜1) で音程が上がる。stop() で止める */
  charge(): { level(v: number): void; stop(): void } {
    const a = audio()
    if (!a) return { level() {}, stop() {} }
    const t = a.ac.currentTime
    const osc = a.ac.createOscillator()
    const osc2 = a.ac.createOscillator()
    const f = a.ac.createBiquadFilter()
    const g = a.ac.createGain()
    osc.type = 'sawtooth'
    osc2.type = 'square'
    osc.frequency.value = 110
    osc2.frequency.value = 110 * 1.5
    osc2.detune.value = 8
    f.type = 'lowpass'
    f.frequency.value = 400
    f.Q.value = 8
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.15)
    osc.connect(f)
    osc2.connect(f)
    f.connect(g).connect(a.out)
    osc.start(t)
    osc2.start(t)
    let stopped = false
    return {
      level(v) {
        if (stopped) return
        const now = a.ac.currentTime
        osc.frequency.setTargetAtTime(110 + v * 330, now, 0.05)
        osc2.frequency.setTargetAtTime((110 + v * 330) * 1.5, now, 0.05)
        f.frequency.setTargetAtTime(400 + v * 3600, now, 0.05)
        g.gain.setTargetAtTime(0.07 + v * 0.06, now, 0.05)
      },
      stop() {
        if (stopped) return
        stopped = true
        const now = a.ac.currentTime
        g.gain.cancelScheduledValues(now)
        g.gain.setTargetAtTime(0.0001, now, 0.03)
        osc.stop(now + 0.2)
        osc2.stop(now + 0.2)
      },
    }
  },
}
