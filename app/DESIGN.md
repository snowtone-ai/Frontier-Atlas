# Frontier Atlas の設計と採用台帳

探査観測所の静けさと、科学館で自分で動かせる展示を組み合わせた。最初に氷棚の奥行きで目を引き、左側の見出しと明色のボタンから研究地図へ入れる。詳細はビジュアル、同じ場所で切り替える観測条件、右側の次の行動を大きな三つの視覚単位にした。技術名は小さい英文ラベル、判断に必要な日本語の見出しは明朝、操作・根拠は読み慣れた端末標準のゴシックとした。

## 視線・カーソル・操作の仮説

| 場面 | 目が止まる場所と次の行動 | カーソル・キーボード・タッチ |
| --- | --- | --- |
| 初回 | 左の見出し → 絞り込まれた主ボタン → 調査領域の見出し。写真風の右側にある無人機から興味を持った人は隣の実カードへ | 地図ボタンが見出し下に残る。押すとセクションをフォーカスし、次のTabは探索操作へ。右上の検索はCtrl+Kでも開く |
| 分類 → 詳細 | 地図の分類名と件数 → 一覧の固有名 → 図の選択段階 → 根拠 | 地図と行は面全体で押せる。詳細から戻ると同じ行と付近のスクロールへ。モバイルは4空間を常に表示 |
| 詳細 → LAB | 図の変化 → 右の保存・追加・原典 → 次の材料 | 線の先端を正確にドラッグする操作に加え、始点と終点をフォームから選べる。追加した材料はトーストからボードを開ける |
| WORLDS → COLLECTION | 場面の意味 → 自分ができること → 面白さと実現意欲 → 比較 | 場面切替は同じ列の固定位置。評価は各軸を独立して保存。比較は選択中の項目を見出し付きで並べる |

見出しで走査できる構成は [NN/gの視線追跡研究](https://www.nngroup.com/articles/layer-cake-pattern-scanning/) を参考にした。注視点の推定はブラウザ内の導線設計であり、利用者の視線を収集していない。ターゲット面積と連続作業での移動距離は [Accot・Zhaiの二次元ポインティング研究](https://research.ibm.com/publications/refining-fitts-law-models-for-bivariate-pointing) と [WCAG 2.2の目標サイズ](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) を参照した。主要な操作は概ね42〜44 CSS px、行選択は46〜52 CSS px。アイコンの意味はフォーカス・ラベルでも伝える。

## UIとモーションの選定

| コンポーネント | 比較と確認 | 適用とコスト |
| --- | --- | --- |
| Press feedback、segmented controls、focus | [Apple HIGのモーション原則](https://developer.apple.com/design/human-interface-guidelines/motion)、[WAIのモーダル操作](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)を参照 | ネイティブボタンをカード全体で押せる面にし、aria-pressedと可視フォーカスを併設。100ms前後で押下に反応 |
| Container transform、shared element、scene crossfade | [Motion layout](https://motion.dev/docs/react-layout-animations)、[MotionのRadix実デモ](https://examples.motion.dev/react/radix-dialog)、[ChromeのView Transition実装例](https://developer.chrome.com/docs/web-platform/view-transitions/same-document)、[MDN原典とSPAデモ](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using) | MotionはMITの参考事例。アプリでは標準のView TransitionとCSSを使用。旧ブラウザ・縮小動作時は即時更新。シャドウや全画面パララックスを使わず、図の強調と注視点を同期 |
| Dialog、focus trap、return focus | [Radix Dialog原典・デモ・実装](https://www.radix-ui.com/primitives/docs/components/dialog)、[リポジトリとライセンス](https://github.com/radix-ui/primitives/blob/main/LICENSE)、[WAI APG](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) | Radix Dialog 1.3.2（MIT）を選び、ファイル取り込み・編集・復元の確認に使用。背景の無効化、Escape、フォーカスを共通化 |
| Infinite canvas、controlled nodes、pan/zoom | [React Flowの機能・実デモ](https://reactflow.dev/examples)、[v13の移行と変更](https://xyflow.com/blog/react-flow-13-major-release)、[MIT原典](https://github.com/xyflow/xyflow/blob/main/LICENSE)、[Cytoscape.jsのUI・API](https://js.cytoscape.org/) | ノードの移動と編集向けにReact Flow 13.0.3を採用。React 19対応。LABへ入るまで専用チャンクを読み込まない。Cytoscapeの力学的配置は知識の関連を読み取る候補。LABでは手で置いた位置を優先 |
| Icons | [Lucideアイコンとライセンス](https://lucide.dev/license) | lucide-react 0.577.0の必要なアイコンを使用。ISCとFeatherのMIT通知を配布。補助アイコンには操作名を併記 |

トークンは `styles.css` の `--fast`、`--panel`、`--scene`、`--route`、`--ease`。押下105ms、パネル180ms、図の強調240ms、空間移動290ms。ドラッグはポインタに直接追従し、画面遷移の完了までリンクをロックしない。手動の縮小動作とOS設定の両方を受け付ける。

## 画像と図

- `public/images/under-ice.webp` と `under-ice-small.webp` は、Codex内蔵ImageGenで作った画像を WebP と2サイズに変換した構想画。実機写真、観測データ、科学的な断面図として扱わない。氷棚を潜航する架空の小型探査機、暗い海水、青い天井、右寄りの機体と左側の余白を指定。アプリ内と公開トップで由来を表示する。外部画像配信ゼロ。
- `src/visuals.tsx` の図は自作。氷と海の断面、火山の観測位置、軌道と地上の工程、巻物の仮想展開、配電や水の流れを模式化する。寸法、座標、測量値を含まない図には縮尺や定量結果を付けない。原典のURLは各公開カードの出典に入っている。
- React、Radix、React Flow、Lucideとその配布依存のライセンスは公開ビルドにも収録。端末のシステムフォントを使用し、フォントファイルは配布しない。


## 操作観察

- ブラウザで ATLAS の地図入口、一覧、検索結果、図の条件切替、原典、戻るを順にクリックした。クリック中心を実際のイベント対象と照合し、戻ったときのスクロール位置とフォーカスを確認した。幅390 CSS pxではエミュレートしたタッチで図を切り替え、LABの一覧から材料を開いた。
- 探索一覧は固有名を左に置き、タップは行全体で受ける。図の選択肢は下辺に固定し、段階が変わっても次の操作位置を保つ。検索中は一覧へ切り替わり、現在の条件と件数を表示する。
- Chromeで公式デモを操作した。React Flowのボード保存・復元とRadixのEdit profileダイアログを確認し、Native View TransitionはWindows版Chromeの製品上で共有タイトル・高速遷移・縮小動作を検証した。LCP、長い処理、視覚位置のずれ、操作遅延を記録するローカル計測は [web.devのINPガイド](https://web.dev/articles/inp) に従い、現地の利用者データと区別した。
