# 🎮 AIクイズスタジオ「ポケモンクイズバトル」設計書

> **企画担当：クイズ番組ディレクター（AIクイズ考案者）**
> **対象：ブートキャンプ開発プロジェクト**

---

## 1. プロジェクト概要

### 1.1 コンセプト
ポケモンを題材にした **3人制クイズ番組型AIクイズゲーム**。
**出題者1人 + 回答者2人** の3人構成で、本物のクイズ番組のように
「司会進行する人」と「回答を競う人」を分離し、臨場感と公平性を両立する。
AIが問題を自動生成し、視覚（シルエット）と聴覚（鳴き声）の両面から
「子どもから大人まで」家族で楽しめる体験を提供する。

### 1.2 キャッチコピー案
> 「きみは出題者？それとも挑戦者？声と影でポケモンを当てろ！」

### 1.3 想定シーン
- **親が出題者・子ども2人が回答者** の家族団らん（本作のメイン想定）
- きょうだいの勝負をパパ／ママが司会進行
- おじいちゃんおばあちゃんが出題役、孫2人が挑戦者
- 友人同士で出題者を持ち回りせず、1人が継続してホストを務める

---

## 2. 役割構成と登場人物

本作は **1画面・3人** を基本とする。

### 2.1 登場人物

| 役割 | 人数 | 主な役割 | 想定人物 |
|---|---|---|---|
| 🎙 **出題者（ホスト）** | 1人 | 司会進行／ズーム停止／口頭回答の正誤判定／次問への進行操作 | 親・年長者 |
| 🔵 **回答者P1** | 1人 | 早押しボタン／選択肢タップ／口頭回答 | 子ども・挑戦者 |
| 🔴 **回答者P2** | 1人 | 早押しボタン／選択肢タップ／口頭回答 | 子ども・挑戦者 |

> **設計ポリシー：出題者は基本的に変更しない**（持ち回り制ではない）。
> 同じホストが続投することで、判定基準がブレず、演出の連続性が保たれる。

### 2.2 回答者のターゲット層

| 区分 | 年齢 | 想定知識量 | 楽しみ方 |
|---|---|---|---|
| キッズ | 6〜10歳 | 第1〜最新世代の人気ポケ | 鳴き声・シルエット中心 |
| ジュニア | 11〜15歳 | 数百種類を識別可能 | タイプ相性・進化系統 |
| アダルト | 16歳以上 | 初代世代が中心 | レトロ問題・トリビア |
| ガチ勢 | 全年齢 | 図鑑コンプ級 | 種族値・特性・隠れキャラ |

> **設計ポリシー**：2人の回答者が**異なる世代・知識量**でも盛り上がれるよう、
> 難易度を「個別」に設定できるハンディキャップ機能を必須とする。

### 2.3 入力デバイスの想定（1画面構成）

| 役割 | 主な入力手段 | 補助入力 |
|---|---|---|
| 出題者 | キーボード / マウス | スペースキー（ズーム停止）、1/2キー（P1/P2正解） |
| 回答者P1 | キーボード「Q」（早押し）／画面左の選択肢タップ | 口頭回答 |
| 回答者P2 | キーボード「P」（早押し）／画面右の選択肢タップ | 口頭回答 |

> 将来的にはスマホを早押しボタン代わりに使う構成にも拡張可能。

---

## 3. ゲームモード

### 3.1 メインモード「3人クイズ番組モード」
- **出題者1人 × 回答者2人** による同時早押しバトル
- 出題者は進行とジャッジに専念（正解/不正解をボタンで判定）
- 先取制（X勝先取）or 全N問制 を選択可能
- BGM・効果音つきのクイズ番組風演出
- 同一端末・1画面で完結

### 3.2 サブモード
| モード名 | 内容 |
|---|---|
| 🏆 タイムアタック | 制限時間内の正解数を2人で競う |
| 🎯 ハンデ戦 | 回答者の年齢差に応じて出題難易度を個別調整 |
| 🎲 ランダム10問 | 全カテゴリからランダムに出題 |
| 📚 図鑑制覇モード | 世代別・タイプ別に出題 |
| 👨‍👩‍👧 ファミリーモード | 出題者が全問を手動で判定（口頭回答を重視） |

---

## 4. クイズ出題形式（コア仕様）

本作のメインは **「部分拡大シルエット × 鳴き声」のハイブリッド出題** に統一する。
視覚と聴覚の両方のヒントを組み合わせることで、得意分野が異なる2人でも公平に競い合える。

### 4.1 出題ステップ（1問あたり12秒想定）

```
┌─────────────────────────────────────────────────┐
│ STEP 1: 鳴き声フェーズ（0〜3秒）                │
│   🔊 鳴き声を1回再生                            │
│   画面：体の特徴部位を 4倍ズームの黒シルエット │
│   → ここで早押し正解 = 最高得点                 │
├─────────────────────────────────────────────────┤
│ STEP 2: 連続ズームアウトフェーズ（3〜12秒）     │
│   🎨 シルエットが時間経過で滑らかに縮小         │
│      体の一部 ────────→ 全身が見える            │
│   → 早く答えるほど高得点                        │
├─────────────────────────────────────────────────┤
│ STEP 3: タイムアップ（12秒）                    │
│   ❌ 0pt、相手にチャンスが移る                  │
└─────────────────────────────────────────────────┘
```

### 4.2 連続ズームアウト・アニメーション仕様 🆕

シルエットの拡大率は **時間に対して連続的（滑らかなアニメーション）に変化** する。
段階的な切り替えではなく、ジワジワと全体像が見えてくる演出。

```
ズーム倍率
  4.0x ┤●─╮
       │   ╲___
  3.0x ┤       ╲___
       │           ╲___
  2.0x ┤               ╲___
       │                   ╲___
  1.0x ┤                       ╲──●（全身）
       └─┬───┬───┬───┬───┬───┬───┬→ 時間
         0   2   4   6   8   10  12秒
```

| パラメータ | 値 |
|---|---|
| 開始ズーム倍率 | 4.0倍（体の一部のみ） |
| 終了ズーム倍率 | 1.0倍（全身シルエット） |
| 補間方式 | ease-out（最初は速く、後半はゆっくり） |
| アニメーション開始 | 鳴き声再生終了直後（約3秒） |
| アニメーション尺 | 9秒（3〜12秒の間で滑らかに） |
| 切り出し中心 | **自動バウンディングボックス検出＋ランダム位置の矩形切り出し**（§付録Aの画像処理アルゴリズム参照） |

> **演出意図**：「あ、見覚えある形…」と少しずつ視覚情報が増え、
> プレイヤーの「分かった！」のタイミングを **連続的に作り出す**。

### 4.3 ⏸ ズーム停止機能（出題者ポーズ） 🆕

競技者が回答を口にしている間、ズームアウトが進んでヒントが増えるのは不公平。
そこで **「拡大表示を任意のタイミングで止める」機能** を提供する。

#### 3つの停止トリガー

| トリガー | 発火条件 | 用途 |
|---|---|---|
| **🔘 自動停止** | プレイヤーが早押しボタンを押した瞬間 | 公平性の自動担保（早押し時の難易度を固定） |
| **👤 手動停止（出題者）** | 出題者画面の「⏸ ズーム停止」ボタン | 競技者が口頭で答え始めたとき／PCがもたついたとき |
| **⌨ キーボード** | スペースキー（ホスト操作） | ボタンを押すより素早く止めたいとき |

#### 停止後の動作フロー

```
通常進行（ズーム継続中）
  │
  ├─ プレイヤーAが早押し or 出題者がポーズ
  │     ↓
  │   🛑 ズームが現在の倍率で完全フリーズ
  │     ↓
  │   タイマーも一時停止（残り時間を保存）
  │     ↓
  │   プレイヤーAが回答（口頭 or タップ）
  │     ↓
  │  ┌─────────────────┬─────────────────┐
  │  ↓                 ↓                 ↓
  │ 正解              不正解           回答せず
  │  ↓                 ↓                 ↓
  │ 図鑑点灯・        ペナルティ        ▶ 再開ボタン
  │ 説明読み上げ      相手にチャンス    ズーム継続
  │                   ▶ 再開ボタンで
  │                   残り時間スタート
```

#### 出題者画面のコントロール（ホストパネル）

```
┌─────────────────────────────────────┐
│  🎙 HOST: おかあさん                 │
├─────────────────────────────────────┤
│  現在のズーム倍率: 2.8x  残り: 6.4s │
│                                     │
│   進行:                             │
│   [SPACE: ⏸ ズーム停止] [▶ 再開]    │
│   [⏭ 次の問題]  [⏮ 答えを見る]     │
│                                     │
│   ─── 🔵 P1 ジャッジ ───────────     │
│   [1キー: ⭕正解] [2キー: ❌不正解]  │
│                                     │
│   ─── 🔴 P2 ジャッジ ───────────     │
│   [9キー: ⭕正解] [0キー: ❌不正解]  │
│                                     │
│   [🎤 鳴き声もう一度] [💡 ヒント]    │
└─────────────────────────────────────┘
```

#### キーボードショートカット一覧（出題者向け）

| キー | 機能 |
|---|---|
| `SPACE` | ズーム停止／再開トグル |
| `ENTER` | 次の問題へ進む |
| `1` / `2` | P1 正解 / P1 不正解 |
| `9` / `0` | P2 正解 / P2 不正解 |
| `R` | 鳴き声をもう一度再生 |
| `H` | ヒントを出す |
| `ESC` | 一時メニュー（中断・設定） |

> **使い方の例**：
> - 子どもが口頭で「ピカチュウ！」と叫んだ瞬間に出題者が `SPACE` で停止 → `1` キーでP1正解
> - 曖昧な回答（「ピッカ…なんか」）には出題者の裁量で ⭕/❌ を判定
> - 回答者の手挙げで出題者が即停止して指名、その後キーで判定

#### 停止中のUI表示
- シルエット周囲に **赤いPAUSEリング** がパルス表示
- タイマーに「⏸ PAUSED」のラベル
- 効果音「ピッ」（停止時）／「ピロッ」（再開時）

### 4.4 早押しと得点の関係

獲得倍率は **停止された瞬間のズーム倍率** に応じて連続的に決まる。

| 停止時のズーム倍率 | 表示状態の目安 | 獲得倍率（目安） |
|---|---|---|
| 4.0x（最大ズーム） | 体の一部のみ | ×3.0 |
| 3.0x | 部分が広く見える | ×2.33 |
| 2.0x | 半身ぐらい | ×1.67 |
| 1.5x | ほぼ全身 | ×1.33 |
| 1.0x（最小） | 全身シルエット | ×1.0 |

> **計算式（§付録Iに実装）**：`倍率 = 1.0 + ((zoom - 1.0) / 3.0) × 2.0`
> 連続式なので「2.7倍で止めた」なら ×2.13 のように線形で計算。上記表はあくまで目安。

### 4.5 難易度調整パラメータ

| 難易度 | 鳴き声 | 開始ズーム倍率 | ズーム速度 | 選択肢 |
|---|---|---|---|---|
| ★ キッズ | 通常再生・2回まで | 3.0x | やや速め（早く全身に） | 4択 |
| ★★ ふつう | 通常再生・1回 | 4.0x | 標準 | 4択 |
| ★★★ むずかしい | 0.5秒だけ | 6.0x | やや遅め | 6択 |
| ★★★★ ガチ | 加工音（速度変更等） | 8.0x | 遅い（最後まで小さい） | フリー入力 |

