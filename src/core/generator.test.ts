import { describe, expect, it } from 'vitest'
import { fin } from '../sets/fin'
import { buildPools, openPack, validatePack } from './generator'
import { seededRng } from './rng'

const pools = buildPools(fin)
const pack = fin.packs[0]

describe('FIN のカードデータ', () => {
  const count = (treatment: string, rarity?: string, set = 'fin') =>
    fin.cards.filter((c) => c.set === set && c.treatment === treatment && (!rarity || c.rarity === rarity)).length

  it('公式記事の枚数と一致する', () => {
    expect(count('default', 'common')).toBe(90) // コモン80枚＋2色土地10枚
    expect(count('default', 'uncommon')).toBe(109)
    expect(count('extended', 'uncommon')).toBe(40)
    expect(count('extended', 'rare')).toBe(44)
    expect(count('extended', 'mythic')).toBe(14)
    expect(count('borderlessArtist')).toBe(10)
    expect(count('borderlessWoodblock')).toBe(50)
    expect(count('fullartLand')).toBe(16)
    expect(count('cidAlt')).toBe(14)
    expect(count('throughTheAges', 'uncommon', 'fca')).toBe(17)
    expect(count('throughTheAges', 'rare', 'fca')).toBe(32)
    expect(count('throughTheAges', 'mythic', 'fca')).toBe(15)
    expect(count('extended', undefined, 'fic')).toBe(93)
  })

  it('ID が重複しない', () => {
    expect(new Set(fin.cards.map((c) => c.id)).size).toBe(fin.cards.length)
  })
})

describe('コレクターブースターの生成', () => {
  it('スロット表のプールがすべて存在し、仕上げも正しい', () => {
    expect(validatePack(pack, pools)).toEqual([])
  })

  const N = 20000
  const rng = seededRng(12345)
  const packs = Array.from({ length: N }, () => openPack(pack, pools, rng))

  it('毎パック 15枚＋トークン1枚', () => {
    for (const p of packs) {
      expect(p).toHaveLength(16)
      expect(p.filter((x) => x.card.treatment === 'token')).toHaveLength(1)
    }
  })

  it('引いたカードは、その仕上げが実在する', () => {
    for (const p of packs) {
      for (const x of p) expect(x.card.finishes).toContain(x.finish)
    }
  })

  it('Booster Fun レア枠3枚のフォイル/サージは最大1枚', () => {
    for (const p of packs) {
      const bf = p.filter((x) => x.slotName.startsWith('Booster Fun レア'))
      expect(bf).toHaveLength(3)
      expect(bf.filter((x) => x.finish !== 'nonfoil').length).toBeLessThanOrEqual(1)
    }
  })

  it('同じパックに同じカード・同じ仕上げが重複しない', () => {
    let dup = 0
    for (const p of packs) {
      const keys = p.map((x) => `${x.card.id}:${x.finish}`)
      if (new Set(keys).size !== keys.length) dup++
    }
    expect(dup).toBe(0)
  })

  const rate = (slotName: string, pred: (x: (typeof packs)[0][0]) => boolean) =>
    (packs.map((p) => p.find((x) => x.slotName === slotName)!).filter(pred).length / N) * 100

  it('最後の枠のサージフォイル率が公式の値（18.1%）に近い', () => {
    expect(rate('フォイル/サージ/チョコボ', (x) => x.finish === 'surge')).toBeCloseTo(18.1, -0.5)
  })

  it('Through the Ages は約半分がフォイル', () => {
    expect(rate('Through the Ages', (x) => x.finish === 'foil')).toBeCloseTo(50, -0.5)
  })

  it('フォイル レア枠の神話レア率が公式の値（12.25%）に近い', () => {
    expect(rate('フォイル レア/神話レア', (x) => x.card.rarity === 'mythic')).toBeCloseTo(12.25, -0.5)
  })

  it('Booster Fun コモン/アンコモン枠の拡張アート率が公式の値（66.7%）に近い', () => {
    expect(rate('Booster Fun コモン/アンコモン', (x) => x.card.treatment === 'extended')).toBeCloseTo(66.7, -0.5)
  })
})
