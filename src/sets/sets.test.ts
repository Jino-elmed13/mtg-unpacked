import { describe, expect, it } from 'vitest'
import { isSpecialFoil } from '../core/finish'
import { buildPools, openPack, validatePack } from '../core/generator'
import { seededRng } from '../core/rng'
import { getSet, SETS } from './registry'

/** 公式記事のカード数（コレクター・ブースターに入るもの） */
const CARD_COUNTS: Record<string, number> = { eoe: 608, ecl: 451, sos: 627, fra: 479 }

describe.each(SETS.map((s) => [s.code, s] as const))('%s のセット定義', (code, set) => {
  const pools = buildPools(set)

  it('カード ID が重複せず、Scryfall のセットが sources に含まれる', () => {
    expect(new Set(set.cards.map((c) => c.id)).size).toBe(set.cards.length)
    for (const c of set.cards) expect(set.sources).toContain(c.set)
  })

  if (CARD_COUNTS[code]) {
    it('カード数が公式記事と一致する', () => {
      expect(set.cards.length).toBe(CARD_COUNTS[code])
    })
  }

  it('すべての仕様に図鑑の表示名がある', () => {
    const keys = new Set(set.treatments.map((t) => t.key))
    for (const c of set.cards) expect(keys, `${c.id} ${c.treatment}`).toContain(c.treatment)
  })

  it.each(set.packs.map((p) => [p.id, p] as const))('%s: スロット表が正しい', (_, pack) => {
    expect(validatePack(pack, pools)).toEqual([])
    expect(pack.image).toBeTruthy()
    expect(pack.priceUsd).toBeGreaterThan(0)
  })

  it.each(set.packs.map((p) => [p.id, p] as const))('%s: 1000 パック開けても壊れない', (_, pack) => {
    const rng = seededRng(code.charCodeAt(0) * 31 + code.charCodeAt(1))
    let special = 0
    for (let i = 0; i < 1000; i++) {
      const pulls = openPack(pack, pools, rng)
      expect(pulls).toHaveLength(pack.slots.length)
      const keys = pulls.map((p) => `${p.card.id}:${p.finish}`)
      expect(new Set(keys).size).toBe(keys.length)
      for (const p of pulls) expect(p.card.finishes).toContain(p.finish)
      for (const [g, rule] of Object.entries(pack.groups ?? {})) {
        const slots = new Set(pack.slots.filter((s) => s.group === g).map((s) => s.name))
        const foils = pulls.filter((p) => slots.has(p.slotName) && p.finish !== 'nonfoil').length
        expect(foils).toBeLessThanOrEqual(rule.maxFoil)
      }
      special += pulls.filter((p) => isSpecialFoil(p.finish)).length
    }
    // 特殊フォイルがあるセットでは、1000 パックで1枚以上は出る
    if (set.cards.some((c) => c.finishes.some(isSpecialFoil))) expect(special).toBeGreaterThan(0)
  })
})

describe('セット一覧', () => {
  it('新しいセットから順に並び、コードが重複しない', () => {
    const dates = SETS.map((s) => s.releasedAt)
    expect([...dates].sort().reverse()).toEqual(dates)
    expect(new Set(SETS.map((s) => s.code)).size).toBe(SETS.length)
    expect(getSet('eoe')?.nameJa).toBe('久遠の終端')
  })
})