### 4.6 出題ポケモンの選定ロジック 🆕

本作は **「難易度別プールからのランダム抽選」** を基本とする。
AIが過度に介入せず、毎回新鮮な驚きを生む。

#### 基本ルール

```
① 回答者の難易度を確認
  ↓
② その難易度に対応する「出題プール」から候補を抽出
  ↓
③ セッション内で既に出題済みのポケモンを除外
  ↓
④ 残った候補から 完全ランダムで1体 を選出
  ↓
⑤ そのポケモンを出題
```

#### 難易度別の出題プール

| 難易度 | 対象ポケモン | 母数の目安 | 例 |
|---|---|---|---|
| ★ キッズ | §付録Hの「キッズ厳選リスト150体」（ハードコード） | 150 | ピカチュウ・カビゴン・イーブイ等、誰でも知っているポケモン |
| ★★ ふつう | 世代1〜5（**図鑑番号 1〜649**）全体 | 649 | 2010年代までの有名世代すべて |
| ★★★ むずかしい | 世代1〜9（**図鑑番号 1〜1025**）全体 | 1025 | 全国図鑑ほぼ全て |
| ★★★★ ガチ | 世代1〜9（1〜1025）＋ **人気度の逆数で重み付け** | 1025 | マイナー枠ほど頻出 |

> プールは JSON設定 `public/data/pools/{difficulty}.json` に保存し、差し替え可能な構造。
> 具体的な生成ルール・キッズ150体のID列挙・ガチの重み計算は **§付録H** に完全掲載。

#### セッション内の重複制御

| 状況 | ルール |
|---|---|
| 通常 | 同一セッション内で同じポケモンは2回出題しない |
| プール枯渇時 | 全ポケモン出題済みの場合、自動で難易度プールを広げる |
| マイ図鑑対応 | 設定で「既に捕獲済みのポケモンは出題頻度を下げる」も選択可 |

#### 2人の難易度が違う場合（ハンデ戦）

出題ごとに **どちらの難易度で出すかを交互に切り替える** 方式を採用。

```
Q1: P1の難易度プールから → P1得意領域
Q2: P2の難易度プールから → P2得意領域
Q3: P1の難易度プールから
...
```

> これにより、双方が **「自分の得意分野で輝ける」** 瞬間を均等に得られる。
> 先取り制の場合は両者に同じ回数チャンスが回る。

#### AIの介入範囲（最小限）

ランダム抽選を基本としつつ、AIは次の **補助的な役割** のみ担当：

| AIの役割 | 内容 |
|---|---|
| 🎯 重み調整 | 回答者の連続正解で出題プールの難度をわずかに引き上げ（DDA） |
| 🖼 拡大部位の選定 | **不要（自動アルゴリズムで処理）**。透過PNGのバウンディングボックスを検出し、その内部からランダム矩形を切り出す（§付録A） |
| 📝 説明文の整形 | §6.4 の読み上げ用に平易な1文を選ぶ |
| 🎙 解説の生成 | 正解後のトリビア語り |

> **「どのポケモンが出るか」の選定は AI ではなくランダム抽選** が原則。
> AI は「出題の演出」と「補助情報」に専念することで、
> 毎回の出題に対する **プレイヤーの予測不可能性（公平なサプライズ感）** を担保する。

### 4.7 将来拡張の余地（v2以降）
進化系統・タイプ当て・トリビアなどは、コア体験が固まった後の追加モードとして温存。

---

## 5. ゲームフロー

```
┌─────────────────────────────────────────┐
│ ① タイトル画面                          │
│   「PRESS START」                        │
└────────────────┬────────────────────────┘
                 ↓
┌─────────────────────────────────────────┐
│ ② 役割・プレイヤー設定                  │
│   ・出題者名（ホスト）                   │
│   ・回答者P1名 + 難易度                  │
│   ・回答者P2名 + 難易度                  │
│   ※出題者は以降固定                      │
└────────────────┬────────────────────────┘
                 ↓
┌─────────────────────────────────────────┐
│ ③ モード選択                            │
│   VS / タイムアタック / ハンデ戦 など   │
└────────────────┬────────────────────────┘
                 ↓
┌─────────────────────────────────────────┐
│ ④ 出題数 / 制限時間の確認               │
└────────────────┬────────────────────────┘
                 ↓
┌─────────────────────────────────────────────────┐
│ ⑤ クイズ出題ループ（全N問）                     │
│   ┌────────────────────────────────────────┐    │
│   │ 🎙 出題者が「NEXT」ボタンで問題開始    │    │
│   │ → 鳴き声再生                           │    │
│   │ → シルエット連続ズームアウト開始       │ xN │
│   │ → 回答者の早押し or 出題者がスペース   │    │
│   │   でズーム停止                         │    │
│   │ → 回答者が選択 or 口頭で回答           │    │
│   │ → 出題者が ⭕❌ で正誤判定             │    │
│   │ → ✨🗒 図鑑ライティング演出（正解時）  │    │
│   │ → AI解説・読み上げ → 加点              │    │
│   └────────────────────────────────────────┘    │
└────────────────┬────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────┐
│ ⑥ 結果発表                              │
│   勝者演出 / スコア / 今日のコレクション│
└────────────────┬────────────────────────┘
                 ↓
┌─────────────────────────────────────────┐
│ ⑦ リプレイ or ホームへ                  │
└─────────────────────────────────────────┘
```

---

## 6. 🌟 ポケモン図鑑ライティング演出（最重要UX）

> 本作の **「気持ちいい瞬間」** の核となる演出。
> 正解した瞬間、画面の図鑑エリアにいる該当ポケモンが
> 黒シルエット → 色付きカラーイラストへと **「カチッと点灯」** する。

### 6.1 演出フロー

```
【出題前】                   【出題中】                    【正解後】
┌─────────────┐              ┌─────────────┐              ┌─────────────┐
│ 🟦 図鑑      │              │ 🟦 図鑑      │              │ 🟦 図鑑      │
│ ┌───┬───┐   │              │ ┌───┬───┐   │              │ ┌───┬───┐   │
│ │👤 │👤 │   │   出題       │ │👤 │👤 │   │   正解!     │ │⚡ │👤 │   │
│ │👤 │👤 │   │  ───────→   │ │👤 │👤 │   │  ───────→  │ │👤 │👤 │   │
│ │👤 │👤 │   │              │ │👤 │👤 │   │              │ │👤 │👤 │   │
│ └───┴───┘   │              │ └───┴───┘   │              │ └───┴───┘   │
│ 暗いシルエット│              │ 一部点滅     │              │ カラー点灯！ │
└─────────────┘              └─────────────┘              └─────────────┘
                                                          ✨ピカッ＋効果音
```

### 6.2 演出の詳細パラメータ

| 要素 | 内容 |
|---|---|
| **ライティング速度** | 0.4秒で暗→明にフェード（速すぎず遅すぎず） |
| **発光色** | プレイヤー1=青、プレイヤー2=赤（誰が捕まえたか分かる） |
| **効果音** | 「ピロリン♪」＋電子音「カチッ」 |
| **拡大演出** | 該当スロットが一瞬1.2倍にズーム後、定位置に戻る |
| **背景演出** | 一瞬だけ画面全体に発光リング（白フラッシュ控えめ） |

### 6.3 図鑑エリアの仕様

```
┌──────────────────────────────────────────────────┐
│ [P1: ナナミ 1200pt]      [P2: タロウ 980pt]       │
├────────────────────────────┬─────────────────────┤
│                            │ 🗒 ポケモン図鑑      │
│   🐾 部分拡大シルエット     │ ┌──┬──┬──┬──┬──┐  │
│                            │ │⚡│👤│👤│🔵│👤│  │
│   ⏱ のこり: 8秒            │ ├──┼──┼──┼──┼──┤  │
│                            │ │👤│🔴│👤│👤│⚡│  │
│ [① ピカチュウ][② ライチュウ]│ ├──┼──┼──┼──┼──┤  │
│ [③ ピチュー  ][④ プラスル  ]│ │👤│👤│🔵│👤│👤│  │
│                            │ └──┴──┴──┴──┴──┘  │
│                            │ 捕獲数: 6/15        │
└────────────────────────────┴─────────────────────┘
```

### 6.4 🔊 図鑑説明文の読み上げ機能（音声ナレーション）

図鑑が点灯した瞬間、画面には **ポケモン図鑑の説明文** が表示され、
**司会者AIの声でそのまま読み上げ** られる。
これにより、本物の「ポケモン図鑑を開いた体験」を再現する。

#### 演出シーケンス

```
正解！
  ↓ (0.0s)
✨ 図鑑スロットが暗→明にフェード（0.4s）
  ↓ (0.4s)
🗒 説明文パネルがスライドイン
  ┌─────────────────────────────────────────┐
  │ No.025  ピカチュウ  でんきタイプ          │
  │ ─────────────────────────────────────── │
  │ ほっぺたの りょうがわに ちいさい でんき   │
  │ ぶくろを もつ。ピンチに なると ほうでん   │
  │ する。                                    │
  └─────────────────────────────────────────┘
  ↓ (0.6s)
🎙 ナレーション読み上げ開始（TTS）
  ↓
出題者が「⏭ 次の問題」を押すまで説明文を維持
（AUTO設定時は読み上げ完了後3秒で自動進行）
```

#### 表示する説明文の項目

| 項目 | 例 |
|---|---|
| 図鑑番号 | No.025 |
| 名前（読み仮名つき） | ピカチュウ |
| タイプ | でんき |
| 分類 | ねずみポケモン |
| 図鑑説明文（フレーバーテキスト） | 「ほっぺたの りょうがわに……」 |
| 身長・体重 | 0.4m / 6.0kg |

#### 読み上げの仕様

| 設定項目 | 内容 |
|---|---|
| **読み上げ対象** | 名前 → タイプ → 図鑑説明文 の順に連続再生 |
| **声色（TTS声優）** | 子どもモード：明るい高めの声 / 大人モード：落ち着いた図鑑風ナレーション |
| **再生速度** | 0.8倍 / 1.0倍 / 1.2倍（プレイヤー設定） |
| **言語** | 日本語（フリガナをカナへ自動変換してから読み上げ） |
| **コントロール** | ▶️ 再開 / ⏸ 一時停止 / ⏭ スキップ / 🔁 もう一度 |
| **自動次問** | 読み上げ完了後 1.5秒で次問へ（スキップ可） |
| **オフ機能** | 設定で「読み上げOFF」も選択可能（うるさい時用） |

#### 技術選択肢（実装の3段階）

| 段階 | 方式 | コスト | 品質 | 備考 |
|---|---|---|---|---|
| **MVP** | Web Speech API (`SpeechSynthesisUtterance`) | 無料 | 中 | ブラウザ標準、即実装可 |
| **アップグレード** | VOICEVOX（ずんだもん等のキャラ声） | 無料・要ローカルサーバ | 高（キャラ性○） | 子ども受け抜群 |
| **プレミアム** | Cloud TTS（Google / Azure / OpenAI TTS / ElevenLabs） | 従量課金 | 最高 | プロ品質ナレーション |

> **推奨**：まずは Web Speech API でMVP実装し、家族の反応を見て VOICEVOX 連携に進む。

