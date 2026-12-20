import { describe, expect, it } from 'vitest'
import { fin } from '../sets/fin'
import { achievementId, evaluate } from './achievements'
import { collection, HOF_SIZE, mergeHof, type CollectionData } from './collection'
import { buildPools, openPack } from './generator'
import { omenOf, planReveal, SURPRISE_RATE } from './omen'
import { collectionValue, formatUsd, packValue, priceOf, spentOn } from './prices'
import { seededRng } from './rng'
import type { Pull } from './types'

const pack = fin.packs[0]
const pools = buildPools(fin)
const card = (id: string) => fin.cards.find((c) => c.id === id)!
const pull = (id: string, finish: Pull['finish']): Pull => ({ card: card(id), finish, slotName: 't', order: 0 })
const emptyData = (): CollectionData => ({ version: 1, owned: {}, packsOpened: {} })

describe('価格', () => {
  it('ほとんどのカードに価格がある', () => {
    const priced = fin.cards.filter((c) => c.usd?.n || c.usd?.f).length
    expect(priced / fin.cards.length).toBeGreaterThan(0.9)
  })

  it('仕上げに応じた価格を使う', () => {
    const c = fin.cards.find((x) => x.usd?.n && x.usd?.f)!
    expect(priceOf(c, 'nonfoil')).toBe(c.usd!.n)
    expect(priceOf(c, 'foil')).toBe(c.usd!.f)
    expect(priceOf(c, 'surge')).toBe(c.usd!.f)
  })

  it('金額の表記', () => {
    expect(formatUsd(12.3)).toBe('$12.30')
    expect(formatUsd(5, { sign: true })).toBe('+$5.00')
    expect(formatUsd(-5, { sign: true })).toBe('-$5.00')
    expect(formatUsd(0, { sign: true })).toBe('±$0.00')
  })

  it('平均的なパックの価値は定価の 0.3〜3 倍に収まる（価格データの健全性）', () => {
    const rng = seededRng(7)
    let sum = 0
    const n = 2000
    for (let i = 0; i < n; i++) sum += packValue(openPack(pack, pools, rng))
    const avg = sum / n
    expect(avg).toBeGreaterThan(pack.priceUsd * 0.3)
    expect(avg).toBeLessThan(pack.priceUsd * 3)
  })

  it('コレクションの価値と使った金額', () => {
    const c = fin.cards.find((x) => x.usd?.n && x.usd?.f)!
    const owned = { [`${c.id}:nonfoil`]: 2, [`${c.id}:surge`]: 1 }
    expect(collectionValue(fin.cards, owned)).toBeCloseTo(c.usd!.n! * 2 + c.usd!.f!)
    expect(spentOn(fin, { [pack.id]: 3 })).toBeCloseTo(pack.priceUsd * 3)
  })
})

describe('予兆とサプライズ', () => {
  it('仕上げとレアリティで光り方が決まる', () => {
    const rare = fin.cards.find((c) => c.rarity === 'rare')!
    const mythic = fin.cards.find((c) => c.rarity === 'mythic')!
    const common = fin.cards.find((c) => c.rarity === 'common')!
    const p = (c: typeof rare, f: Pull['finish']) => ({ card: c, finish: f, slotName: '', order: 0 })
    expect(omenOf(p(common, 'nonfoil'))).toBe('none')
    expect(omenOf(p(rare, 'foil'))).toBe('gold')
    expect(omenOf(p(mythic, 'nonfoil'))).toBe('orange')
    expect(omenOf(p(rare, 'surge'))).toBe('rainbow')
  })

  it('サプライズは金・橙だけで、だいたい決めた確率で起きる', () => {
    const rng = seededRng(3)
    let hits = 0
    let surprises = 0
    for (let i = 0; i < 4000; i++) {
      const pulls = openPack(pack, pools, rng)
      planReveal(pulls, rng).forEach((pl, k) => {
        const o = omenOf(pulls[k])
        if (o === 'rainbow' || o === 'none') expect(pl.surprise).toBe(false)
        if (o === 'gold' || o === 'orange') {
          hits++
          if (pl.surprise) {
            surprises++
            expect(pl.omen).toBe('none')
          }
        }
      })
    }
    expect(Math.abs(surprises / hits - SURPRISE_RATE)).toBeLessThan(0.02)
  })
})

describe('殿堂と実績', () => {
  it('殿堂は価格の高い順に上限まで残す', () => {
    const pulls = openPack(pack, pools, seededRng(1))
    let hof = mergeHof([], pulls, 1)
    for (let i = 2; i < 10; i++) hof = mergeHof(hof, openPack(pack, pools, seededRng(i)), i)
    expect(hof.length).toBe(HOF_SIZE)
    for (let i = 1; i < hof.length; i++) expect(hof[i - 1].usd).toBeGreaterThanOrEqual(hof[i].usd)
  })

  it('殿堂はパックごとに上限まで残し、ほかのパックの記録を押し出さない', () => {
    let hof = mergeHof([], openPack(pack, pools, seededRng(1)), 1, 'a')
    const cheap = hof.filter((h) => h.pack === 'a').length
    for (let i = 2; i < 30; i++) hof = mergeHof(hof, openPack(pack, pools, seededRng(i)), i, 'b')
    expect(hof.filter((h) => h.pack === 'a').length).toBe(cheap)
    expect(hof.filter((h) => h.pack === 'b').length).toBe(HOF_SIZE)
  })

  it('所持状況から実績を判定する', () => {
    const data = emptyData()
    expect(evaluate({ set: fin, data })).toEqual([])
    const surge = fin.cards.find((c) => c.finishes.includes('surge') && c.rarity === 'mythic')!
    data.owned[`${surge.id}:surge`] = 1
    data.packsOpened[pack.id] = 1
    const ids = evaluate({ set: fin, data })
    expect(ids).toContain(achievementId(fin, 'first-pack'))
    expect(ids).toContain(achievementId(fin, 'first-surge'))
    expect(ids).toContain(achievementId(fin, 'first-mythic'))
    expect(ids).not.toContain(achievementId(fin, 'packs-10'))
  })

  it('パックの価値で判定する実績', () => {
    const expensive = fin.cards.filter((c) => (c.usd?.f ?? 0) > 500)[0]
    const ids = evaluate({ set: fin, data: emptyData(), pack, pulls: [pull(expensive.id, 'surge')] })
    expect(ids).toContain(achievementId(fin, 'profit'))
    expect(ids).toContain(achievementId(fin, 'pack-500'))
  })

  it('addPack は新しいカードと前後の状態を返し、実績は1度だけ解除される', () => {
    collection.reset()
    const pulls = openPack(pack, pools, seededRng(11))
    const r = collection.addPack(pack.id, pulls, 100)
    expect(r.before.packsOpened[pack.id]).toBeUndefined()
    expect(r.after.packsOpened[pack.id]).toBe(1)
    expect(r.fresh.size).toBe(new Set(pulls.map((p) => p.card.id)).size)
    expect(r.after.bestPack?.[pack.id]).toBeCloseTo(packValue(pulls))
    const first = collection.unlock(evaluate({ set: fin, data: collection.get(), pack, pulls }))
    expect(first).toContain(achievementId(fin, 'first-pack'))
    expect(collection.unlock(first)).toEqual([])
    const again = collection.addPack(pack.id, pulls, 200)
    expect(again.fresh.size).toBe(0)
    collection.reset()
  })
})
