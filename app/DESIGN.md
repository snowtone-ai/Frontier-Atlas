# Frontier Atlas のデザインルール

Frontier Atlas は、調査の観測範囲と自分の探索の進み具合を表示する。ATLAS を開くと検索、絞り込み、観測図、分野一覧に触れられる。WORLDS は構想の比較、LAB は編集、COLLECTION は保存済みの記録をそれぞれ同じナビゲーションから開く。

## オリジナルのルール

1. **最も目立つ面は操作する面。** ATLAS の観測図では点が分野を表す。中心からの距離と点の大きさは表示中の分野間の相対件数、外側の弧は閲覧済みの割合。点と分野行は同じ結果を開く。方位と点の位置に地理的な意味はない。地図は上位6分野を表示し、追加分野も検索・一覧で開ける。
2. **色に役割を割り当てる。** 背景 `#0B1225`、操作面 `#101A31`、本文 `#F2EDE2`、能動・フォーカス `#A8B6FF`。図の分野色は点と行の照合に使う。選択中は色と形の両方で示す。端末のシステム書体を使い、件数と進捗は桁揃えにする。
3. **見出しを先に置かず、機能を先に見せる。** トップや各作業面に宣伝文句、歓迎文、装飾字幕を置かない。操作名、固有の調査内容、量や状態、必要なエラーと消去・復元の説明は表示する。構造上の画面見出しと補助的な状態は支援技術に伝える。
4. **操作の反応だけを動かす。** 押下110ms、パネル165ms、場面の強調220ms。デスクトップの個別詳細は View Transition、スマホと縮小動作時は即時切替。場面切替はコントロールの位置を保つ。背景で動き続ける図は使わない。
5. **持ち替えを減らす。** モバイルの4画面は下部に固定し、検索、保存、LABへの追加、戻る位置を揃える。主要タッチ操作は44 CSS px以上。ボード内で離れた点を結ぶときは、ドラッグと始点・終点を選ぶ入力の両方を用意する。