#### 説明文の取得元
- **PokeAPI** の `pokemon-species` エンドポイント `flavor_text_entries`
- 言語コード `ja-Hrkt`（ひらがな・カタカナ）または `ja` を優先取得
- 複数バージョンの説明文があるため、AI（Claude）が **「分かりやすく短い1文」** を自動選定

#### 子ども向け配慮
- ふりがな表示 ON 時は、難しい漢字を全てひらがなで表示・読み上げ
- 「ぶくろ」「ほうでん」など難語の上に小さくふりがな
- 速度を 0.8倍 にすると一文字ずつ追いやすい

### 6.5 セッション終了時の演出

- 「**今日のコレクション**」として、明るくなったポケモンを一覧表示
- プレイヤー別の捕獲数バッジ（P1: 6体 / P2: 9体 など）
- 「**マイ図鑑**」として累計記録を保存（次回起動時に引き継ぎ）
- 「**マイ図鑑**」内のポケモンをタップすると、いつでも説明文を再読み上げ可能
- 全ポケモン点灯で「**図鑑コンプリート！**」のお祝い演出

### 6.6 なぜこの演出が効くのか（ディレクター意図）

ポイントを稼ぐだけだと「数字の競争」で終わってしまう。
図鑑が **目に見えて埋まっていく**＋**声で読み上げられる** ことで、
- 子どもには「コレクションする楽しさ＋耳で覚える学び」
- 大人には「懐かしのポケモン図鑑体験＋本物の図鑑感」
を同時に提供できる。視覚・聴覚の両モダリティで「**もう1回！**」を引き出す中毒性の源泉。

---

## 7. ポイント計算ルール

### 7.1 基礎ポイント（ズーム倍率と組み合わせ）
| 難易度 | 基礎配点 |
|---|---|
| ★ かんたん | 100pt |
| ★★ ふつう | 200pt |
| ★★★ むずかしい | 300pt |
| ★★★★ ガチ | 500pt |

> 実際の獲得 = 基礎配点 × ズーム倍率ボーナス（§4.4）
> 停止時のズーム倍率が高い（=情報が少ない状態で正解した）ほど高得点。

### 7.2 ボーナス
- ⚡ **早押しボーナス**：残り秒数 × 10pt
- 🔥 **連続正解（コンボ）**：3問連続目から毎問 +50pt、5問連続目から毎問 +150pt（誤答でリセット）
- 🎯 **パーフェクトクリア**：全問正解で ×1.5倍
- 📘 **図鑑コンプリート**：1セッション内で全ポケモン点灯時 +500pt

### 7.3 ペナルティ
- 💡 ヒント使用：獲得ポイント -30%
- ❌ 誤答：-50pt（マイナス可）
- ⏰ 時間切れ：0pt

---

## 8. AI活用ポイント

### 8.1 問題自動生成（補助機能）
出題ポケモンそのものは **難易度プールからランダム抽選**（§4.6）で決定する。
AIは以下の **補助情報** の生成に専念する：
- **入力**：抽選されたポケモン、回答者の難易度、図鑑情報
- **出力**：拡大部位の指定／選択肢ダミー候補／解説テキスト
- **使用API想定**：Claude API（claude-sonnet-4-6 等）

### 8.2 動的難易度調整（DDA）
- 連続正解で出題プールの難度を引き上げ（マイナーポケの重みUP）
- 連続誤答でプール難度をやや下げ、拡大部位もわかりやすい部位へ

### 8.3 解説生成
- 正解後にAIがポケモンのトリビアを語る
- 子ども向け／大人向けで語り口を切り替え

### 8.4 ヒント生成
- 「タイプは？」「世代は？」など段階的なヒント
- ヒント使用ごとにポイント減算

### 8.5 図鑑説明文の整形（読み上げ前処理）
- PokeAPI から取得した複数バージョンの説明文から **読みやすい1文** をAIが自動選定
- 難読漢字をひらがなへ変換、句読点で読み上げ間を最適化
- 子ども向けモードでは、難しい言い回しを **やさしい日本語** に書き換え

### 8.6 TTS（音声合成）連携
- §6.4 の図鑑読み上げ機能のバックエンド
- MVPは Web Speech API、後段で VOICEVOX / Cloud TTS に切替可能なアダプタ構造で実装

---

## 9. UI/UX 設計

### 9.1 画面構成（3人プレイ中）

画面は上から **「回答者スコアボード」→「メイン出題エリア＋図鑑」→「出題者ホストパネル」** の3層構造。

```
┌────────────────────────────────────────────────────┐
│ 🔵 P1: ナナミ 1200pt      🔴 P2: タロウ 980pt      │
│     難易度★★              難易度★                 │
├────────────────────────────┬───────────────────────┤
│                            │ 🗒 ポケモン図鑑        │
│   🐾 シルエット            │ ┌──┬──┬──┬──┬──┐   │
│   （ズーム 4.0x → 1.0x     │ │⚡│👤│👤│🔵│👤│   │
│    で連続アウト）           │ ├──┼──┼──┼──┼──┤   │
│                            │ │👤│🔴│👤│👤│⚡│   │
│   🔊 鳴き声 ▶              │ ├──┼──┼──┼──┼──┤   │
│   ⏱ のこり: 8秒  ⏸ PAUSE  │ │👤│👤│🔵│👤│👤│   │
│   現在ズーム: 2.8x         │ └──┴──┴──┴──┴──┘   │
│                            │ 捕獲数: 6/15          │
│ 🔵 P1選択肢       🔴 P2選択肢                       │
│ [Q: ① ピカチュウ] [P: ① ピカチュウ]                │
│ [Q: ② ライチュウ] [P: ② ライチュウ]                │
│ [Q: ③ ピチュー  ] [P: ③ ピチュー  ]                │
│ [Q: ④ プラスル  ] [P: ④ プラスル  ]                │
├────────────────────────────┴───────────────────────┤
│ 🎙 HOST: おかあさん                                 │
│   [SPACE: ⏸ 停止] [▶ 再開] [⏭ 次の問題]            │
│   [1: ⭕P1正解] [2: ❌P1不正解]                     │
│   [9: ⭕P2正解] [0: ❌P2不正解]                     │
└────────────────────────────────────────────────────┘
```

### 9.2 ゾーン設計の意図

| ゾーン | 役割 | 配置意図 |
|---|---|---|
| 上段：スコアボード | 両回答者のステータスを常時可視化 | 観客（出題者）からも一目で状況把握 |
| 中段左：出題エリア | シルエット・鳴き声・残り時間・選択肢 | 回答者が集中できる主戦場 |
| 中段右：図鑑 | コレクション進捗 | 継続モチベーション |
| 下段：ホストパネル | 出題者専用の操作群 | 回答者の視界を邪魔しない低めの位置 |

> **1画面同時表示** を基本とするが、将来的には
> 出題者用タブレット・回答者用テレビの **セカンドスクリーン構成** にも拡張可能。

### 9.3 デザインコンセプト
- **クイズ番組風**：スポットライト・ジングル・電光掲示板
- **ポケモン世界観**：図鑑・モンスターボール・アイコン
- **子どもにも優しい**：大きなボタン、ふりがな対応、色弱対応
- **出題者が主役感を出せる司会UI**：ホストパネルは番組司会席風のデザイン

### 9.4 アクセシビリティ
- ふりがな ON/OFF
- 音声の字幕化（聴覚障害向け）
- 色だけでなくアイコン・形状でも識別可能に

---

## 10. データ設計

### 10.1 利用予定の外部データ
| データ | 出典 | 用途 |
|---|---|---|
| ポケモン基本情報 | PokeAPI `pokemon` | 名前・タイプ・図鑑番号・身長体重 |
| ポケモン画像 | PokeAPI Sprites | シルエット・拡大用 |
| 鳴き声 | PokeAPI Cries | 出題用 |
| **図鑑説明文** | **PokeAPI `pokemon-species` の `flavor_text_entries`（言語: ja-Hrkt / ja）** | **正解時の表示・読み上げ** |
| **分類名** | **PokeAPI `pokemon-species` の `genera`** | **「ねずみポケモン」など** |

### 10.2 内部データ（セッション構成）
```json
{
  "session": {
    "host": {
      "name": "おかあさん",
      "fixed": true
    },
    "players": [
      {
        "playerId": "p1",
        "slot": "P1",
        "color": "blue",
        "name": "ナナミ",
        "difficulty": "kids",
        "buzzerKey": "Q"
      },
      {
        "playerId": "p2",
        "slot": "P2",
        "color": "red",
        "name": "タロウ",
        "difficulty": "normal",
        "buzzerKey": "P"
      }
    ]
  }
}
```

### 10.3 プレイヤー別の累計記録
```json
{
  "playerId": "p1",
  "name": "ナナミ",
  "stats": {
    "totalGames": 12,
    "winRate": 0.58,
    "favoriteType": "electric",
    "weakCategory": "cry"
  },
  "dexCollection": [25, 39, 133, 143, 150, 151]
}
```

---

## 11. 技術スタック（提案）

| レイヤ | 候補 |
|---|---|
| フロントエンド | Next.js (React) + TypeScript + Tailwind CSS |
| 状態管理 | Zustand or Jotai |
| 音声再生（鳴き声） | HTML5 Audio API |
| **音声合成（読み上げ）** | **Web Speech API（MVP）→ VOICEVOX / Cloud TTS（拡張）** |
| バックエンド | Node.js (Hono / Express) |
| AI連携 | Claude API (Anthropic SDK) |
| データソース | PokeAPI（無料・登録不要） |
| ホスティング | Vercel（フロント）/ Cloudflare Workers（API） |

### 11.1 TTS アダプタ設計（実装の柔軟性確保）

```ts
// 切り替え可能な共通インターフェース
interface TTSAdapter {
  speak(text: string, options: { rate: number; voice: 'kids' | 'adult' }): Promise<void>;
  pause(): void;
  resume(): void;
  cancel(): void;
}

// 実装例：MVPはブラウザ標準
class WebSpeechAdapter implements TTSAdapter { ... }
// 拡張：VOICEVOX サーバ連携
class VoicevoxAdapter implements TTSAdapter { ... }
```

> アダプタ層を切り出すことで、**MVPで動かしながら段階的に音質を上げる** 設計に。

---

## 12. 開発ロードマップ（ブートキャンプ向け）

### フェーズ1：MVP（最小機能）
- [ ] PokeAPI からポケモン基本情報・画像・鳴き声を取得
- [ ] **🆕 難易度別ポケモンプール定義**（キッズ150体／ふつう400体／…）
- [ ] **🆕 ランダム抽選ロジック**（重複排除つき）
- [ ] **部分拡大シルエット表示**（ランダム部位の切り出し）
- [ ] **🆕 連続ズームアウトアニメーション**（4.0x→1.0x、ease-out 9秒）
- [ ] **鳴き声再生**（HTML5 Audio）
- [ ] **🆕 3人構成のロール分離**（出題者1 + 回答者2）
- [ ] **🆕 回答者の早押し入力**（P1=Q / P2=P キー割当）
- [ ] スコア計算・表示

