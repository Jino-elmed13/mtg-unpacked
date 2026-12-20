/**
 * Scryfall からコレクター・ブースターに入るカードを取得し、
 * src/sets/<セット>/cards.json に必要な項目だけを書き出す。
 * どのプリントを入れるか・仕様は src/sets/<セット>/classify.ts が決める。
 *
 * 実行: npm run data -- fin   （複数可: npm run data -- fin eoe）
 * （プロキシ環境では NODE_USE_ENV_PROXY=1 を付ける。package.json で指定済み）
 */
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { PROMO_FINISH } from '../src/core/finish.ts'
import type { ScryfallLike, SetSource } from '../src/sets/scryfall.ts'
import type { Card, Finish, Rarity } from '../src/core/types.ts'

interface ScryfallFace {
  name: string
  printed_name?: string
  type_line?: string
  colors?: string[]
  image_uris?: Record<string, string>
}

interface ScryfallCard extends ScryfallLike {
  id: string
  lang: string
  name: string
  printed_name?: string
  type_line?: string
  colors?: string[]
  finishes: string[]
  image_uris?: Record<string, string>
  card_faces?: ScryfallFace[]
  prices?: Record<string, string | null>
}

const API = 'https://api.scryfall.com/cards/search'
const HEADERS = { 'User-Agent': 'mtg-unpacked/0.1', Accept: 'application/json' }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const cache = new Map<string, ScryfallCard[]>()

/** 同じ検索（複数セットで使う SPG など）は1回の実行で1度だけ取得する */
async function searchAll(q: string): Promise<ScryfallCard[]> {
  const hit = cache.get(q)
  if (hit) return hit
  const out = await searchAllUncached(q)
  cache.set(q, out)
  return out
}

async function searchAllUncached(q: string): Promise<ScryfallCard[]> {
  const params = new URLSearchParams({
    q,
    unique: 'prints',
    include_extras: 'true',
    include_variations: 'true',
    order: 'set',
  })
  let url: string | null = `${API}?${params}`
  const out: ScryfallCard[] = []
  while (url) {
    const res = await fetch(url, { headers: HEADERS })
    if (res.status === 429) {
      // 制限を超えたら、言われたとおり待ってからやり直す
      console.warn('Scryfall の利用制限に達したので 70 秒待ちます')
      await sleep(70_000)
      continue
    }
    if (res.status === 404) return out // 該当なし
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`)
    const body = (await res.json()) as { data: ScryfallCard[]; has_more: boolean; next_page?: string }
    out.push(...body.data)
    url = body.has_more ? (body.next_page ?? null) : null
    await sleep(600) // 検索 API は制限が厳しいので、間隔を空ける
  }
  return out
}

function printedName(c: ScryfallCard): string | undefined {
  let name: string | undefined = c.printed_name
  if (!name && c.card_faces?.every((f) => f.printed_name)) {
    name = c.card_faces.map((f) => f.printed_name).join(' // ')
  }
  // 両面カードは日本語名が入っておらず英語名と同じになることがある
  return name && name !== c.name ? name : undefined
}

function colorsOf(c: ScryfallCard): string {
  const cols = c.colors ?? c.card_faces?.[0]?.colors ?? []
  return 'WUBRG'.split('').filter((x) => cols.includes(x)).join('')
}

function priceOf(c: ScryfallCard | undefined): Card['usd'] {
  const num = (v: string | null | undefined) => (v ? Number(v) : undefined)
  const n = num(c?.prices?.usd)
  const f = num(c?.prices?.usd_foil)
  return n === undefined && f === undefined ? undefined : { n, f }
}

/** 特殊フォイル（サージ・ギャラクシーなど）は、フォイルしかないプリントとして登録されている */
function finishesOf(c: ScryfallCard): Finish[] {
  const special = (c.promo_types ?? []).map((p) => PROMO_FINISH[p]).find(Boolean)
  const out: Finish[] = []
  if (c.finishes.includes('nonfoil')) out.push('nonfoil')
  if (c.finishes.includes('foil')) out.push(special && !c.finishes.includes('nonfoil') ? special : 'foil')
  return out
}

async function build(code: string) {
  const { sources, classify } = (await import(`../src/sets/${code}/classify.ts`)) as SetSource
  const cards: Card[] = []
  for (const set of sources) {
    const en = await searchAll(`e:${set} lang:en`)
    const ja = await searchAll(`e:${set} lang:ja`)
    const jaByCn = new Map(ja.map((c) => [c.collector_number, c]))
    // 日本語版しかないプリントもある（黒チョコボ、日本画ミスティカルアーカイブなど）
    const prints = [...en, ...ja.filter((c) => !en.some((e) => e.collector_number === c.collector_number))]

    for (const c of prints) {
      const treatment = classify(c)
      if (!treatment) continue
      const finishes = finishesOf(c)
      if (finishes.length === 0) continue
      const jp = jaByCn.get(c.collector_number)
      const isJaOnly = c.lang === 'ja'
      cards.push({
        id: `${c.set}-${c.collector_number}`,
        set: c.set,
        cn: c.collector_number,
        name: c.name,
        nameJa: jp ? printedName(jp) : undefined,
        rarity: c.rarity as Rarity,
        colors: colorsOf(c),
        typeLine: c.type_line ?? c.card_faces?.map((f) => f.type_line).join(' // ') ?? '',
        treatment,
        finishes,
        sid: c.id,
        sidJa: jp && !isJaOnly ? jp.id : undefined,
        dfc: !c.image_uris && !!c.card_faces?.[1]?.image_uris ? true : undefined,
        // 価格は英語版のものを使う（日本語版は価格が付いていないことが多い）
        usd: priceOf(c) ?? priceOf(jp),
      })
    }
    console.log(`${set}: en ${en.length}, ja ${ja.length}`)
  }

  const counts: Record<string, number> = {}
  for (const c of cards) {
    const k = `${c.set}/${c.treatment}/${c.rarity}`
    counts[k] = (counts[k] ?? 0) + 1
  }
  console.table(counts)

  const outPath = fileURLToPath(new URL(`../src/sets/${code}/cards.json`, import.meta.url))
  await writeFile(outPath, JSON.stringify(cards, null, 0).replace(/\},\{/g, '},\n{') + '\n')
  const metaPath = fileURLToPath(new URL(`../src/sets/${code}/meta.json`, import.meta.url))
  await writeFile(metaPath, JSON.stringify({ pricesAsOf: new Date().toISOString().slice(0, 10) }, null, 2) + '\n')
  const priced = cards.filter((c) => c.usd).length
  console.log(`wrote ${cards.length} cards (${priced} with prices) → ${outPath}`)
}

async function main() {
  const codes = process.argv.slice(2)
  if (codes.length === 0) {
    console.error('セットコードを指定してください（例: npm run data -- fin eoe）')
    process.exit(1)
  }
  for (const code of codes) await build(code)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
