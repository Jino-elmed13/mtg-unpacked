import { useEffect, useRef, useState } from 'react'
import { collection, useCollection } from '../../core/collection'
import { collectionValue, formatUsd, spentOn } from '../../core/prices'
import { settings, useSettings } from '../../core/settings'
import { requestTiltPermission, tiltSupported } from '../../core/tilt'
import { SETS } from '../../sets/registry'
import type { PackDefinition, SetDefinition } from '../../core/types'
import { asset, PackArt } from '../components/PackArt'
import { navigate } from '../nav'

const choices = SETS.flatMap((set) => set.packs.map((pack) => ({ set, pack, key: `${set.code}/${pack.id}` })))

/** 選んだパックの詳細と開封ボタン */
function SelectedPack({ set, pack }: { set: SetDefinition; pack: PackDefinition }) {
  const data = useCollection()
  const ownedCards = set.cards.filter((c) => collection.hasCard(c.id, data)).length
  const diff = collectionValue(set.cards, data.owned) - spentOn(set, data.packsOpened)
  const opened = data.packsOpened[pack.id] ?? 0
  return (
    <section key={pack.id} className="home-pack">
      <button className="home-pack-art" onClick={() => navigate(`/open/${set.code}/${pack.id}`)}>
        <PackArt set={set} pack={pack} />
      </button>
      <div className="home-pack-info">
        <h2>
          {set.nameJa}
          <small>
            {set.name} · {pack.name}
          </small>
        </h2>
        <p className="home-pack-sub muted">
          {set.releasedAt.replaceAll('-', '.')} 発売
          {pack.priceUsd ? ` · 1パック ${formatUsd(pack.priceUsd)}` : ''}
        </p>
        <dl className="stats">
          <div>
            <dt>開封数</dt>
            <dd>{opened}</dd>
          </div>
          <div>
            <dt>コレクション</dt>
            <dd>
              {ownedCards}
              <small> / {set.cards.length}</small>
            </dd>
          </div>
        </dl>
        {opened > 0 && (
          <p className="home-pl">
            通算収支
            <strong className={diff >= 0 ? 'pl-win' : 'pl-lose'}>{formatUsd(diff, { sign: true })}</strong>
          </p>
        )}
      </div>
      <div className="home-pack-actions">
        <button className="btn btn-primary" onClick={() => navigate(`/open/${set.code}/${pack.id}`)}>
          パックを開ける
        </button>
        <button className="btn btn-box" onClick={() => navigate(`/box/${set.code}/${pack.id}`)}>
          ボックスで開ける（{pack.boxSize} パック）
        </button>
        <div className="btn-row">
          <button className="btn" onClick={() => navigate(`/collection/${set.code}`)}>
            図鑑
          </button>
          <button className="btn" onClick={() => navigate(`/records/${set.code}`)}>
            記録・実績
          </button>
        </div>
      </div>
    </section>
  )
}

export function Home() {
  const data = useCollection()
  const prefs = useSettings()
  const [tiltMessage, setTiltMessage] = useState('')
  const selected = choices.find((c) => c.key === prefs.lastPack) ?? choices[0]
  const select = (key: string) => settings.update({ lastPack: key })
  const rowRef = useRef<HTMLDivElement>(null)

  // 前回選んだパックが見えるように横スクロールしておく
  useEffect(() => {
    const row = rowRef.current
    const on = row?.querySelector<HTMLElement>('.picker-item.on')
    if (row && on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2
  }, [])

  const toggleTilt = async (on: boolean) => {
    if (!on) {
      settings.update({ tilt: false })
      return
    }
    // iOS ではタップの中で許可を求める必要がある
    const ok = await requestTiltPermission()
    settings.update({ tilt: ok })
    setTiltMessage(ok ? '' : '傾きセンサーを使えませんでした（許可されていないか、未対応の端末です）')
  }

  return (
    <main className="screen home">
      <header className="home-header">
        <h1>
          MTG <span>Unpacked</span>
        </h1>
        <p className="muted">コレクター・ブースター開封シミュレーター</p>
      </header>

      <section className="pack-picker" aria-label="パックを選ぶ">
        <h2 className="picker-title">パックを選ぶ</h2>
        <div ref={rowRef} className="picker-row" role="listbox" aria-label="コレクター・ブースター">
          {choices.map(({ set, pack, key }) => (
            <button
              key={key}
              role="option"
              aria-selected={key === selected.key}
              className={`picker-item ${key === selected.key ? 'on' : ''}`}
              onClick={() => select(key)}
            >
              <span className="picker-art">
                {pack.image ? (
                  <img src={asset(pack.image)} alt="" draggable={false} loading="lazy" />
                ) : (
                  <span className="picker-fallback">{set.code.toUpperCase()}</span>
                )}
              </span>
              <span className="picker-name">{set.nameJa}</span>
              <span className="picker-meta">
                {set.releasedAt.slice(0, 7).replace('-', '.')}
                {(data.packsOpened[pack.id] ?? 0) > 0 && <> · {data.packsOpened[pack.id]}開封</>}
              </span>
            </button>
          ))}
        </div>
      </section>

      <SelectedPack set={selected.set} pack={selected.pack} />

      <section className="home-settings">
        <h3>設定</h3>
        <label className="toggle-row">
          <span>カードの言語</span>
          <span className="segmented">
            <button className={prefs.lang === 'ja' ? 'on' : ''} onClick={() => settings.update({ lang: 'ja' })}>
              日本語
            </button>
            <button className={prefs.lang === 'en' ? 'on' : ''} onClick={() => settings.update({ lang: 'en' })}>
              English
            </button>
          </span>
        </label>
        <label className="toggle-row">
          <span>効果音</span>
          <input type="checkbox" checked={prefs.sound} onChange={(e) => settings.update({ sound: e.target.checked })} />
        </label>
        {tiltSupported() && (
          <label className="toggle-row">
            <span>
              傾けてフォイルを光らせる
              <small className="muted"> ジャイロ</small>
            </span>
            <input type="checkbox" checked={prefs.tilt} onChange={(e) => void toggleTilt(e.target.checked)} />
          </label>
        )}
        {tiltMessage && <p className="muted small">{tiltMessage}</p>}
        <label className="toggle-row">
          <span>
            当たりで振動する
            <small className="muted"> Android のみ</small>
          </span>
          <input
            type="checkbox"
            checked={prefs.vibrate}
            onChange={(e) => settings.update({ vibrate: e.target.checked })}
          />
        </label>
      </section>

      <footer className="credits">
        <p>
          非公式のファンコンテンツです。Wizards of the Coast の承認・後援は受けていません。Magic: The Gathering は
          Wizards of the Coast LLC の商標です。FINAL FANTASY は株式会社スクウェア・エニックスの商標です。
        </p>
        <p>
          カード情報と画像: <a href="https://scryfall.com">Scryfall</a>
          。パック画像とカード裏面は Wizards of the Coast
          の公式画像です。封入率は公式記事の値をもとにした近似です。価格は Scryfall
          の参考価格（USD）で、データ作成時点のものです。iPhone はマナーモード中だと効果音が鳴りません。
        </p>
      </footer>
    </main>
  )
}