### フェーズ2：基本体験
- [ ] **🆕 早押しによるズーム自動停止**（押した瞬間にフリーズ）
- [ ] **🆕 出題者ポーズ機能**（⏸ボタン＋スペースキー）
- [ ] **🆕 出題者コントロールパネル**（手動正誤判定 ⭕❌）
- [ ] **🆕 ホスト用キーボードショートカット全般**（1/2/9/0/R/H/ESC）
- [ ] **🆕 ファミリーモード**（口頭回答主体・全問ホスト判定）
- [ ] ズーム倍率に応じた連続的な得点計算
- [ ] **🌟 ポケモン図鑑ライティング演出**（暗→明フェード＋効果音）
- [ ] **🔊 図鑑説明文の表示と Web Speech API による読み上げ**
- [ ] 説明文取得（PokeAPI `pokemon-species` の日本語フレーバーテキスト）
- [ ] AIによる解説生成
- [ ] 難易度選択機能（回答者ごとに個別ハンデ）

### フェーズ3：完成度UP
- [ ] 図鑑エリアのカラー化（P1=青／P2=赤の捕獲色分け）
- [ ] BGM・効果音・アニメーション全般
- [ ] **PAUSEリング演出**（停止中の赤いパルス）
- [ ] **読み上げUI**（再生コントロール／速度調整／OFF切替）
- [ ] **TTSアダプタ層** で VOICEVOX 連携を追加（キャラ声対応）
- [ ] **AIによる説明文の整形**（やさしい日本語・難読漢字のひらがな化）
- [ ] マイ図鑑（累計コレクションの保存・タップ再読み上げ）
- [ ] ハンディキャップ自動調整（DDA）

### フェーズ4：拡張
- [ ] Cloud TTS（高品質ナレーション）への切替対応
- [ ] サブモード（進化系統・タイプ当て・トリビア）
- [ ] **セカンドスクリーン構成**（ホスト=タブレット／回答者=TV）
- [ ] **スマホを物理ブザー代わりに使う構成**
- [ ] オンライン対戦
- [ ] 図鑑コンプリート報酬・季節イベント

---

## 13. 利用範囲の確認

✅ **本プロジェクトは身内（家族・友人）の練習用に限定**し、外部公開・配布・収益化は行わない。
- PokeAPI のデータと画像・鳴き声を私的利用範囲で活用
- GitHub に上げる際は **private リポジトリ** に限定推奨
- 万一の公開機会が出た場合は、画像・名前を差し替えるか、公式ガイドラインに従う

---

## 14. 成功指標（KPI）

| 指標 | 目標 |
|---|---|
| 1セッション平均プレイ時間 | 10分以上 |
| リプレイ率 | 70%以上 |
| 「もう1回！」発生率（家族モード） | 80%以上 |
| 子ども・大人どちらも「楽しかった」 | 両方90%以上 |

---

## 15. ディレクター所感（クイズ考案者より）

> このゲームの肝は「**世代を超えて笑える瞬間**」を作ること。
> 子どもがガラル世代の鳴き声を即答し、
> おにいちゃんが初代の進化クイズで圧勝する──
> そんな **「お互いの得意分野で輝ける」** 瞬間こそが最大の演出。
>
> **出題者1人・回答者2人** の3人構成にしたことで、
> 「親が司会、子どもたちが挑戦者」という **本物のクイズ番組感** が生まれる。
> ジャッジが大人の裁量で入ることで、
> 機械的な正誤判定では拾えない **「惜しい！ OK！」** の温かい空気も演出できる。
>
> AIは単なる出題器ではなく、**問題生成者・解説者・ハンデ調整役** として、
> 人間のホストを **裏方として支える存在** に育てたい。
> 主役はあくまで画面の前の3人の家族。

---

---

# 📎 技術仕様付録（自律実装用）

この付録は、**Claude Code が人間の介入なしに実装を完走できる粒度** まで詳細化した実装指示書。
各付録は独立して参照可能で、実装時の「判断待ち」を排除することを目的とする。

---

## 付録A：プロジェクト構造・初期化

### A.1 前提環境

| 項目 | 値 |
|---|---|
| **Node.js** | 20.11.0 以上（`.nvmrc` に指定） |
| **パッケージマネージャ** | npm（`package-lock.json` を使用） |
| **OS対応** | Windows 10+ / macOS 13+ |
| **ブラウザ** | Chrome / Edge / Safari 最新版（TTSの日本語対応はChrome・Edge・Safariで確認済み、詳細は§付録G.3） |

### A.2 ディレクトリ構造

```
noboot-camp/
├── .nvmrc                          # "20.11.0"
├── .env.example                    # 環境変数テンプレート
├── .env.local                      # 実際の環境変数（gitignore）
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
├── next.config.mjs
├── tailwind.config.ts
├── postcss.config.mjs
├── README.md
│
├── public/
│   ├── data/
│   │   ├── pokemon-master.json    # PokeAPI から事前取得した全マスタ
│   │   └── pools/
│   │       ├── kids.json          # 難易度別 ID 配列
│   │       ├── normal.json
│   │       ├── hard.json
│   │       └── gachi.json
│   ├── images/
│   │   └── pokemon/               # 事前ダウンロードしたスプライト
│   │       ├── 1.png
│   │       ├── 25.png
│   │       └── ...
│   └── sounds/
│       ├── cries/
│       │   ├── 1.ogg
│       │   ├── 1.mp3              # Safari対応フォールバック
│       │   └── ...
│       └── sfx/                   # 効果音
│           ├── dex_light.mp3
│           ├── pause.mp3
│           ├── resume.mp3
│           ├── correct.mp3
│           ├── wrong.mp3
│           ├── complete.mp3
│           ├── buzz_p1.mp3
│           ├── buzz_p2.mp3
│           ├── countdown.mp3
│           └── result.mp3
│
├── scripts/
│   ├── fetch-pokemon-master.mjs      # PokeAPI 一括取得（付録F）
│   ├── generate-pools.mjs            # 難易度プールJSON生成
│   ├── convert-cries.sh              # ogg → mp3 変換（ffmpeg）
│   └── generate-placeholder-sounds.sh # 無音プレースホルダー生成（付録E.3）
│
└── src/
    ├── app/                       # Next.js 14 App Router
    │   ├── layout.tsx
    │   ├── page.tsx               # タイトル
    │   ├── setup/page.tsx
    │   ├── game/page.tsx
    │   ├── result/page.tsx
    │   └── api/
    │       ├── generate-distractors/route.ts
    │       ├── generate-explanation/route.ts
    │       └── soften-description/route.ts
    ├── components/
    │   ├── ScoreBoard.tsx
    │   ├── SilhouetteCanvas.tsx   # 動的シルエット描画
    │   ├── PokedexPanel.tsx       # 右側の図鑑グリッド
    │   ├── HostControlPanel.tsx
    │   ├── ChoiceButtons.tsx
    │   ├── DexRevealModal.tsx     # 正解時の説明文モーダル
    │   └── Timer.tsx
    ├── stores/
    │   ├── gameStore.ts           # Zustand（§B参照）
    │   └── collectionStore.ts
    ├── lib/
    │   ├── pokeapi-cache.ts
    │   ├── silhouette.ts          # 画像処理（§A.6）
    │   ├── scoring.ts             # 得点計算（§7・付録I）
    │   ├── state-machine.ts       # ゲーム状態機（§C）
    │   ├── tts.ts                 # TTSアダプタ（§G）
    │   ├── claude.ts              # Claude API クライアント
    │   └── random-pool.ts         # ランダム抽選
    ├── hooks/
    │   ├── useKeyBindings.ts      # 早押し・ホスト操作のキーリスナー
    │   └── useZoomAnimation.ts
    └── types/
        └── index.ts               # TypeScript 型定義（§B）
```

### A.3 `package.json`

```json
{
  "name": "pokemon-quiz-battle",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev -p 3000",
    "build": "next build",
    "start": "next start -p 3000",
    "lint": "next lint",
    "typecheck": "tsc --noEmit",
    "fetch:master": "node scripts/fetch-pokemon-master.mjs",
    "generate:pools": "node scripts/generate-pools.mjs",
    "build:data": "npm run fetch:master && npm run generate:pools"
  },
  "dependencies": {
    "next": "14.2.5",
    "react": "18.3.1",
    "react-dom": "18.3.1",
    "zustand": "4.5.4",
    "@anthropic-ai/sdk": "0.27.0",
    "clsx": "2.1.1"
  },
  "devDependencies": {
    "@types/node": "20.14.10",
    "@types/react": "18.3.3",
    "@types/react-dom": "18.3.0",
    "autoprefixer": "10.4.19",
    "postcss": "8.4.39",
    "tailwindcss": "3.4.4",
    "typescript": "5.5.3",
    "eslint": "8.57.0",
    "eslint-config-next": "14.2.5"
  },
  "engines": {
    "node": ">=20.11.0"
  }
}
```

### A.4 設定ファイル内容

**`tsconfig.json`**：
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

**`next.config.mjs`**：
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: { serverActions: { allowedOrigins: ['localhost:3000'] } },
};
export default nextConfig;
```

**`tailwind.config.ts`**：
```typescript
import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        p1: '#3b82f6',   // 青
        p2: '#ef4444',   // 赤
        host: '#f59e0b', // 橙
      },
    },
  },
  plugins: [],
};
export default config;
```

**`postcss.config.mjs`**：
```javascript
export default {
  plugins: { tailwindcss: {}, autoprefixer: {} },
};
```

**`.nvmrc`**：
```
20.11.0
```

**`.gitignore`**：
```
node_modules
.next
.env.local
public/data/pokemon-master.json
public/data/pools
public/images/pokemon
public/sounds/cries
```

### A.5 `.env.example`

```bash
# Anthropic Claude API
ANTHROPIC_API_KEY=sk-ant-XXXXXXXXXXXXXXXXXXXXXXXXXXXX
ANTHROPIC_MODEL=claude-sonnet-4-6

# 機能フラグ（true/false）
ENABLE_AI_EXPLANATION=true
ENABLE_AI_DISTRACTORS=true
ENABLE_TTS=true

# 開発設定
NODE_ENV=development
```

### A.6 画像処理アルゴリズム（シルエット＋部分拡大）

以下の擬似コード通りに `src/lib/silhouette.ts` に実装する。AI不要・自動処理。

```typescript
/**
 * 透過PNGから不透明ピクセルのバウンディングボックスを計算
 */