研究の採用元は、題材に即した視覚階層を作る [Anthropic Frontend Design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) と、フォーカス・タッチ・動作を点検する [Vercel Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines)。ポインタの距離とターゲット形状は [Accot・Zhai](https://research.ibm.com/publications/refining-fitts-law-models-for-bivariate-pointing)、キーボード対応・動き・目標サイズは [WCAG 2.2](https://www.w3.org/TR/WCAG22/) を参照した。

## 視線・ポインタ・操作のシミュレーション

| タスク | 想定する注視の順序 | ポインタ、親指、キーボード |
| --- | --- | --- |
| 開いて分野を探す | 検索入力 → 明るい観測点 → 同色の分野と閲覧数 | マウスを点または行へ移すと双方が反応する。タッチはその場で選択。Tab は分野行を通り、選んだ後は結果件数に移る |
| 知っている名前を探す | 検索入力 → 結果数 → 固有名 | 整列した行の全幅を押せる。デスクトップの Ctrl／⌘ K から全体検索も開ける |
| 調査カードを読む | 固有名 → 保存・LABの2操作 → 図と原典 | 場面を変えても次のボタンが同じ位置に残る。戻ると前の調査行へ復帰する |
| ボードでつなぐ | ボード名 → 材料 → 選択中の材料・関係 | デスクトップはキャンバス、スマホは一覧を初期表示。材料を押したら編集できる。関係・やり直しはドラッグの精度に依存しない |
| 保存した構想を比較 | 保存と評価の件数 → 比較フィルター → 選んだ項目 | 下部ナビゲーションから親指で移動する。行の比較ボタンの押下状態と上部の比較内容を同期する |

注視の順序は設計仮説。視線を測定していない。Chrome のポインタ移動、タップ、フォーカスおよびスクロールで操作経路を検証する。

## 名前のある UI コンポーネント

| コンポーネント | 採用理由と取り込み方 |
| --- | --- |
| Toggle Button | 保存は独立したオン／オフ状態なので [Radix Toggle](https://www.radix-ui.com/primitives/docs/components/toggle) 1.1.19 の実装をそのまま使用。操作名は固定し、押下状態は `aria-pressed` が担う。設定の複数項目や絞り込みはネイティブのチェックボックスを使用。[WAI APG Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/) |
| Navigation bar | 4画面が同列で頻繁に行き来するため [Material 3 Navigation bar](https://m3.material.io/components/navigation-bar/overview) の配置と選択インジケーターを採用。見た目は本アプリの配色と市販端末の余白に合わせた。画面全体を切り替えるため `aria-current` を使用 |
| Dialog / Sheet | 背景無効化、Escape、フォーカストラップが必要な復元・編集に [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) をそのまま使用。コンテナの位置と色は本アプリに合わせた |
| Fade In、Fade Out、Spin | [Open Props animations](https://github.com/argyleink/open-props/blob/f39ab7c377a0e047f930982e3611bbc95254a260/src/props.animations.css) の3つのキーフレームと [Ease Out 3](https://github.com/argyleink/open-props/blob/f39ab7c377a0e047f930982e3611bbc95254a260/src/props.easing.css) の値を原形のまま収録。移動の識別が必要なデスクトップ詳細に [Chrome View Transitions](https://developer.chrome.com/docs/web-platform/view-transitions/same-document) を併用 |
| Canvas / Controls、アイコン | 配置したノードの座標を保つため [React Flow](https://reactflow.dev/examples) を継続使用。[Lucide](https://lucide.dev/license) の機能アイコンをそのまま使用 |

## 生成アイコン

| 調査 | 採用した判断 |
| --- | --- |
| Web [Google Design](https://design.google/library/evolving-google-identity) と [Pentagram の Mastercard](https://www.pentagram.com/work/mastercard/story) | 文脈を変えても使えるコンパクトな輪郭を先に決める。文字と細部を外し、形の空きと単色のコントラストで成立させる |
| YouTube [Aaron Draplin の制作デモ](https://www.youtube.com/watch?v=gVUVUoXrPzM) と [制作元の字幕](https://www.linkedin.com/learning/aaron-draplin-takes-on-a-logo-design-challenge/aaron-draplin-takes-on-a-logo-design-challenge-preview) | 別案を出して使用面で絞る。最初の軌道とポインタの組み合わせから、ひとつながりの開口部へ絞った。タブとアプリアイコンの縮小表示で輪郭を確認する |
| SNS [Pentagram の Intrinsic 紹介](https://www.linkedin.com/posts/pentagram_from-alphabet-incs-x-the-moonshot-factory-activity-7090767552485675008-m5yk) と [制作事例](https://www.pentagram.com/work/intrinsic/story) | 技術の振る舞いを形の出発点にする。Frontier Atlas では観測装置の開口部を取り、右上の欠けを未観測の方向にした |

生成した一色の開口部を `public/icons/atlas-192.png`、`atlas-512.png`、`atlas-maskable-512.png` に展開した。マスク用には余白を足し、Android の表示用に塗り足しを持たせる。アプリの模式図は `src/visuals.tsx` にあり、公開資料の関係・過程を例示する。

<details>
<summary>ImageGen に渡したプロンプト</summary>

Create the final original brand symbol and Chrome PWA icon for FRONTIER ATLAS, a precision scientific discovery atlas from the near future. Deliver one perfectly square opaque master PNG, one mark centered, with no text of any kind. Apply design methods (not visual references): one useful idea encoded in a single geometric silhouette, strong flat contrast, reduction to micro size first, optical balance, and an abstract form derived from a real instrument. The idea is a SCANNING APERTURE with a deliberate opening toward the upper right, the direction of still-unmeasured space. Construct a SINGLE connected flat silhouette: a broad nearly circular annular C arc with a single generous opening from approximately 1 to 3 o'clock, whose upper end steps sharply in once like a machined aperture; the lower arc terminal bends INWARD diagonally, forming a substantial integrated scan wedge pointing across the opening toward the upper-right horizon. The inner counter is mostly round with one clean diagonal boundary. Precise hard cuts and an optically balanced combination of curved arc and engineered straight geometry, stable and monumental, silk-screened mission equipment, elegantly considered industrial logomark. It should feel like an original special-purpose brand stamp, not visually evoke a mouse pointer, compass, common browser logo, letter G, generic rocket, generic planet, existing sci-fi franchise or existing brand. One foreground flat solid cold periwinkle (#A8B6FF), one perfectly flat uniform midnight ink full-bleed background (#0B1225). No other shapes or detached elements, gradients, lighting, texture, bevel, shadows, rings beyond the single main arc, adornment, words, marks below the logo, tile or corner rounding, presentation or mockup. Emblem centered optically, about 62% of total square width and height, foreground entirely within a 39%-of-canvas-radius circle centered on the square so it works as an Android maskable PWA icon. It should be instantly distinguishable at 16–24 pixels, the opening and diagonal cut must be generously sized. Pixel-clean geometric precision, flat identity export, one mark only.

</details>

## PWA とデータ境界

`public/manifest.webmanifest` が Chrome の独立ウィンドウとアイコンを指定する。`src/pwa.ts` は Chrome が提供するインストールプロンプトを操作から開き、Service Worker を登録する。公開ビルドが許可したファイル一覧と内容のハッシュを `scripts/build-pwa.mjs` が生成し、`src/pwa-worker.js` が公開カタログ、詳細、遅延ロードの LAB を含めて同じ版で提供する。新しい版は開いているウィンドウが閉じた後に有効になる。個人の記録と取り込んだカタログは IndexedDB に保持する。外部原典は原典のサイトにつながる。[Chrome のマニフェスト要件](https://developer.chrome.com/docs/lighthouse/pwa/installable-manifest) · [Service Worker のライフサイクル](https://web.dev/learn/pwa/service-workers)

通常タブと独立ウィンドウを併用する場合、保存は IndexedDB の同一トランザクション内で最新の記録に適用する。LAB も操作したノードと関係だけを更新する。ウィンドウに戻ると個人記録を読み直す。
