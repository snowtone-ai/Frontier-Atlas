# Frontier Atlas のデザインルール

Frontier Atlas では、調査を読み、材料をつなぎ、未来の構想を考え、記録に戻れる。どの画面を直接開いても、日本語の見出しと最初の操作で目的が分かるようにする。

## オリジナルのルール

1. **画面の目的、入口、補助操作の順に強弱をつける。** 初めて ATLAS を開く人には一枚の調査カードを案内する。探したい話題がある人は検索、分野を見渡したい人は地図を使える。地図は最大6分野を表示し、点と一覧を同じ番号で照合できる。外側の弧は閲覧済みの割合を表す。追加の分野は一覧から開ける。
2. **色に役割を割り当てる。** 背景 `#0B1225`、操作面 `#101A31`、本文 `#F2EDE2`、能動・フォーカス `#A8B6FF`。読み物の模式図は明るい面 `#EDF1F6` にまとめ、見る部分を選択状態と枠で示す。端末のシステム書体を使い、件数と進捗は桁揃えにする。
3. **知りたい順に情報を開く。** 調査カードは身近な問い、必要な用語、図の順に読み進める。研究で分かったことと、結論が通用する範囲を並べ、根拠と原典を次の段階に置く。保存・評価は読み進める途中でも使える。
4. **操作の反応だけを動かす。** 押下110ms、パネル165ms、場面の強調220ms。デスクトップの個別詳細は View Transition、スマホと縮小動作時は即時切替。場面切替はコントロールの位置を保つ。背景で動き続ける図は使わない。
5. **持ち替えを減らす。** モバイルの4画面は下部に固定し、検索、保存、LABへの追加、戻る位置を揃える。主要タッチ操作は44 CSS px以上。ボード内で離れた点を結ぶときは、ドラッグと始点・終点を選ぶ入力の両方を用意する。