function computeBoundingBox(img: HTMLImageElement): BBox {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  const pixels = ctx.getImageData(0, 0, img.width, img.height).data;

  let minX = img.width, minY = img.height, maxX = 0, maxY = 0;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      const alpha = pixels[(y * img.width + x) * 4 + 3];
      if (alpha > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

/**
 * シルエット（黒塗り）に変換
 * alpha > threshold のピクセルを黒、それ以外は透過のまま
 */
function toSilhouette(img: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  const imgData = ctx.getImageData(0, 0, img.width, img.height);
  const pixels = imgData.data;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] > 10) {
      pixels[i] = 0;     // R
      pixels[i + 1] = 0; // G
      pixels[i + 2] = 0; // B
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * 出題用の切り出し矩形を決定
 * bbox 内でランダム位置に、zoomLevel に応じたサイズの矩形を選ぶ
 */
function pickCropRect(bbox: BBox, zoomLevel: number): Rect {
  const cropW = bbox.w / zoomLevel;
  const cropH = bbox.h / zoomLevel;
  const x = bbox.x + Math.random() * (bbox.w - cropW);
  const y = bbox.y + Math.random() * (bbox.h - cropH);
  return { x, y, w: cropW, h: cropH };
}
```

**運用方針：**
- 問題生成時にシルエット画像＋初期クロップ矩形を一度計算し、**アニメーションは CSS transform で実行**（再描画不要）
- ズームアウトは `transform: scale()` と `transform-origin` の補間で表現
- 連続アニメーションは `requestAnimationFrame` で進捗管理（`performance.now()` ベース）

---

## 付録B：TypeScript 型定義

`src/types/index.ts` に以下を記述する。これが実装全体の型の真実源。

```typescript
// ========== ポケモンマスタ ==========
export type PokemonId = number; // 1..1025

export interface PokemonMaster {
  id: PokemonId;
  nameJa: string;           // カタカナ名（例: "ピカチュウ"）
  nameEn: string;           // 英語名（例: "pikachu"）
  types: PokemonType[];     // 例: ["electric"]
  height: number;           // デシメートル
  weight: number;           // ヘクトグラム
  spriteUrl: string;        // ローカル化した /images/pokemon/{id}.png
  cryUrlOgg: string;        // /sounds/cries/{id}.ogg
  cryUrlMp3: string;        // /sounds/cries/{id}.mp3
  generation: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  genus: string;            // 分類（例: "ねずみポケモン"）
  flavorText: string;       // 図鑑説明文（ja-Hrkt優先、なければjaにフォールバック）
}

export type PokemonType =
  | 'normal' | 'fire' | 'water' | 'electric' | 'grass' | 'ice'
  | 'fighting' | 'poison' | 'ground' | 'flying' | 'psychic' | 'bug'
  | 'rock' | 'ghost' | 'dragon' | 'dark' | 'steel' | 'fairy';

// ========== プレイヤー・セッション ==========
export type DifficultyLevel = 'kids' | 'normal' | 'hard' | 'gachi';
export type PlayerSlot = 'P1' | 'P2';

export interface Player {
  slot: PlayerSlot;
  name: string;
  color: 'blue' | 'red';
  difficulty: DifficultyLevel;
  buzzerKey: 'Q' | 'P';
  score: number;
  combo: number;
  caughtIds: PokemonId[];     // 今セッションで捕獲したID
}

export interface HostProfile {
  name: string;
}

export interface SessionConfig {
  host: HostProfile;
  players: [Player, Player];
  questionCount: number;       // 例: 10
  timeLimitPerQuestion: number; // 秒、デフォルト 12
  mode: 'vs' | 'timeattack' | 'family' | 'handicap' | 'random10' | 'pokedex';
  enableTts: boolean;
  ttsRate: 0.8 | 1.0 | 1.2;
  showFurigana: boolean;
}

// ========== ゲーム進行 ==========
export type GamePhase =
  | 'IDLE'              // 待機（出題者が NEXT を押すまで）
  | 'QUESTION_LOADING'  // 問題データ準備中
  | 'PLAYING'           // 鳴き声＋ズーム中（早押し受付中）
  | 'PAUSED'            // 一時停止中
  | 'JUDGING'           // 早押し後、出題者のジャッジ待ち
  | 'REVEAL'            // 正解演出＋説明文読み上げ中
  | 'NEXT_PROMPT'       // 次問へ移るか確認中
  | 'GAME_OVER';

export interface Question {
  index: number;                 // 0-based
  pokemonId: PokemonId;
  targetPlayer: PlayerSlot;      // ハンデ戦用：この問題はどちらの難易度プールから抽出したか
  difficulty: DifficultyLevel;
  choices: string[];             // 選択肢（正解含む、最大6）
  correctIndex: number;
  spriteBBox: BBox;
  initialCropRect: Rect;
  initialZoom: number;           // 3.0〜8.0
  cryPlays: number;              // 鳴き声の再生回数制限
}

export interface BuzzEvent {
  slot: PlayerSlot;
  timestamp: number;             // performance.now()
  zoomAtBuzz: number;            // 停止瞬間のズーム倍率
  remainingSec: number;          // 停止瞬間の残り秒数
}

export interface ScoreEvent {
  slot: PlayerSlot;
  pokemonId: PokemonId;
  correct: boolean;
  basePoints: number;
  zoomMultiplier: number;
  comboBonus: number;
  totalDelta: number;            // 符号付き
}

export interface BBox { x: number; y: number; w: number; h: number; }
export interface Rect { x: number; y: number; w: number; h: number; }

// ========== TTS ==========
export interface SpeakOptions {
  rate: 0.8 | 1.0 | 1.2;
  voice: 'kids' | 'adult';
}

export interface TTSAdapter {
  speak(text: string, options: SpeakOptions): Promise<void>;
  pause(): void;
  resume(): void;
  cancel(): void;
}

// ========== ランタイム状態（Zustand用） ==========
export interface GameRuntimeState {
  phase: GamePhase;
  config: SessionConfig | null;
  currentQuestion: Question | null;
  questionIndex: number;
  timerStartedAt: number | null;
  pausedAt: number | null;
  elapsedBeforePause: number;
  buzzEvents: BuzzEvent[];
  currentBuzzer: PlayerSlot | null;
  usedPokemonIds: Set<PokemonId>;
  lockedOutSlot: PlayerSlot | null; // 誤答で相手のみ早押し可の状態を保持
}

// ========== 永続化 ==========
export interface DexEntry {
  pokemonId: PokemonId;
  firstCaughtBy: PlayerSlot | null;  // null = 未捕獲
  firstCaughtAt: string | null;      // ISO8601
  totalCatches: number;
}

export interface PersistedProfile {
  playerName: string;
  totalGames: number;
  winCount: number;
  dexCollection: DexEntry[];     // 累計
}
```

---

## 付録C：ゲーム状態機（State Machine）

`src/lib/state-machine.ts` に以下のロジックを実装。
Zustand ストアから呼び出される純粋関数として設計。

### C.1 状態遷移表

| 現在状態 | イベント | 次状態 | 副作用 |
|---|---|---|---|
| `IDLE` | `NEXT_QUESTION` | `QUESTION_LOADING` | 次問データをロード |
| `QUESTION_LOADING` | `READY` | `PLAYING` | 鳴き声再生開始、ズームタイマー開始 |
| `PLAYING` | `BUZZ_P1` / `BUZZ_P2` | `JUDGING` | ズーム・タイマー停止、buzz事件記録 |
| `PLAYING` | `HOST_PAUSE` | `PAUSED` | ズーム・タイマー停止 |
| `PLAYING` | `TIMEOUT` | `REVEAL` | 両者0pt、正解表示 |
| `PAUSED` | `HOST_RESUME` | `PLAYING` | ズーム・タイマー再開 |
| `PAUSED` | `BUZZ_P1` / `BUZZ_P2` | `PAUSED`（変化なし） | **無視**（早押しは PLAYING 中のみ受付） |
| `JUDGING` | `JUDGE_CORRECT` | `REVEAL` | スコア加算＋図鑑点灯 |
| `JUDGING` | `JUDGE_WRONG` | `PLAYING` | ペナルティ、相手のみ早押し可へ |
| `REVEAL` | `HOST_NEXT` | `NEXT_PROMPT` | モーダルをスライドアウト、図鑑エリアの点灯は維持 |
| `NEXT_PROMPT` | `HOST_NEXT` or auto 3s | `IDLE` or `GAME_OVER` | 残問数チェック、自動遷移は `setTimeout(3000)` で実装 |

### C.2 同時早押しの勝敗判定

```typescript
// 10ms以内の早押しは「同着」として扱う
const SIMULTANEOUS_WINDOW_MS = 10;

function resolveBuzz(events: BuzzEvent[]): PlayerSlot {
  events.sort((a, b) => a.timestamp - b.timestamp);
  const earliest = events[0];
  const contenders = events.filter(
    (e) => e.timestamp - earliest.timestamp <= SIMULTANEOUS_WINDOW_MS
  );
  if (contenders.length === 1) return earliest.slot;
  // 同着ならランダムで指名
  return contenders[Math.floor(Math.random() * contenders.length)].slot;
}
```

### C.3 状態衝突ルール

| 状況 | ルール |
|---|---|
| `PLAYING` 中に P1/P2 同時押し | §C.2 のアルゴリズム（10ms以内は同着扱いでランダム指名） |
| `JUDGING` 中に 他プレイヤーが押下 | **無視**（`e.repeat` もチェック） |
| `JUDGING` 中にポーズキー | **無視**（既に停止済みのため） |
| `PAUSED` 中に選択肢タップ | **無視**（回答受付は `JUDGING` のみ） |
| `PLAYING` 中にプレイヤーが自分以外の選択肢タップ | 誤操作として**無視** |
| `REVEAL` 中に NEXT 押下 | 即 `NEXT_PROMPT` へ（読み上げ途中でもOK） |

### C.4 キーイベント処理の決定事項

- `keydown` のみ使用、`keyup` は使わない
- `e.repeat === true` は無視（長押し誤爆防止）
- 入力フィールド（難易度入力等）フォーカス中はゲームキー無効化
- `preventDefault()` をスペースキー・数字キーで実施（画面スクロール防止）

### C.5 鳴き声再生回数の管理

難易度別に `Question.cryPlays` に初期値を格納し、`R` キー（もう一度再生）で減算する。

| 難易度 | `cryPlays` 初期値 | 備考 |
|---|---|---|
| ★ キッズ | 2 | 最大2回再生可能 |
| ★★ ふつう | 1 | 1回のみ |
| ★★★ むずかしい | 1 | ただし0.5秒に短縮（`duration` プロパティで制御） |
| ★★★★ ガチ | 1 | 加工音（pitch/rate変更） |

- `R` キー押下時に `cryPlays > 0` なら再生して `cryPlays--`
- `cryPlays === 0` では `R` キー無効（UIではグレーアウト表示）
- 初回自動再生は `cryPlays` を消費しない（初回再生は無料）

---

## 付録D：Claude API プロンプト集

`src/lib/claude.ts` で以下の関数を実装。**モデルIDは `claude-sonnet-4-6` を使用**。
各APIはサーバサイド（`src/app/api/**/route.ts`）経由で呼び、**APIキーをクライアントに露出させない**。

### D.1 モデル呼び出し共通コード

```typescript
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6';

async function callClaude(systemPrompt: string, userPrompt: string, maxTokens = 512): Promise<string> {
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  });
  const block = res.content[0];
  return block.type === 'text' ? block.text : '';
}
```

### D.2 プロンプト1：ダミー選択肢生成

**目的**：正解ポケモン1体を渡し、4〜6択のダミー候補を生成させる。

```typescript
const DISTRACTOR_SYSTEM = `あなたはポケモンクイズの選択肢生成AIです。
指定されたポケモンと「見た目や鳴き声が似ていて間違えやすい」ポケモンを N-1 体、カタカナ名のみで挙げてください。
出力はJSON配列のみ。説明や前置きは不要。`;

const DISTRACTOR_USER = (nameJa: string, count: number) => `
正解ポケモン: ${nameJa}
欲しいダミーの数: ${count - 1}
同じタイプや同系統・似たシルエットのポケモンを優先してください。
出力例: ["ライチュウ","ピチュー","プラスル"]
`;
```

### D.3 プロンプト2：解説（トリビア）生成

```typescript
const EXPLANATION_SYSTEM = `あなたはポケモン博士のナレーターです。
指定されたポケモンについて、60文字以内の親しみやすいトリビアを1つだけ話してください。
子ども向けモードではひらがな多めに、大人向けモードでは落ち着いた語り口で。
敬体（です・ます）で統一。絵文字不要。`;

