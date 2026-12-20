import { collection, useCollection } from '../../core/collection'
import { settings, useSettings } from '../../core/settings'
import { SETS } from '../../sets/registry'
import { PackArt } from '../components/PackArt'
import { navigate } from '../nav'

export function Home() {
  const data = useCollection()
  const prefs = useSettings()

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
                <button className="btn btn-primary" onClick={() => navigate(`/open/${set.code}/${pack.id}`)}>
                  パックを開ける
                </button>
                <button className="btn" onClick={() => navigate(`/collection/${set.code}`)}>
                  図鑑を見る
                </button>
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
          <span>当たりで振動する</span>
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
          の公式画像です。封入率は公式記事の値をもとにした近似です。
        </p>
      </footer>
    </main>
  )
}
