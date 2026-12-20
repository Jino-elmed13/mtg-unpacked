export type Rng = () => number

/** 種を指定できる軽量な乱数（mulberry32）。テストで結果を固定するために使う */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 通常の利用では crypto の乱数を使う */
export function cryptoRng(): Rng {
  const buf = new Uint32Array(1)
  return () => {
    crypto.getRandomValues(buf)
    return buf[0] / 4294967296
  }
}

export function pickWeighted<T extends { weight: number }>(items: T[], rng: Rng): T {
  const total = items.reduce((s, x) => s + x.weight, 0)
  let r = rng() * total
  for (const it of items) {
    r -= it.weight
    if (r < 0) return it
  }
  return items[items.length - 1]
}

export function pickOne<T>(items: T[], rng: Rng): T {
  return items[Math.floor(rng() * items.length)]
}
