# Pokemon Quiz Battle 改善提案書

初回動作確認で発見された4点の課題について、**原因特定・修正可否・修正方針**をまとめます。

> 📅 作成日: 2026-04-24
> 🎯 対象バージョン: Phase 5 完了時点
> 🏷 優先度: ① 高 → ② 高 → ④ 高 → ③ 中

---

## 📋 課題サマリー

| # | 課題 | 修正可否 | 推定工数 | 影響範囲 |
|---|---|---|---|---|
| ① | 画面が縦に長く、スクロールしないと全体が見えない | ✅ 可能 | 小 | `game/page.tsx`, 各Componentのレイアウト |
| ② | 正解後・タイムアップ後もシルエットが一部表示のまま | ✅ 可能 | 小 | `SilhouetteCanvas.tsx` |
| ③ | プレイヤーへの操作説明画面がない | ✅ 可能 | 中 | 新規コンポーネント + `/` と `/setup` への組込 |
| ④ | 鳴き声も読み上げも聞こえない | ✅ 可能 | 小 | `game/page.tsx`, `tts.ts`, 設定画面 |

**結論：4点すべて修正可能。合計作業時間の見積もりは 60〜90分程度。**

---

## ① 画面サイズの最適化（1画面に収める）

### 現状の問題

- `src/app/game/page.tsx` はスコアボード・問題・選択肢・図鑑・ホストパネルを**縦方向に積み上げる**構造
- `SilhouetteCanvas` が `aspect-square w-full` で描画されており、横幅 800px のカラムでは**高さも 800px**になる
- 1080p モニターでも縦方向に収まらず、スクロールが発生

### 原因

```tsx
// src/app/game/page.tsx（現状）
<main className="min-h-screen flex flex-col">
  <ScoreBoard ... />   {/* 約 120px */}
  <div className="flex-1 grid md:grid-cols-[2fr_1fr] gap-4 p-4">
    <SilhouetteCanvas />   {/* aspect-square → カラム幅と同じ高さ */}
    <PokedexPanel />
  </div>
  <HostControlPanel />   {/* 約 160px */}
</main>
```

- `aspect-square` が高さを横幅と同じに固定してしまう
- コンテンツ合計が viewport 高さを超えても `min-h-screen` のため縦スクロールで対応する前提になっている

### 修正方針

**A. ビューポート固定レイアウトに変更**

```tsx
<main className="h-screen overflow-hidden flex flex-col">
  <ScoreBoard ... />                         {/* padding を詰めて高さ圧縮 */}
  <div className="flex-1 min-h-0 grid md:grid-cols-[1.4fr_1fr] gap-3 p-3">
    <div className="flex flex-col gap-2 min-h-0">
      <Timer />
      <SilhouetteCanvas className="flex-1 min-h-0" />   {/* aspect-square を廃止 */}
      <ChoiceButtons ... />                   {/* コンパクト版 */}
    </div>
    <PokedexPanel ... />
  </div>
  <HostControlPanel ... />
</main>
```

**B. 個別調整**

| 要素 | 変更内容 |
|---|---|
| `ScoreBoard` | padding を `p-4` → `p-2`、フォントサイズ調整。1行に P1/P2 収める |
| `SilhouetteCanvas` | `aspect-square` を削除し、`h-full w-full object-contain` で親サイズに追従 |
| `ChoiceButtons` | P1/P2 を左右2カラムではなく、**1セットの選択肢を中央に配置**（両プレイヤー共通の選択肢なので） |
| `PokedexPanel` | グリッドを 5列→6列 に、アイコン縮小 |
| `HostControlPanel` | 3段→2段構成、ボタン高さ圧縮（`py-2` → `py-1.5`） |
| 全体 | `gap-4` → `gap-2`、`p-4` → `p-3` |

### 期待効果

- 1920×1080 および 1366×768 の両方でスクロール不要
- タブレット（1024×768）では縦/横どちらでも1画面に収まる

---

## ② 正解時・タイムアウト時に全身表示する

### 現状の問題

- 正解ボタン（⭕）やタイムアウトで `REVEAL` フェーズに入った時、シルエットの**拡大位置が止まった瞬間のまま**
- ポケモンの色は戻る（シルエット解除）が、ズームは止まった倍率のまま→ 例: 3.5x で早押しした場合、正解後も一部拡大状態

### 原因

`src/components/SilhouetteCanvas.tsx` の zoom 値は `useZoomAnimation()` から供給される。このフックは `computeCurrentZoom(elapsed, question)` を呼ぶが、REVEAL に入った瞬間 `timerStartedAt = null` になっても **elapsedBeforePause（停止時の経過）** をそのまま使うため、凍結された倍率が残る。

```ts
// src/components/SilhouetteCanvas.tsx（現状）
const zoom = useZoomAnimation();
// ...
<div style={{ transform: `scale(${zoom})`, ... }}>
```