研究の採用元は、題材に即した視覚階層を作る [Anthropic Frontend Design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) と、フォーカス・タッチ・動作を点検する [Vercel Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines)。ポインタの距離とターゲット形状は [Accot・Zhai](https://research.ibm.com/publications/refining-fitts-law-models-for-bivariate-pointing)、キーボード対応・動き・目標サイズは [WCAG 2.2](https://www.w3.org/TR/WCAG22/) を参照した。

### 視線と理解を支える研究

| 出典 | 観察・実験の対象 | Atlas での判断 |
| --- | --- | --- |
| [Rosenholtz, Li & Nakano (2007)](https://pubmed.ncbi.nlm.nih.gov/18217832/) | 画像内の色や向きなどの変化の混み合いを測る指標を提案し、主観評価や探索課題で検討した | 補助操作や管理パネルの強調を下げ、主要な入口と現時点の選択に強い色を割り当てる |
| [Pirolli & Card (1999)](https://doi.org/10.1037/0033-295X.106.4.643) | 人が手近な手掛かりから、次に得られる情報の価値を見積もるモデルを示した | 英語の空間名に日本語の目的を添え、アイコンの横に「材料を追加」「絞り込む」などの動作を表示する。構想には名前と短い内容を出す |
| [Mautone & Mayer (2001)](https://doi.org/10.1037/0022-0663.93.2.377) と [Mayer & Moreno (2003)](https://faculty.washington.edu/farkas/HCDE510-Fall2012/MayerMoreno9WaysToReduceCognitiveLoad.pdf) | 仕組みを教える実験では、構造の強調や前提となる部品の予習が、学んだ内容を新しい問題に応用する助けになった例がある | 問いを先に出し、用語は具体物や役割で説明する。図では選んだ部分だけを強調し、専門的な調査記録は読み手が開く |
| [Moreno & Mayer (1999)](https://doi.org/10.1037/0022-0663.91.2.358) と [Larkin & Simon (1987)](https://mechanism.ucsd.edu/bill/teaching/F12/cs200/Readings/larkin.whyadiagramissometimesworth.1987.pdf) | 雷の仕組みを教える実験では図と対応する文字を近くに置くと成績が改善した。後者は、推論に使う情報の位置がまとまると探索が減ることを例題で示した | 注記を対象に直接つけ、矢印に渡すものを書く。工程、比較、分岐、循環はそれぞれの関係に合わせて描く |
| [Mayer & Chandler (2001)](https://tecfa.unige.ch/tecfa/teaching/methodo/Mayer_Chandler01.pdf) | 雷の説明を区切って進めた群に応用問題で差が出た実験がある。記憶テストでは同様の差が出なかった | 読み手が図の説明を前後に進める。自動再生で説明が切り替わる前提を置かない |

上記の結果は各研究の対象・課題に依存する。Atlas への適用は設計判断であり、本アプリでの初回操作の成功率、読解結果、視線は利用者テストで測る指標となる。

## 視線・ポインタ・操作のシミュレーション

| タスク | 想定する注視の順序 | ポインタ、親指、キーボード |
| --- | --- | --- |
| 開いて分野を探す | 見出し → 初めての一枚、または検索・分野一覧 → 調査カード | マウスを点または行へ移すと双方が反応する。タッチはその場で選択。Tab は分野行を通り、選んだ後は結果件数に移る |
| 知っている名前を探す | 検索入力 → 結果数 → 固有名 | 整列した行の全幅を押せる。デスクトップの Ctrl／⌘ K から全体検索も開ける |
| 調査カードを読む | 問い → 用語と図 → 研究の結論と限界 → 根拠・原典 | 前後ボタンや図中の項目から説明を選ぶ。原典の見出しや参照箇所へフォーカスを移せる |
| ボードでつなぐ | 材料を追加 → 関係をつくる → 選択中の材料・関係 | デスクトップはキャンバス、スマホは一覧を初期表示。材料を押したら編集できる。関係・やり直しはドラッグの精度に依存しない |
| 保存した構想を比較 | 比較・傾向 → 一覧で2〜3件選ぶ → 評価を横に並べる | 下部ナビゲーションから親指で移動する。行の比較ボタンの押下状態と上部の比較内容を同期する |

注視の順序は設計仮説。視線を測定していない。Chrome のポインタ移動、タップ、フォーカスおよびスクロールで操作経路を検証する。

## 名前のある UI コンポーネント

| コンポーネント | 採用理由と取り込み方 |
| --- | --- |
| Toggle Button | 保存は独立したオン／オフ状態なので [Radix Toggle](https://www.radix-ui.com/primitives/docs/components/toggle) 1.1.19 の実装をそのまま使用。操作名は固定し、押下状態は `aria-pressed` が担う。設定の複数項目や絞り込みはネイティブのチェックボックスを使用。[WAI APG Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/) |
| Navigation bar | 4画面が同列で頻繁に行き来するため [Material 3 Navigation bar](https://m3.material.io/components/navigation-bar/overview) の配置と選択インジケーターを採用。見た目は本アプリの配色と市販端末の余白に合わせた。画面全体を切り替えるため `aria-current` を使用 |
| Dialog / Sheet | 背景無効化、Escape、フォーカストラップが必要な復元・編集に [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) をそのまま使用。コンテナの位置と色は本アプリに合わせた |
| Fade In、Fade Out、Spin | [Open Props animations](https://github.com/argyleink/open-props/blob/f39ab7c377a0e047f930982e3611bbc95254a260/src/props.animations.css) の3つのキーフレームと [Ease Out 3](https://github.com/argyleink/open-props/blob/f39ab7c377a0e047f930982e3611bbc95254a260/src/props.easing.css) の値を原形のまま収録。移動の識別が必要なデスクトップ詳細に [Chrome View Transitions](https://developer.chrome.com/docs/web-platform/view-transitions/same-document) を併用 |
| Canvas / Controls、アイコン | 配置したノードの座標を保つため [React Flow](https://reactflow.dev/examples) を継続使用。[Lucide](https://lucide.dev/license) の機能アイコンをそのまま使用 |

## ホーム画面のアプリアイコン

| 調査 | 採用した判断 |
| --- | --- |
| Web [Apple のアプリアイコン設計](https://developer.apple.com/design/human-interface-guidelines/app-icons/) と [Google Design](https://design.google/library/evolving-google-identity) | 観測窓を大きく据え、背景・地平線・金属の縁を異なる明度の面で重ねる。小さい表示では地平線と大きな輪郭で見分けられることを優先する |
| YouTube [Aaron Draplin の制作デモ](https://www.youtube.com/watch?v=gVUVUoXrPzM) と [制作元の字幕](https://www.linkedin.com/learning/aaron-draplin-takes-on-a-logo-design-challenge/aaron-draplin-takes-on-a-logo-design-challenge-preview) | 描いてから使用面で絞る。Chrome のタブ、32・48 pxの縮小、Android相当の丸いマスクで見え方を確認する |
| SNS [Pentagram の Intrinsic 紹介](https://www.linkedin.com/posts/pentagram_from-alphabet-incs-x-the-moonshot-factory-activity-7090767552485675008-m5yk) と [制作事例](https://www.pentagram.com/work/intrinsic/story) | 探索・計測の行為を絵の出発点にする。立体的な観測窓の奥に未知の地形と観測点を置く |

ImageGenで生成した観測窓を `public/icons/atlas-launcher-192.png`、`atlas-launcher-512.png`、`atlas-launcher-maskable-512.png` に展開した。通常版は窓を大きく見せ、Android のマスク用は背景を塗り足して窓を中心から半径40%の安全領域に収める。アイコンの地形は創作。アプリ内の `src/visuals.tsx` にある模式図は公開資料の関係・過程を例示する。[maskableアイコンの仕様](https://web.dev/articles/maskable-icon)

<details>
<summary>ImageGen に渡したプロンプト</summary>

Create ONE finished original launcher app icon for Frontier Atlas, for the actual home screen of Android and Chrome and Windows, a square 1024×1024 opaque raster asset from edge to edge. This is a full illustrated app tile, with visual depth, three dimensional form and a tightly framed scene. It should immediately suggest using a near-future surveying instrument to see uncharted terrain. Composition: one large, optically centered single thick circular optical viewport about 69 percent diameter, machined titanium with midnight indigo upper rim and frost silver lower inner bevel. Viewed straight on, so it has a dominant confident near-circle silhouette. The viewport opens onto a beautifully simple near-future aerial scan of an unknown world: one sweeping cobalt/periwinkle planetary horizon across the lower half, drawn as broad solid cool-blue illuminated relief, with just two substantial navy topographic ribbons on it, and one bright ice-white, slightly blue scan point / small hollow diamond on the right shoulder of that horizon. Upper half within the viewport is deep cobalt-black atmospheric depth with generous negative space. A single bright frosted-blue edge light on the upper left of the instrument makes the feature order clear, and the lower right edge is more subdued. Tiny tasteful material roughness only at 1024 px, strong simple tonal blocks at 48 px. The scene fills the optical viewport. The outer square background is a full-bleed, opaque gradient from black-indigo to midnight cobalt with only a hint of finely grained anodized texture, darker near edges, to separate from dark and light home-screen wallpaper. Keep all main artwork inside a centered circle of 38% canvas radius for Android adaptive masking. Create the kind of precise multilayer miniature object a world-class interface icon designer would art direct, in the tradition of crafted dimensional utility app icons, polished technically, restrained and non-toy, no imitation of any existing product. Crisp warm-cool rim separation with palette black-indigo, cobalt, cool periwinkle and ice-white. Not a flat brand mark, not a logo, no letterform, no rocket, no compass needle, no arrows, no stars or starfield, no words, no numbers, no monogram, no UI screenshot, no extra panels, no inset rounded rectangle border, no baked-in outer tile corners, no icon mockup, no background wallpaper, no outside shadow, no watermark. Render a high quality real launcher icon with clean contour and confident forms that one could still pick out at 32 px.

</details>

## PWA とデータ境界

`public/manifest.webmanifest` が Chrome の独立ウィンドウとアイコンを指定する。`src/pwa.ts` は Chrome が提供するインストールプロンプトを操作から開き、Service Worker を登録する。公開ビルドが許可したファイル一覧と内容のハッシュを `scripts/build-pwa.mjs` が生成し、`src/pwa-worker.js` が公開カタログ、詳細、遅延ロードの LAB を含めて同じ版で提供する。新しい版は開いているウィンドウが閉じた後に有効になる。個人の記録と取り込んだカタログは IndexedDB に保持する。外部原典は原典のサイトにつながる。[Chrome のマニフェスト要件](https://developer.chrome.com/docs/lighthouse/pwa/installable-manifest) · [Service Worker のライフサイクル](https://web.dev/learn/pwa/service-workers)

通常タブと独立ウィンドウを併用する場合、保存は IndexedDB の同一トランザクション内で最新の記録に適用する。LAB も操作したノードと関係だけを更新する。ウィンドウに戻ると個人記録を読み直す。
