import { useState } from 'react'
import { collection, useCollection } from '../../core/collection'
import { collectionValue, formatUsd, spentOn } from '../../core/prices'
import { settings, useSettings } from '../../core/settings'
import { requestTiltPermission, tiltSupported } from '../../core/tilt'
import { SETS } from '../../sets/registry'
import { PackArt } from '../components/PackArt'
import { navigate } from '../nav'

export function Home() {
  const data = useCollection()
  const prefs = useSettings()
  const [tiltMessage, setTiltMessage] = useState('')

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

      {SETS.map((set) => {
        const ownedCards = set.cards.filter((c) => collection.hasCard(c.id, data)).length
        const diff = collectionValue(set.cards, data.owned) - spentOn(set, data.packsOpened)
        return set.packs.map((pack) => {
          const opened = data.packsOpened[pack.id] ?? 0
          return (
            <section key={pack.id} className="home-pack">
              <button className="home-pack-art" onClick={() => navigate(`/open/${set.code}/${pack.id}`)}>
                <PackArt set={set} pack={pack} />
              </button>
              <div className="home-pack-info">
                <h2>
                  {set.nameJa}
                  <small>{set.name}</small>
                </h2>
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
        })
      })}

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
          カード情報と画像: <a href="https://scryfall.com">Scryfall</a>。パック画像とカード裏面は Wizards of the Coast
          の公式画像です。封入率は公式記事の値をもとにした近似です。価格は Scryfall の参考価格（USD）で、データ作成時点のものです。iPhone
          はマナーモード中だと効果音が鳴りません。
        </p>
      </footer>
    </main>
  )
}