### 修正方針

**A. REVEAL/NEXT_PROMPT/GAME_OVER では zoom を 1.0 に固定**

```tsx
// src/components/SilhouetteCanvas.tsx
const rawZoom = useZoomAnimation();
const reveal = phase === 'REVEAL' || phase === 'NEXT_PROMPT' || phase === 'GAME_OVER';
const zoom = reveal ? 1.0 : rawZoom;
// transition-transform で滑らかに 1.0 へズームアウト
```

**B. CSS transition で「シュッ」と全体表示へ戻るアニメーション**

```tsx
<div
  className="transition-transform duration-500 ease-out"
  style={{ transform: `scale(${zoom})`, transformOrigin: ... }}
>
```

- 停止倍率 3.5x → 0.5秒で 1.0x まで縮小
- 同時に `filter: brightness(0)` を外すので「シルエット→全身カラー」のダブル演出

**C. 図鑑モーダルが開く前に**「ジャーン！」という**演出遅延**を設けることも可能（オプション）

### 期待効果

- 正解発表の演出として**ドラマチックなズームアウト**を追加
- 全問共通で正解ポケモンの姿が全身確認できる
- ユーザーの期待（「どんなポケモンだった？」）に応える

---

## ③ 操作説明画面の追加

### 現状の問題

- タイトル画面（/）から設定画面、そしてゲーム画面にいきなり突入する
- 初見ユーザー（特に子ども・家族）は**どのキーを押せば早押しできるか**が分からない
- ホスト（出題者）も 1/2/9/0 の判定キーを把握できていない

### 修正方針

**A. 2段階で情報提示**

#### A-1. タイトル画面に「あそびかた」ボタンを追加

```
┌─────────────────────────┐
│   POKEMON QUIZ BATTLE   │
│                         │
│    [ PRESS START ▶ ]    │
│    [ あそびかた ]        │
└─────────────────────────┘
```

クリックするとモーダルで詳細説明を表示。

#### A-2. ゲーム画面（/game）で初回のみオーバーレイを表示

ゲーム画面ロード時にフルスクリーンのオーバーレイが自動で出現し、以下を**プレイヤー別に**表示：

```
┌──────────────────────────────────────────────┐
│        🎮 操作説明                           │
├──────────────────────┬───────────────────────┤
│ 🔵 プレイヤー1       │ 🔴 プレイヤー2        │
│  わかったら          │  わかったら           │
│  【Q】を おす！      │  【P】を おす！       │
├──────────────────────┴───────────────────────┤
│ 🎙 出題者さん                                │
│  SPACE: 停止/再開                            │
│  1 ⭕ P1正解   2 ❌ P1不正解                 │
│  9 ⭕ P2正解   0 ❌ P2不正解                 │
│  Enter: 次の問題へ   R: 鳴き声もう一度       │
├──────────────────────────────────────────────┤
│  [ Enter キーで スタート！ ]                 │
└──────────────────────────────────────────────┘
```

**B. 実装構造**

新規コンポーネント:
- `src/components/HowToPlayOverlay.tsx` — 操作説明モーダル（タイトル画面用・ゲーム画面用で再利用）
- 状態管理: `useState` でローカルに表示/非表示制御。ゲーム画面版は `localStorage` に「既読フラグ」を保存して2回目以降は自動表示しない

**C. 子ども向け配慮**

- 大きな文字・絵文字・色分け
- ふりがな付き（例: 「しつもんしゃ（問題を だす ひと）」）
- 「OK！」ボタンを大きく

### 期待効果

- 家族全員が初回から迷わずプレイ可能
- 出題者（親）もキー操作を把握
- 子どもも自分のキー（Q または P）を覚えやすい

---

## ④ 鳴き声と読み上げが聞こえない問題

### 原因（2つに分離）

#### ④-A. 鳴き声（ポケモンの鳴き声）が鳴らない【根本原因を特定済み】

**原因**: PokeAPI から取得したファイルは `.ogg` 形式のみ（1024 files）で、**`.mp3` ファイルは存在しない**。しかし現在のコードは：

```ts
// src/app/game/page.tsx（現状）
const a = new Audio(`/sounds/cries/${currentQuestion.pokemonId}.mp3`);
```

`.mp3` 拡張子で Audio を作成しているため、全問題で 404 エラー→無音。

**修正方針**:

**プランA（即時対応・推奨）**: `.ogg` ファイルを直接再生するようコードを変更

```ts
// HTML5 <audio> は複数ソースをサポート — mp3 を先に、無ければ ogg
const a = new Audio();
a.src = `/sounds/cries/${id}.ogg`;   // ogg を直接指定（全ブラウザ対応）
```

Chrome/Edge/Firefox は全て `.ogg` を再生可能。Safariのみ非対応だが、設計書で**Safari は MVP 対象外**と明記されている（§F.2）。

