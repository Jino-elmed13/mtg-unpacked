# MTG Unpacked

スマホで遊べる、MTG コレクター・ブースターの開封シミュレーター＆コレクション図鑑です（非公式ファンメイド）。
第1弾は **FINAL FANTASY（FIN）コレクター・ブースター**。

- 公式パッケージのパックを横になぞって破り、15枚＋トークンを1枚ずつめくる
- レア・神話レア・サージフォイルなどの当たりは、めくる前から裏面が光る
- 引いたカードは図鑑に記録される。未取得のカードは MTG の裏面で表示（仕様・レアリティ・色・所持状況で絞り込み、コンプ率を表示）
- データはブラウザの localStorage にだけ保存。JSON でエクスポート/インポートできる
- PWA に対応しているので、ホーム画面に追加してアプリのように使える。一度見たカード画像は端末にキャッシュされる

## 開発

```bash
npm install
npm run dev      # 開発サーバー（--host 付きなので同じ LAN のスマホからも開ける）
npm test         # 封入ロジックのテスト（Vitest）
npm run build    # dist/ に出力
```

## 封入率

`src/sets/fin/index.ts` のスロット表に、Wizards of the Coast の記事
「Collecting Magic: The Gathering—FINAL FANTASY」に載っている枠と確率をそのまま重みとして書いています。

| 枠 | 内容 |
| --- | --- |
| 3 | フォイル コモン |
| 3 | フォイル アンコモン（シドの別アートはそれぞれ通常の 1/15） |
| 1 | 非フォイル Booster Fun コモン/アンコモン（拡張アート 66.7% など） |
| 1 | フォイル/サージフォイル Booster Fun コモン/アンコモン |
| 1 | フォイル フルアート基本土地 |
| 1 | フォイル 通常枠レア（87.75%）/神話レア（12.25%） |
| 3 | Booster Fun レア/神話レア（フォイル/サージは3枚中最大1枚） |
| 1 | Through the Ages（50% でフォイル） |
| 1 | フォイル/サージフォイル/カラフルチョコボのレア以上 |
| + | フォイル トークン |

近似している点:

- シリアル番号入りの金チョコボは入れていない
- カラフルチョコボの確率は記事では「1% 未満」なので 0.3% にした
- 両面トークンは片面だけを扱う

## カードデータの更新

カードデータは `src/sets/fin/cards.json` に同梱しています。Scryfall API から作り直すには:

```bash
npm run data:fin
```

FIN・FIC（統率者）・FCA（Through the Ages）・TFIN（トークン）を取得し、コレクター・ブースターに入るプリントだけを残します。
どのプリントをどの仕様に分類するかは `src/sets/fin/classify.ts` で決めています。

## 新しいセットを追加するには

1. `src/sets/<code>/` に `classify.ts`・`cards.json`・`index.ts`（プールとスロット表）を作る
2. `src/sets/registry.ts` の `SETS` に追加する

## 公開（GitHub Pages）

`main` に push すると `.github/workflows/deploy.yml` がビルドして GitHub Pages に公開します。
最初の1回だけ、リポジトリの Settings → Pages → Source を「GitHub Actions」にしてください。

## クレジット

- カード情報・画像: [Scryfall](https://scryfall.com)（画像は Scryfall の CDN から直接表示し、リポジトリには含めていません）
- パック画像（`public/img/fin-collector-booster.webp`）: Wizards of the Coast の WPN 製品ページの公式画像
- カード裏面（`public/img/card-back*.webp`）: Magic: The Gathering の公式カード裏面（Scryfall 配信の画像）
- 本アプリは Wizards of the Coast の Fan Content Policy に基づく非公式のファンコンテンツです。Wizards of the Coast の承認・後援は受けていません。
  Magic: The Gathering は Wizards of the Coast LLC の商標です。FINAL FANTASY は株式会社スクウェア・エニックスの商標です。
