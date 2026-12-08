# 看板娘は酔わせたい（試作）

日本酒テーマの1対1カードバトル。自分専用の試作（公開・配布しない）。GitHub Pages で開き、PWA としてスマホのホーム画面に追加できる。

## 遊ぶ
- ローカル確認: `python3 -m http.server 8000` → http://localhost:8000/
- GitHub Pages: リポジトリ（仮名 `yowasetai`）に push → Settings › Pages › Branch: `main` / root。
  スマホで開いて「ホーム画面に追加」で全画面起動（iOS は共有メニューから）。

## ファイル
| ファイル | 役割 |
|---|---|
| `js/data.js` | **数値・カード31種・敵3人・初期デッキ**（調整はここだけ） |
| `js/dialogues.js` | セリフ45本（**仮文**。本物に差し替え可） |
| `js/engine.js` | 戦闘ルール本体（UI非依存） |
| `js/ui.js` / `style.css` | 画面・演出・図鑑・デッキ編集・保存 |
| `js/audio.js` | BGM/SE。`assets/audio/` に置けば鳴る（未配置は無音） |
| `service-worker.js` | オフライン対応。ファイル更新時は `VERSION` を上げる |
| `sim/sim.js` | 簡易ボットの勝率確認 `node sim/sim.js 2000` |

## 保存（localStorage）
`yowasetai.notes.v1`（利き酒ノート）／`yowasetai.deck.v1`（デッキ）／`yowasetai.settings.v1`（設定）／`yowasetai.unlocked.v1`（解放済みカード）

## 仕様の解釈メモ（叩き台）
- 酔いの抜け（−1）は手番開始時、積み酒の発現の後。帯の判定はその後。
- 相手ほろ酔い以上で、耐性（獺祭の辛口）が半分に弱まる（倍率 0.5→0.75、`CONFIG.resistMultHoro`）。
- 酩酊以上の相手には獺祭の「肴」による半減が効かない。肴の半減は次の酒1枚に適用。
- 利き酒(しらふ)は「弱点」と「その次の勧め」を表示。弱点は未判明なら「？」で、弱点の系統の酒を当てても判明する。
- 赤武の系統封じは戦闘開始時にランダム、「系統封じを変える」で入れ替わる。弱点は3ターンごとに移ろい、判明状態は戻る。
- 澪の毎ターン−1は、敵の行動の直前に適用。
- カード名は形態ごとに変えられる（`data.js` の各カードに `names:{s,h,m}` を足す）。現状は全形態で同名。

## 育成（カード解放）
- 初期は基本カード10種のみ。敵に勝つと、その敵の報酬プール（`data.js` の `REWARDS`）から未解放カードが最大3択で出て、1枚解放（再戦でも取得可、取り切った敵では出ない、敗北時は報酬なし）。
- デッキ編集は解放済みカードから10枚ちょうど、同名2枚まで。未解放は「未解放・○○の報酬」と表示。
- タイトルの「進行リセット」で解放状況とデッキを初期化（利き酒ノートは残る）。
- 難易度の目安（`node sim/sim.js 3000`）：初期デッキ 澪90〜100%／獺祭50〜70%／赤武10〜30%、フル解放デッキ 赤武50〜70%。

## カード絵の差し替え
通常は `js/cardart.js` のインラインSVG（モチーフ）＋系統カラーの背景で表示。`assets/cards/<カードID>.png` を置くと、**SVGより優先**して表示される（手札・カード詳細・ノートの詳細シート）。
- 推奨サイズ：横長 64:46 に近い比率（例 640×460）。`object-fit: cover` で切り抜かれる。
- 拡張子を変える場合は `js/cardart.js` の `ART_EXT`。画像が無いIDは1回だけ確認して以後は確認しない。
- 置いたら `service-worker.js` の `VERSION` を上げるとスマホのキャッシュが更新される。

| ファイル名 | カード | 種類 |
|---|---|---|
| `assets/cards/101.png` | 大吟醸・冷酒 | 銘柄 |
| `assets/cards/102.png` | 大吟醸・ひや | 銘柄 |
| `assets/cards/103.png` | 大吟醸・熱燗 | 銘柄 |
| `assets/cards/104.png` | 吟醸・冷酒 | 銘柄 |
| `assets/cards/105.png` | 吟醸・ひや | 銘柄 |
| `assets/cards/106.png` | 吟醸・温燗 | 銘柄 |
| `assets/cards/107.png` | 純米・冷酒 | 銘柄 |
| `assets/cards/108.png` | 純米・ひや | 銘柄 |
| `assets/cards/109.png` | 純米・熱燗 | 銘柄 |
| `assets/cards/110.png` | 本醸造・冷酒 | 銘柄 |
| `assets/cards/111.png` | 本醸造・ひや | 銘柄 |
| `assets/cards/112.png` | 本醸造・熱燗 | 銘柄 |
| `assets/cards/113.png` | スパークリング | 銘柄 |
| `assets/cards/114.png` | 貴醸酒 | 銘柄 |
| `assets/cards/115.png` | 低アルコール酒 | 銘柄 |
| `assets/cards/116.png` | 秘蔵の大吟醸 | 銘柄 |
| `assets/cards/13.png` | もっきり注ぎ | 注ぎ方 |
| `assets/cards/14.png` | 献杯 | 注ぎ方 |
| `assets/cards/15.png` | 回し飲み | 注ぎ方 |
| `assets/cards/16.png` | 一気あおり | 注ぎ方 |
| `assets/cards/17.png` | 徳利の追加 | 注ぎ方 |
| `assets/cards/18.png` | ラストオーダー | 注ぎ方 |
| `assets/cards/19.png` | 枝豆 | 肴 |
| `assets/cards/20.png` | 塩辛 | 肴 |
| `assets/cards/21.png` | 刺身の盛り合わせ | 肴 |
| `assets/cards/22.png` | 漬物の盛り合わせ | 肴 |
| `assets/cards/23.png` | 和らぎ水 | 水・場 |
| `assets/cards/24.png` | お冷やの追加 | 水・場 |
| `assets/cards/25.png` | 付き合い酒（乾杯） | 水・場 |
| `assets/cards/26.png` | 利き酒 | 水・場 |
| `assets/cards/27.png` | 酔いが回る | 水・場 |
| `assets/cards/28.png` | 止めの燗 | 水・場 |
| `assets/cards/29.png` | お品書きをめくる | ドロー |
| `assets/cards/30.png` | 大将のおすすめ | ドロー |
| `assets/cards/31.png` | 相席の縁 | ドロー |

## 保存データについて
銘柄カードを16種に入れ替えた際、旧銘柄（旧ID 1〜12）は廃止。保存データに旧IDが残っていても無視され、デッキが無効なら初期デッキに戻る。旧銘柄の解放は引き継がれない（注ぎ方・肴・水カードは引き継ぎ）。