const EXPLANATION_USER = (nameJa: string, audience: 'kids' | 'adult') => `
ポケモン名: ${nameJa}
対象: ${audience === 'kids' ? '子ども向け（やさしい言葉で）' : '大人向け'}
トリビアを60文字以内で1つだけ出力。前置きや引用符は不要。
`;
```

### D.4 プロンプト3：図鑑説明文の整形

```typescript
const SOFTEN_SYSTEM = `あなたは絵本の編集者です。
ポケモン図鑑の古い表現や難読漢字を、小学校低学年でも読める表現に言い換えてください。
原文の情報量は保ち、長さも原文に近づけてください。出力は言い換え後のテキストのみ。`;

const SOFTEN_USER = (flavorText: string) => `
原文: ${flavorText}
言い換え後のテキストのみ出力してください。
`;
```

### D.5 プロンプト4：ヒント段階生成

```typescript
const HINT_SYSTEM = `あなたはクイズの司会者です。
指定ポケモンについて、ネタバレしないヒントを「弱→強」で3段階用意してください。
JSON配列で3つ、各要素は20文字以内。例: ["でんきタイプだよ","しっぽがギザギザ","ほっぺに袋がある"]`;

const HINT_USER = (nameJa: string, type: string) => `
ポケモン名: ${nameJa}
タイプ: ${type}
`;
```

### D.6 エラーハンドリング

- Claude API 失敗時は **ローカルフォールバック** に切り替え：
  - ダミー選択肢 → 同じタイプのランダムポケモン
  - 解説文 → 図鑑説明文そのまま
  - 整形 → 原文のまま
- リトライ：1回まで、指数バックオフ（1秒）
- タイムアウト：5秒
- ネットワーク断時は AI機能全体をオフに切替（ゲーム進行は継続）

---

## 付録E：効果音・BGM アセット

### E.1 調達先（優先順）

| サイト | URL | ライセンス | 用途 |
|---|---|---|---|
| **効果音ラボ** | `https://soundeffect-lab.info/` | 商用利用可・クレジット任意 | 効果音全般 |
| **DOVA-SYNDROME** | `https://dova-s.jp/` | 商用利用可・クレジット任意 | BGM |
| **Free BGM DOVA** | 上記内 | 同上 | ゲームBGM |

> 本プロジェクトは身内利用のみのため、著作権表記は不要（§13）。
> 将来公開する場合のみ各サイトの最新利用規約に従う。

### E.2 必要な音源ファイル

`public/sounds/sfx/` 配下に以下を配置。ファイル名は固定で実装側から参照する。

| ファイル名 | 用途 | 代替音 |
|---|---|---|
| `dex_light.mp3` | 図鑑点灯（§6.2 「ピロリン♪」） | 効果音ラボ「決定ボタンを押す28」 |
| `pause.mp3` | ズーム停止（§6.3 「ピッ」） | 効果音ラボ「ボタン02」 |
| `resume.mp3` | ズーム再開（「ピロッ」） | 効果音ラボ「ボタン08」 |
| `correct.mp3` | ⭕判定 | 効果音ラボ「クイズ正解1」 |
| `wrong.mp3` | ❌判定 | 効果音ラボ「クイズ不正解1」 |
| `complete.mp3` | 図鑑コンプリート | 効果音ラボ「レベルアップ」 |
| `buzz_p1.mp3` | P1早押し | 効果音ラボ「ブザー」低音 |
| `buzz_p2.mp3` | P2早押し | 効果音ラボ「ブザー」高音 |
| `countdown.mp3` | 残り3秒カウントダウン（任意） | 効果音ラボ「タイマー」 |
| `result.mp3` | 結果発表BGM | DOVA-SYNDROME 短尺ジングル |

### E.3 MVP段階でのフォールバック（素材取得前）

素材がまだ揃っていない段階でも実装を進められるよう、**無音の空MP3ファイル** を自動生成しておく。

```bash
# scripts/generate-placeholder-sounds.sh
for name in dex_light pause resume correct wrong complete buzz_p1 buzz_p2 countdown result; do
  # 1秒の無音MP3を生成（ffmpegがなければスキップ）
  ffmpeg -f lavfi -i anullsrc=r=44100:cl=mono -t 1 -q:a 9 -acodec libmp3lame "public/sounds/sfx/${name}.mp3" -y 2>/dev/null || true
done
```

ffmpeg がない環境では、**Web Audio API で合成音を再生するフォールバック** を `src/lib/sfx.ts` に用意：

```typescript
export function playBeep(freq = 880, duration = 150) {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration / 1000);
    osc.start();
    osc.stop(ctx.currentTime + duration / 1000);
  } catch { /* no-op */ }
}

// 効果音ファイルが未配置ならビープ音で代替
export async function playSfx(name: string, fallbackFreq: number) {
  const audio = new Audio(`/sounds/sfx/${name}.mp3`);
  try {
    await audio.play();
  } catch {
    playBeep(fallbackFreq);
  }
}
```

これにより、**効果音素材がなくてもゲームは最後まで遊べる** 状態を維持する。

---

## 付録F：PokeAPI キャッシュ戦略

### F.1 初回一括取得スクリプト

`scripts/fetch-pokemon-master.mjs` に以下を実装。
**ビルド時に一度だけ実行** し、ランタイムは完全オフライン動作を目指す。

```javascript
// scripts/fetch-pokemon-master.mjs
import fs from 'fs';
import path from 'path';
import { pipeline } from 'stream/promises';

const POKEMON_MAX = 1025;
const CONCURRENCY = 5;      // 同時リクエスト数（礼儀的に控えめ）
const DELAY_MS = 200;       // リクエスト間隔
const OUT_JSON = 'public/data/pokemon-master.json';
const IMG_DIR = 'public/images/pokemon';
const OGG_DIR = 'public/sounds/cries';

fs.mkdirSync(IMG_DIR, { recursive: true });
fs.mkdirSync(OGG_DIR, { recursive: true });

async function fetchJson(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return r.json();
    } catch {}
    await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
  }
  throw new Error(`Failed: ${url}`);
}

async function downloadFile(url, out) {
  const r = await fetch(url);
  if (!r.ok) return false;
  await pipeline(r.body, fs.createWriteStream(out));
  return true;
}

async function fetchOne(id) {
  const p = await fetchJson(`https://pokeapi.co/api/v2/pokemon/${id}`);
  const s = await fetchJson(`https://pokeapi.co/api/v2/pokemon-species/${id}`);

  const nameJa = s.names.find((n) => n.language.name === 'ja-Hrkt')?.name
               ?? s.names.find((n) => n.language.name === 'ja')?.name
               ?? p.name;
  const genus  = s.genera.find((g) => g.language.name === 'ja')?.genus ?? '';
  const flavor = s.flavor_text_entries
                  .find((e) => e.language.name === 'ja-Hrkt')?.flavor_text
              ?? s.flavor_text_entries.find((e) => e.language.name === 'ja')?.flavor_text
              ?? '';
  const genNum = parseInt(s.generation.url.match(/\/(\d+)\/$/)[1]);

  const spriteSrc = p.sprites.other?.['official-artwork']?.front_default || p.sprites.front_default;
  if (spriteSrc) await downloadFile(spriteSrc, path.join(IMG_DIR, `${id}.png`));

  const cryOgg = p.cries?.latest;
  if (cryOgg) await downloadFile(cryOgg, path.join(OGG_DIR, `${id}.ogg`));

  return {
    id,
    nameJa,
    nameEn: p.name,
    types: p.types.map((t) => t.type.name),
    height: p.height,
    weight: p.weight,
    spriteUrl: `/images/pokemon/${id}.png`,
    cryUrlOgg: `/sounds/cries/${id}.ogg`,
    cryUrlMp3: `/sounds/cries/${id}.mp3`,
    generation: genNum,
    genus,
    flavorText: flavor.replace(/\n|\f/g, ' '),
  };
}

async function main() {
  const all = [];
  for (let i = 1; i <= POKEMON_MAX; i += CONCURRENCY) {
    const batch = [];
    for (let j = 0; j < CONCURRENCY && i + j <= POKEMON_MAX; j++) {
      batch.push(fetchOne(i + j).catch((e) => { console.warn(e.message); return null; }));
    }
    const results = await Promise.all(batch);
    all.push(...results.filter(Boolean));
    console.log(`Fetched ${all.length}/${POKEMON_MAX}`);
    await new Promise((r) => setTimeout(r, DELAY_MS));
  }
  fs.writeFileSync(OUT_JSON, JSON.stringify(all, null, 2), 'utf-8');
  console.log('✅ Done');
}

main();
```

### F.2 鳴き声の MP3 変換（Safari対応）

`scripts/convert-cries.sh`：

```bash
#!/usr/bin/env bash
set -e
cd public/sounds/cries
for f in *.ogg; do
  name="${f%.ogg}"
  if [ ! -f "${name}.mp3" ]; then
    ffmpeg -i "$f" -codec:a libmp3lame -qscale:a 5 "${name}.mp3" -y -loglevel error
  fi
done
echo "✅ All cries converted to mp3"
```

**ffmpeg不在時のフォールバック**：
- mp3 変換ができない環境では、再生側で HTML5 `<audio>` の複数 `<source>` で ogg 優先とし、Chrome/Edge/Firefox で動作させる
- Safari対応は「将来拡張」として扱い、MVP では**Chromium系のみサポートと明示**

```html
<audio controls>
  <source src="/sounds/cries/25.mp3" type="audio/mpeg" />
  <source src="/sounds/cries/25.ogg" type="audio/ogg" />
</audio>
```

### F.3 キャッシュ戦略まとめ

| フェーズ | 処理 | 保存先 |
|---|---|---|
| ビルド時 | PokeAPI 全件取得 → JSON化 | `public/data/pokemon-master.json` |
| ビルド時 | 画像・鳴き声を一括ダウンロード | `public/images/` `public/sounds/cries/` |
| 初回起動時 | `pokemon-master.json` をメモリロード | Zustand ストア内 |
| プレイ中 | 全てローカル参照、PokeAPI は叩かない | - |
| Claude API | AI補助のみサーバ経由で呼び出し | - |

---

## 付録G：TTS フォールバック戦略

### G.1 Web Speech API の日本語音声検出

```typescript
// src/lib/tts.ts
export class WebSpeechAdapter implements TTSAdapter {
  private voice: SpeechSynthesisVoice | null = null;
  private ready: Promise<boolean>;

  constructor() {
    this.ready = this.detectJapaneseVoice();
  }

  private detectJapaneseVoice(): Promise<boolean> {
    return new Promise((resolve) => {
      const pick = () => {
        const voices = speechSynthesis.getVoices();
        this.voice =
          voices.find((v) => v.lang === 'ja-JP') ||
          voices.find((v) => v.lang.startsWith('ja')) ||
          null;
        return this.voice !== null;
      };
      if (pick()) return resolve(true);
      speechSynthesis.onvoiceschanged = () => resolve(pick());
      // 最大2秒待機してタイムアウト
      setTimeout(() => resolve(pick()), 2000);
    });
  }