**プランB（将来対応）**: ffmpeg をインストールして `scripts/convert-cries.sh` を実行し、1024個の `.ogg` → `.mp3` 変換。Safari対応の時だけでよい。

#### ④-B. 説明文の読み上げ（TTS）が聞こえない

**考えられる原因（優先度順）**:

1. **Windows に日本語音声がインストールされていない**
   - Windows 10/11 はデフォルトで Haruka/Ayumi/Sayaka のいずれかが入っているはずだが、Pro版や英語設定環境では未インストールのケースあり
   - **確認方法**: ブラウザの Developer Tools → Console に `[TTS] No Japanese voice available` の警告が出ているか確認
2. **`speechSynthesis.getVoices()` が空配列を返している**
   - Chrome では初回ロード時に `onvoiceschanged` イベント待ちが必要
   - 現状の実装は 2秒タイムアウトがあるが、それでも間に合わないケースあり
3. **TTS チェックボックスが OFF になっている**
   - setup画面「🔊 図鑑説明の音声読み上げ（TTS）」が ON か確認
4. **ブラウザの音量 / ミュート / タブの音量ミキサー設定**

**修正方針**:

**A. デバッグ可視化（即時対応）**

- `setup` 画面に「🔊 TTSテスト再生」ボタンを追加
  - クリックすると「テスト音声です」と読み上げを即実行
  - 再生できなければ「音声未検出」と赤文字で表示
  - ブラウザで利用可能な音声一覧（`speechSynthesis.getVoices()` の結果）もドロップダウンで表示

**B. 音声検出ロジックの強化**

- 現在の WebSpeechAdapter のタイムアウトを 2秒 → 5秒に延長
- Japanese voice が見つからない場合は**任意の音声（例: デフォルト英語）でも再生する**オプションを追加（発音は悪いが完全無音よりマシ）

**C. 日本語音声インストール手順を USER_TASKS.md に追記**

```
Windows 設定 → 時刻と言語 → 音声認識
→ 「音声を管理」→ 「音声を追加」→ 日本語（日本）
```

追加後はブラウザを再起動するとOS音声が反映される。

**D. TTS OFF でも必ず字幕表示**

現状すでに`DexRevealModal` に flavorText が表示されているので、音声が出なくても**情報は常に画面で見える**状態は達成済み。

### 期待効果

- 鳴き声: コード1行修正で**即解決**
- TTS: デバッグボタンで「どこで詰まっているか」が瞬時に切り分け可能
- 日本語音声なし環境でも、字幕は必ず表示

---

## 📐 全体実装順序（提案）

### Step 1: 即効性のある修正（30分）
1. **④-A の鳴き声修正**（1行変更）
2. **② の全身表示修正**（SilhouetteCanvas に3行追加）
3. **① の画面レイアウト調整**（複数ファイルの className 変更）

### Step 2: UX改善（30分）
4. **③ の操作説明オーバーレイ**（新規コンポーネント1つ + 既存2ページへの組込）

### Step 3: 音声デバッグ支援（15分）
5. **④-B の TTS テスト機能**（setup画面にボタン追加）

### Step 4: 動作確認（15分）
6. Playwright で E2Eテスト再実行 — 既存3件がPASSすること
7. ブラウザで実機動作確認（1920×1080 / 1366×768 / タブレット）

---

## ✅ 修正後の完走判定

以下がすべて満たされれば改善完了とします:

- [ ] 1画面スクロールなしでゲーム画面全体が見える（1920×1080）
- [ ] 正解時にシルエットが全身へ滑らかにズームアウトする
- [ ] タイトル画面に「あそびかた」ボタンがある
- [ ] ゲーム画面初回表示時に操作説明オーバーレイが出る（localStorage 既読で2回目はスキップ）
- [ ] Chrome/Edge でポケモンの鳴き声が聞こえる（`.ogg` 直接再生）
- [ ] Setup 画面で「TTSテスト」ボタンを押すと「テスト音声です」と読み上げられる
- [ ] TTS 利用不可環境でも図鑑説明文は画面に表示される
- [ ] 既存の Unit Test 48件 + E2Eテスト 3件が全 PASS
- [ ] `npm run typecheck` / `npm run lint` が エラー 0

---

## 💬 ユーザーに確認したい点

1. 画面レイアウトで**優先して見たい要素**はどれですか？（例: シルエット画像を大きく vs. 図鑑を大きく）
2. 操作説明オーバーレイは **毎回表示** でも良いですか？ それとも **初回のみ** が好みですか？
3. TTS テスト機能で Windows の音声一覧を表示したら、**どの音声を使うか選べる UI** もあった方がよいですか？
4. ffmpeg インストールして Safari 対応まで進めるか、Chrome/Edge 専用で良いか？

> ご確認・ご判断いただければ、即実装に入ります。実装は Phase 5 と同じ流れで、各項目完了ごとに簡潔に報告します。
