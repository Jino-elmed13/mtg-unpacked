/**
 * Scryfall から FIN コレクターブースターに入るカードを取得し、
 * src/sets/fin/cards.json に必要な項目だけを書き出す。
 *
 * 実行: npm run data:fin
 * （プロキシ環境では NODE_USE_ENV_PROXY=1 を付ける。package.json で指定済み）
 */
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { classifyFin, type ScryfallLike } from '../src/sets/fin/classify.ts'
import type { Card, Finish, Rarity } from '../src/core/types.ts'

interface ScryfallFace {
  name: string
  printed_name?: string
  colors?: string[]
  image_uris?: Record<string, string>
}

interface ScryfallCard extends ScryfallLike {
  id: string
  lang: string
  name: string
  printed_name?: string
  type_line: string
  colors?: string[]
  finishes: string[]
  image_uris?: Record<string, string>
  card_faces?: ScryfallFace[]
  prices?: Record<string, string | null>
}

const SETS = ['fin', 'fic', 'fca', 'tfin']
const API = 'https://api.scryfall.com/cards/search'
const HEADERS = { 'User-Agent': 'mtg-unpacked/0.1', Accept: 'application/json' }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function searchAll(q: string): Promise<ScryfallCard[]> {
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
    if (res.status === 404) return out // 該当なし
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`)
    const body = (await res.json()) as { data: ScryfallCard[]; has_more: boolean; next_page?: string }
    out.push(...body.data)
    url = body.has_more ? (body.next_page ?? null) : null
    await sleep(120) // Scryfall の推奨（1秒10回まで）に合わせる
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

function finishesOf(c: ScryfallCard): Finish[] {
  const promo = c.promo_types ?? []
  const out: Finish[] = []
  if (c.finishes.includes('nonfoil')) out.push('nonfoil')
  if (c.finishes.includes('foil')) out.push(promo.includes('surgefoil') && !c.finishes.includes('nonfoil') ? 'surge' : 'foil')
  return out
}

async function main() {
  const cards: Card[] = []
  for (const set of SETS) {
    const en = await searchAll(`e:${set} lang:en`)
    const ja = await searchAll(`e:${set} lang:ja`)
    const jaByCn = new Map(ja.map((c) => [c.collector_number, c]))
    // 黒チョコボ（fin 551）は日本語版しかない
    const prints = [...en, ...ja.filter((c) => !en.some((e) => e.collector_number === c.collector_number))]

    for (const c of prints) {
      const treatment = classifyFin(c)
      if (!treatment) continue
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
        typeLine: c.type_line,
        treatment,
        finishes: finishesOf(c),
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

  const outPath = fileURLToPath(new URL('../src/sets/fin/cards.json', import.meta.url))
  await writeFile(outPath, JSON.stringify(cards, null, 0).replace(/\},\{/g, '},\n{') + '\n')
  const metaPath = fileURLToPath(new URL('../src/sets/fin/meta.json', import.meta.url))
  await writeFile(metaPath, JSON.stringify({ pricesAsOf: new Date().toISOString().slice(0, 10) }, null, 2) + '\n')
  const priced = cards.filter((c) => c.usd).length
  console.log(`wrote ${cards.length} cards (${priced} with prices) → ${outPath}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