  async speak(text: string, options: SpeakOptions): Promise<void> {
    const hasVoice = await this.ready;
    if (!hasVoice) {
      console.warn('[TTS] No Japanese voice available, skipping speech');
      return; // UI 側は字幕表示で情報を補完
    }
    const u = new SpeechSynthesisUtterance(text);
    u.voice = this.voice!;
    u.lang = 'ja-JP';
    u.rate = options.rate ?? 1.0;
    u.pitch = options.voice === 'kids' ? 1.2 : 0.95;
    return new Promise((resolve) => {
      u.onend = () => resolve();
      u.onerror = () => resolve();
      speechSynthesis.speak(u);
    });
  }

  pause() { speechSynthesis.pause(); }
  resume() { speechSynthesis.resume(); }
  cancel() { speechSynthesis.cancel(); }
}
```

### G.2 音声がない環境での UI 表示

- 説明文パネルは **常に画面表示** する（音声の有無に関係なく）
- 設定画面で「この環境では音声読み上げに対応していないためテキスト表示のみとなります」を表示
- TTS利用不可時も ゲーム進行はフル機能のまま続行

### G.3 ブラウザ別の想定挙動（ベストエフォート）

| 環境 | 日本語TTS | 挙動 |
|---|---|---|
| Windows 10+ Edge | ✅ 標準搭載 | フル対応 |
| Windows 10+ Chrome | ✅ 搭載 | フル対応 |
| macOS Safari | ✅ Kyoko等 | フル対応 |
| Linux Chrome | ⚠️ 要インストール | 字幕表示のみ（ゲーム進行OK） |
| Chromium系以外 | 未サポート | MVP対象外 |

---

## 付録H：難易度プール生成仕様

### H.1 キッズ厳選リスト（150体・完全列挙）

以下の図鑑番号を `public/data/pools/kids.json` に配列として保存する。
スクリプトで自動生成するため、**手動編集不要**。

```javascript
// scripts/generate-pools.mjs より抜粋
const KIDS_POOL = [
  // --- 世代1の超メジャー (30体) ---
  1, 4, 7, 25, 26, 39, 52, 54, 58, 63,
  65, 74, 77, 81, 95, 104, 113, 122, 129, 131,
  132, 133, 143, 144, 145, 146, 147, 149, 150, 151,
  // --- 世代2の超メジャー (15体) ---
  152, 155, 158, 172, 173, 175, 181, 196, 197, 202,
  243, 244, 245, 249, 251,
  // --- 世代3の超メジャー (15体) ---
  252, 255, 258, 280, 302, 327, 359, 380, 382, 383,
  384, 385, 386, 374, 349,
  // --- 世代4の超メジャー (15体) ---
  387, 390, 393, 399, 417, 427, 448, 470, 471, 475,
  478, 483, 484, 487, 493,
  // --- 世代5の超メジャー (15体) ---
  495, 498, 501, 519, 531, 570, 572, 585, 587, 595,
  641, 643, 644, 646, 647,
  // --- 世代6の超メジャー (15体) ---
  650, 653, 656, 659, 669, 676, 700, 701, 702, 703,
  716, 717, 718, 719, 722,
  // --- 世代7の超メジャー (15体) ---
  725, 728, 731, 742, 745, 764, 765, 778, 785, 786,
  791, 792, 800, 802, 807,
  // --- 世代8の超メジャー (15体) ---
  810, 813, 816, 819, 831, 845, 854, 869, 870, 884,
  887, 888, 889, 890, 898,
  // --- 世代9の超メジャー (15体) ---
  906, 909, 912, 919, 921, 924, 926, 929, 935, 938,
  978, 998, 1000, 1007, 1008,
];
// 計 150
```

### H.2 各プールの生成ルール

```javascript
// scripts/generate-pools.mjs（全体）
import fs from 'fs';

const KIDS_POOL = [/* ↑上記リスト */];

// ガチ用の重み：キッズリストに含まれるIDは重み0.1、それ以外は1.0
const kidsSet = new Set(KIDS_POOL);
const POKEMON_MAX = 1025;

const pools = {
  kids: KIDS_POOL,
  normal: Array.from({ length: 649 }, (_, i) => i + 1),
  hard: Array.from({ length: POKEMON_MAX }, (_, i) => i + 1),
  gachi: Array.from({ length: POKEMON_MAX }, (_, i) => ({
    id: i + 1,
    weight: kidsSet.has(i + 1) ? 0.1 : 1.0,
  })),
};

fs.mkdirSync('public/data/pools', { recursive: true });
for (const [name, data] of Object.entries(pools)) {
  fs.writeFileSync(
    `public/data/pools/${name}.json`,
    JSON.stringify(data, null, 2),
    'utf-8'
  );
}
console.log('✅ Pools generated');
```

### H.3 ランダム抽選アルゴリズム

```typescript
// src/lib/random-pool.ts
export function pickRandomId(
  pool: number[] | { id: number; weight: number }[],
  excluded: Set<number>
): number | null {
  if (typeof pool[0] === 'number') {
    const candidates = (pool as number[]).filter((id) => !excluded.has(id));
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  // 重み付き抽選
  const weighted = (pool as { id: number; weight: number }[])
    .filter((e) => !excluded.has(e.id));
  const total = weighted.reduce((s, e) => s + e.weight, 0);
  let r = Math.random() * total;
  for (const e of weighted) {
    r -= e.weight;
    if (r <= 0) return e.id;
  }
  return weighted[weighted.length - 1]?.id ?? null;
}
```

### H.4 プール枯渇時の挙動

- `pickRandomId` が `null` を返したら、より広いプールに自動昇格
  - kids → normal → hard
- 全プールで枯渇した場合はゲーム終了（実質 1025問以上プレイ時）

---

## 付録I：スコア計算関数仕様

`src/lib/scoring.ts` に実装。

```typescript
import type { DifficultyLevel, Player } from '@/types';

const BASE_POINTS: Record<DifficultyLevel, number> = {
  kids: 100, normal: 200, hard: 300, gachi: 500,
};

/**
 * ズーム倍率から線形補間で獲得倍率を決定
 * zoom=4.0 → 3.0倍 / zoom=1.0 → 1.0倍
 */
export function zoomMultiplier(zoom: number): number {
  const clamped = Math.max(1.0, Math.min(4.0, zoom));
  return 1.0 + ((clamped - 1.0) / 3.0) * 2.0; // 1.0→1.0, 4.0→3.0
}

export function comboBonus(combo: number): number {
  if (combo >= 5) return 150;
  if (combo >= 3) return 50;
  return 0;
}

export function calcCorrectDelta(
  difficulty: DifficultyLevel,
  zoomAtBuzz: number,
  remainingSec: number,
  combo: number,
  hintUsed: boolean
): number {
  const base = BASE_POINTS[difficulty];
  const zMult = zoomMultiplier(zoomAtBuzz);
  const buzzBonus = Math.floor(remainingSec * 10);
  const cb = comboBonus(combo);
  let total = base * zMult + buzzBonus + cb;
  if (hintUsed) total = Math.floor(total * 0.7);
  return Math.floor(total);
}

export function calcWrongDelta(): number {
  return -50;
}

export function calcTimeoutDelta(): number {
  return 0;
}

/**
 * 誤答後は combo リセット
 */
export function nextCombo(prev: number, correct: boolean): number {
  return correct ? prev + 1 : 0;
}

/**
 * パーフェクトボーナス（全問正解時）
 * 結果画面（/result）で `GAME_OVER` 遷移後に1回だけ呼び出す。
 * プレイヤー本体の score に加算する。
 */
export function perfectBonus(player: Player, totalQuestions: number): number {
  const correctCount = player.caughtIds.length;
  return correctCount === totalQuestions ? Math.floor(player.score * 0.5) : 0;
}
```

---

## 付録J：フェーズ再整理（MVP必須 / ストレッチ / 将来）

レビューで指摘された「フェーズ混在」を解消する。§12 の内容をこの基準で再解釈。

### J.1 MVP必須（これが揃わないとゲームが成立しない）

1. Node.js / Next.js プロジェクト初期化（付録A）
2. PokeAPIマスタJSON生成（付録F）
3. 難易度プールJSON生成（付録H）
4. TypeScript型定義（付録B）
5. Zustandストア構築
6. シルエット＋ランダム切り出し画像処理（付録A.6）
7. 鳴き声再生（mp3優先、oggフォールバック）
8. 連続ズームアウトアニメーション
9. 3人ロール分離・Q/Pキー早押し
10. 状態マシン（付録C）
11. ホストポーズ機能（SPACE）
12. ホストジャッジ機能（1/2/9/0）
13. スコア計算（付録I）
14. 図鑑ライティング演出（簡易版：CSS transitionのみ）
15. 図鑑説明文表示
16. Web Speech API 読み上げ＋日本語フォールバック（付録G）
17. 基本画面（タイトル / 設定 / ゲーム / 結果）
18. 効果音（placeholder mp3 or Web Audio API合成音）

### J.2 ストレッチ（あると体験が上がる）

- Claude APIによる解説生成・ダミー選択肢生成
- AIによる説明文やさしい日本語化
- コンボボーナス・パーフェクトクリア
- BGM追加
- PAUSE時の赤パルスリング演出
- マイ図鑑の永続化（localStorage）

### J.3 将来拡張

- VOICEVOX連携
- Cloud TTS連携
- サブモード（進化系統・タイプ当て）
- セカンドスクリーン構成
- スマホブザー
- オンライン対戦

---

## 付録K：Zustand ストア設計

```typescript
// src/stores/gameStore.ts
import { create } from 'zustand';
import type {
  GamePhase, SessionConfig, Question, Player, BuzzEvent, PokemonMaster,
} from '@/types';

interface GameState {
  phase: GamePhase;
  config: SessionConfig | null;
  master: PokemonMaster[];
  currentQuestion: Question | null;
  questionIndex: number;
  timerStartedAt: number | null;
  pausedAt: number | null;
  elapsedBeforePause: number;
  buzzEvents: BuzzEvent[];
  currentBuzzer: 'P1' | 'P2' | null;
  usedPokemonIds: Set<number>;
  lockedOutSlot: 'P1' | 'P2' | null;

  // actions
  startSession: (config: SessionConfig, master: PokemonMaster[]) => void;
  loadNextQuestion: () => void;
  startPlaying: () => void;
  buzz: (slot: 'P1' | 'P2') => void;
  hostPause: () => void;
  hostResume: () => void;
  judge: (slot: 'P1' | 'P2', correct: boolean) => void;
  timeout: () => void;
  nextOrFinish: () => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  phase: 'IDLE',
  config: null,
  master: [],
  currentQuestion: null,
  questionIndex: 0,
  timerStartedAt: null,
  pausedAt: null,
  elapsedBeforePause: 0,
  buzzEvents: [],
  currentBuzzer: null,
  usedPokemonIds: new Set(),

  lockedOutSlot: null,

  startSession: (config, master) => set({
    config, master, phase: 'IDLE', questionIndex: 0, usedPokemonIds: new Set(),
    buzzEvents: [], lockedOutSlot: null, currentBuzzer: null,
  }),

  loadNextQuestion: () => {
    const { config, master, usedPokemonIds, questionIndex } = get();
    if (!config) return;
    set({ phase: 'QUESTION_LOADING' });
    // ハンデ戦：交互にプレイヤーの難易度プールから抽出
    const targetSlot: PlayerSlot = questionIndex % 2 === 0 ? 'P1' : 'P2';
    const player = config.players.find((p) => p.slot === targetSlot)!;
    const pool = loadPool(player.difficulty); // 付録H
    const id = pickRandomId(pool, usedPokemonIds);
    if (id === null) { set({ phase: 'GAME_OVER' }); return; }
    const pm = master.find((m) => m.id === id)!;
    const question = buildQuestion(pm, player.difficulty, targetSlot);
    set({
      currentQuestion: question,
      phase: 'PLAYING',
      timerStartedAt: performance.now(),
      pausedAt: null,
      elapsedBeforePause: 0,
      buzzEvents: [],
      currentBuzzer: null,
      lockedOutSlot: null,
    });
  },

  startPlaying: () => set({
    phase: 'PLAYING',
    timerStartedAt: performance.now(),
    elapsedBeforePause: 0,
  }),

  buzz: (slot) => {
    const s = get();
    if (s.phase !== 'PLAYING') return;
    if (s.lockedOutSlot === slot) return;
    const elapsed = s.elapsedBeforePause + (performance.now() - (s.timerStartedAt ?? 0));
    const remainingSec = Math.max(0, (s.config?.timeLimitPerQuestion ?? 12) - elapsed / 1000);
    const zoomAtBuzz = computeCurrentZoom(elapsed, s.currentQuestion!);
    const ev: BuzzEvent = { slot, timestamp: performance.now(), zoomAtBuzz, remainingSec };
    const events = [...s.buzzEvents, ev];
    const winner = resolveBuzz(events); // 付録C.2
    set({
      buzzEvents: events,
      currentBuzzer: winner,
      phase: 'JUDGING',
      pausedAt: performance.now(),
    });
  },

  hostPause: () => {
    const s = get();
    if (s.phase !== 'PLAYING') return;
    const elapsed = performance.now() - (s.timerStartedAt ?? 0);
    set({
      phase: 'PAUSED',
      pausedAt: performance.now(),
      elapsedBeforePause: s.elapsedBeforePause + elapsed,
    });
  },

  hostResume: () => {
    const s = get();
    if (s.phase !== 'PAUSED') return;
    set({
      phase: 'PLAYING',
      timerStartedAt: performance.now(),
      pausedAt: null,
    });
  },

  judge: (slot, correct) => {
    const s = get();
    if (s.phase !== 'JUDGING') return;
    if (s.currentBuzzer !== slot) return;
    const q = s.currentQuestion!;
    const ev = s.buzzEvents[s.buzzEvents.length - 1];
    const player = s.config!.players.find((p) => p.slot === slot)!;
    if (correct) {
      const delta = calcCorrectDelta(
        player.difficulty, ev.zoomAtBuzz, ev.remainingSec,
        player.combo + 1, /* hintUsed */ false
      );
      updatePlayer(slot, {
        score: player.score + delta,
        combo: player.combo + 1,
        caughtIds: [...player.caughtIds, q.pokemonId],
      });
      // 永続ストアへ追記（マイ図鑑）
      useCollectionStore.getState().addCatch(q.pokemonId, slot);
      set({
        phase: 'REVEAL',
        usedPokemonIds: new Set([...s.usedPokemonIds, q.pokemonId]),
      });
    } else {
      updatePlayer(slot, {
        score: player.score + calcWrongDelta(),
        combo: 0,
      });
      // 誤答したプレイヤーをロックアウトし、相手にチャンスを残す
      set({
        phase: 'PLAYING',
        lockedOutSlot: slot,
        currentBuzzer: null,
        timerStartedAt: performance.now(),
      });
    }
  },

  timeout: () => {
    const s = get();
    if (s.phase !== 'PLAYING') return;
    set({
      phase: 'REVEAL',
      usedPokemonIds: new Set([...s.usedPokemonIds, s.currentQuestion!.pokemonId]),
    });
  },

  nextOrFinish: () => {
    const s = get();
    const nextIdx = s.questionIndex + 1;
    if (nextIdx >= (s.config?.questionCount ?? 10)) {
      set({ phase: 'GAME_OVER' });
    } else {
      set({ questionIndex: nextIdx, phase: 'IDLE' });
    }
  },
}));

/**
 * ズームアニメーションの進捗から現在のズーム倍率を計算
 * - 鳴き声フェーズ（0〜3秒）は開始ズーム倍率を維持
 * - 3〜12秒で ease-out で 1.0 まで補間
 */
function computeCurrentZoom(elapsedMs: number, q: Question): number {
  const t = elapsedMs / 1000;
  if (t < 3) return q.initialZoom;
  if (t >= 12) return 1.0;
  const p = (t - 3) / 9; // 0〜1
  const easeOut = 1 - Math.pow(1 - p, 2);
  return q.initialZoom - (q.initialZoom - 1.0) * easeOut;
}

/**
 * 難易度別プールJSONをfetchする
 * public/data/pools/{difficulty}.json は付録Hで生成済み
 */
async function loadPool(
  difficulty: DifficultyLevel
): Promise<number[] | { id: number; weight: number }[]> {
  const res = await fetch(`/data/pools/${difficulty}.json`);
  return res.json();
}

/**
 * ポケモンマスタから Question を構築する
 * - 付録A.6 の computeBoundingBox → pickCropRect で切り出し領域を計算
 * - 付録D.2 の Claude API で N-1 個のダミー選択肢を取得（失敗時は同タイプからランダム）
 */
async function buildQuestion(
  pm: PokemonMaster,
  difficulty: DifficultyLevel,
  targetSlot: PlayerSlot
): Promise<Question> {
  const { initialZoom, choiceCount, cryPlays } = {
    kids:   { initialZoom: 3.0, choiceCount: 4, cryPlays: 2 },
    normal: { initialZoom: 4.0, choiceCount: 4, cryPlays: 1 },
    hard:   { initialZoom: 6.0, choiceCount: 6, cryPlays: 1 },
    gachi:  { initialZoom: 8.0, choiceCount: 6, cryPlays: 1 },
  }[difficulty];

  // 画像読み込み → BBox計算 → 初期クロップ矩形決定
  const img = await loadImage(pm.spriteUrl);
  const spriteBBox = computeBoundingBox(img); // 付録A.6
  const initialCropRect = pickCropRect(spriteBBox, initialZoom); // 付録A.6

  // 選択肢生成（Claude API失敗時は同タイプのランダム選出）
  const distractors = await fetchDistractors(pm, choiceCount)
    .catch(() => fallbackDistractors(pm, choiceCount));
  const choices = shuffle([pm.nameJa, ...distractors]);
  const correctIndex = choices.indexOf(pm.nameJa);

  return {
    index: useGameStore.getState().questionIndex,
    pokemonId: pm.id,
    targetPlayer: targetSlot,
    difficulty,
    choices,
    correctIndex,
    spriteBBox,
    initialCropRect,
    initialZoom,
    cryPlays,
  };
}

async function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * config.players をイミュータブルに更新する
 */
function updatePlayer(slot: PlayerSlot, patch: Partial<Player>) {
  useGameStore.setState((s) => {
    if (!s.config) return s;
    const players = s.config.players.map((p) =>
      p.slot === slot ? { ...p, ...patch } : p
    ) as [Player, Player];
    return { config: { ...s.config, players } };
  });
}
```

### 永続化ストア（マイ図鑑）

```typescript
// src/stores/collectionStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DexEntry } from '@/types';

interface CollectionState {
  entries: DexEntry[];
  addCatch: (pokemonId: number, by: 'P1' | 'P2') => void;
  reset: () => void;
}

export const useCollectionStore = create<CollectionState>()(
  persist(
    (set) => ({
      entries: [],
      addCatch: (pokemonId, by) => set((s) => {
        const existing = s.entries.find((e) => e.pokemonId === pokemonId);
        if (existing) {
          return { entries: s.entries.map((e) =>
            e.pokemonId === pokemonId
              ? { ...e, totalCatches: e.totalCatches + 1 }
              : e) };
        }
        return {
          entries: [...s.entries, {
            pokemonId,
            firstCaughtBy: by,
            firstCaughtAt: new Date().toISOString(),
            totalCatches: 1,
          }],
        };
      }),
      reset: () => set({ entries: [] }),
    }),
    { name: 'pokemon-quiz-collection' } // localStorage キー
  )
);
```

---

## 付録L：起動手順（README相当）

```bash
# 1. リポジトリクローン後
npm install

# 2. 環境変数準備
cp .env.example .env.local
# .env.local を編集して ANTHROPIC_API_KEY を設定

# 3. ポケモンデータを一括取得（初回のみ、20〜30分）
npm run build:data

# 4. 鳴き声 mp3 変換（ffmpeg が必要、任意）
bash scripts/convert-cries.sh

# 5. 効果音プレースホルダー生成（任意）
bash scripts/generate-placeholder-sounds.sh

# 6. 開発サーバ起動
npm run dev
# http://localhost:3000 をブラウザで開く
```

**必要なコマンドラインツール：**
- Node.js 20.11.0 以上（必須）
- npm（Node.js同梱）
- ffmpeg（任意、鳴き声の Safari 対応に必要）
- bash（Windows は Git Bash 推奨）

---

**📝 Document version:** 1.8
**📅 作成日:** 2026-04-23 / **更新日:** 2026-04-23
**👤 担当:** AIクイズ考案ディレクター
**🔄 更新履歴:**
- v1.1: クイズ形式を「部分拡大シルエット×鳴き声」に集約／🌟図鑑ライティング演出を追加／利用範囲を内部利用に明示
- v1.2: 🔊**図鑑説明文の読み上げ機能（TTS）** を追加（§6.4）／TTSアダプタ設計／PokeAPI 説明文データ追加
- v1.3: 🆕 **連続ズームアウトアニメーション**（段階制→なめらか）／🆕 **出題者ポーズ機能**（早押し自動停止＋手動停止）／出題者コントロールパネル／得点を連続倍率に変更
- v1.4: 🆕 **3人制構成**（出題者1 + 回答者2）に変更／出題者は基本固定／ホスト専用ショートカット＆パネル設計／セッションデータモデル更新／ファミリーモード追加
- v1.5: 🆕 **出題ポケモン選定ロジック**（§4.6）を明文化／難易度別ランダム抽選プール／重複制御／2人難易度のハンデ戦ロジック／AIは補助情報生成に専念する方針を明確化
- v1.6: 🆕 **技術仕様付録A〜L** を追加（+1000行）／プロジェクト構造・TypeScript型定義・状態機・Claude APIプロンプト集・効果音アセット・PokeAPIキャッシュ戦略・TTSフォールバック・難易度プール完全列挙・スコア関数・フェーズ再整理・Zustand設計・起動手順／§4.2と§4.6の矛盾（特徴点データ）を解消
- v1.7: 🔧 レビュー再指摘事項への対応／付録K Zustandアクション全実装（スタブ解消）／SpeakOptions・GameRuntimeState型追加／lockedOutSlot導入／サブモード型整合／ディレクトリ図と音源ファイル一致／コンボボーナス意味論統一／ズーム倍率表を計算式と整合／tsconfig等設定ファイル内容を明記／鳴き声再生回数管理ルール追加
- v1.8: 🎯 最終レビュー指摘の完全解消／`GameState`に`lockedOutSlot`宣言追加／C.1状態遷移表とbuzz実装の整合（PAUSED中は早押し無視）／`loadPool`/`buildQuestion`/`updatePlayer`/`loadImage`/`shuffle`の実体を付録Kに追加／`judge`正解時の`collectionStore.addCatch`呼び出しを明示
