# Pokemon Quiz Battle 改善提案書 v3

v2 から **「プレイヤー別GETコレクション表示」** に図鑑仕様を刷新した最終版です。

> 📅 作成日: 2026-04-24
> 🎯 v2 からの変更: 図鑑 → **プレイヤー別の捕獲コレクション（画面下部・左右分割）**
> 🏷 実装可能性: **すべて対応可能**

---

## 🎯 今回の仕様変更ポイント

### 旧仕様（v1・v2）
- 画面右サイドに共通の図鑑パネルを配置
- 捕獲したポケモンが1箇所にまとまって並ぶ
- 「誰が捕獲したか」は枠線の色でしか識別できなかった

### ✅ 新仕様（v3）
- **画面下部を左右に分割**、P1 / P2 それぞれ **専用の GET コレクションエリア**
- 各プレイヤーが正解したポケモンを **その場でカラー全体シルエット** として並べる
- **「問題数 / 正解数」が一目でわかる進捗バッジ付き**（例: `3/10 GET!`）
- 試合中のライバル心を煽る演出（相手のコレクションが増えていくのが見える）

### 新レイアウト イメージ

```
┌────────────────────────────────────────────────┐
│ 🔵 P1: ナナミ 1200pt    🔴 P2: タロウ 980pt    │  ← スコアボード
├────────────────────────────────────────────────┤
│                                                │
│                                                │
│         🐾  大きなシルエット                    │  ← 画面約45%
│         （中央・問題画像）                      │
│                                                │
│                                                │
├────────────────────────────────────────────────┤
│  [1] ピカチュウ      [2] ライチュウ             │  ← 選択肢
│  [3] ピチュー        [4] プラスル               │
├───────────────────────┬────────────────────────┤
│ 🔵 P1 GET  3/10 🏆   │ 🔴 P2 GET  2/10          │  ← 捕獲コレクション
│ ┌──┬──┬──┬──┐        │ ┌──┬──┬──┐             │     （プレイヤー別）
│ │⚡│🔥│🌿│  │        │ │💧│✨│  │             │
│ └──┴──┴──┴──┘        │ └──┴──┴──┘             │
├───────────────────────┴────────────────────────┤
│ 🎙 HOST: おかあさん  [⏸停止] [▶次へ] [⭕P1正解] │  ← ホスト操作
│                      [❌P1不正解] [⭕P2][❌P2]  │     （マウス主体）
└────────────────────────────────────────────────┘
```

---

## 🎨 プレイヤー別 GET コレクション詳細仕様

### A. 表示位置
- 画面下部、ホストパネルの上
- 左半分 = P1エリア（青枠）、右半分 = P2エリア（赤枠）

### B. 各エリアの内容

```
┌───────────────────────────┐
│ 🔵 P1 ナナミ  GET 3/10   │  ← ヘッダー：名前・進捗
├───┬───┬───┬───┬───┬───┤
│🟡│🔥│🌿│   │   │   │      ← 捕獲したポケモンを順に表示
└───┴───┴───┴───┴───┴───┘     （Q1〜Q3 の正解ぶん）
```

| 要素 | 仕様 |
|---|---|
| **ヘッダー** | プレイヤー色の背景 + 名前 + `GET n/総問題数` |
| **進捗バッジ** | `3/10` の右側に、パーフェクト時 🏆 / 半分以上達成時 ⭐ |
| **アイコン** | 実際のポケモン画像（`PokemonMaster.spriteUrl`）をそのまま表示 |
| **サイズ** | 約 60×60px のアイコン（画面に応じて可変） |
| **並び順** | **捕獲した順に左から**（最新のゲット分は右端） |
| **空きスロット** | 表示しない（未捕獲分は白枠 or 完全非表示） |
| **ホバー** | マウスオーバーで名前がツールチップ表示 |
| **捕獲演出** | 新規捕獲時に `scale(0) → scale(1.1) → scale(1.0)` のポップアニメーション（400ms） |

### C. 問題数別の調整

| questionCount | 表示枠数 | 視覚 |
|---|---|---|
| 3 問 | 最大3枠 | 大きめのアイコン 80px |
| 5 問 | 最大5枠 | 標準サイズ 70px |
| 10 問 | 最大10枠 | コンパクト 55px |
| 15〜20 問 | 横スクロール or 2段組 | 50px |

### D. GAME_OVER 時の演出

- 結果画面（/result）に移行する際、捕獲コレクションが **拡大演出でフェードアウト**
- 結果画面では各プレイヤーの捕獲を**大きく並べて表示**：

```
結果画面レイアウト:
┌────────────────────────────────────┐
│ 🏆 WINNER: ナナミ (P1)              │
├────────────────────────────────────┤
│ 🔵 P1: 1200pt  GET 6/10            │
│ ⚡🔥🌿💧✨⭐                      │
│                                    │
│ 🔴 P2: 980pt  GET 4/10              │
│ 🟣🟠🌿💧                           │
└────────────────────────────────────┘
```

---

## 📐 データモデルへの影響

### 既存の型で対応可能（追加変更なし）

```ts
// src/types/index.ts （既存）
export interface Player {
  slot: PlayerSlot;
  name: string;
  color: 'blue' | 'red';
  difficulty: DifficultyLevel;
  buzzerKey: 'Q' | 'P';
  score: number;
  combo: number;
  caughtIds: PokemonId[];   // ← ここをそのまま利用
}
```

- P1 / P2 それぞれの `caughtIds` を順序通りに描画するだけでOK
- 既存の `judge('P1', true)` で `caughtIds` への追記がすでに行われているため、**store のロジック変更は不要**

### collectionStore は「累計図鑑」として別役割

| ストア | 役割 |
|---|---|
| `gameStore.config.players[].caughtIds` | **今セッションの P1/P2 別ゲット**（画面下の GET コレクション） |
| `collectionStore.entries` | **全セッション累計のマイ図鑑**（将来の `/pokedex` 画面用に保持） |

今回の画面変更では gameStore を使うので、collectionStore の既存機能には一切影響なし。

---

## 🔧 実装変更ファイル（v2 からの追加・修正）

| ファイル | v2→v3 の変更 |
|---|---|
| `src/components/PokedexPanel.tsx` | **廃止**（`GetCollectionRow` に置換） |
| `src/components/GetCollectionRow.tsx` | **新規**：プレイヤー1人分の GET エリア（1コンポーネント） |
| `src/components/GetCollectionDock.tsx` | **新規**：下部の左右2カラムラッパー |
| `src/app/game/page.tsx` | レイアウト下部に `GetCollectionDock` を配置 |
| `src/app/result/page.tsx` | 結果画面も同じ `GetCollectionRow` を再利用して拡大表示 |

### 新規コンポーネントの概要

```tsx
// src/components/GetCollectionRow.tsx
export function GetCollectionRow({
  player,
  totalQuestions,
  masterById,
}: {
  player: Player;
  totalQuestions: number;
  masterById: Map<number, PokemonMaster>;
}) {
  const ratio = player.caughtIds.length / totalQuestions;
  const badge = ratio === 1.0 ? '🏆' : ratio >= 0.5 ? '⭐' : '';
  const borderColor = player.color === 'blue' ? 'border-p1' : 'border-p2';

  return (
    <div className={`flex-1 border-2 ${borderColor} rounded-lg p-2 bg-slate-800`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-bold">
          {player.color === 'blue' ? '🔵' : '🔴'} {player.slot} {player.name}
        </span>
        <span className="text-xs">
          GET {player.caughtIds.length}/{totalQuestions} {badge}
        </span>
      </div>
      <div className="flex gap-1 overflow-x-auto">
        {player.caughtIds.map((id, idx) => {
          const pm = masterById.get(id);
          if (!pm) return null;
          return (
            <div
              key={`${id}-${idx}`}
              className="flex-shrink-0 w-14 h-14 rounded bg-slate-900 p-1 animate-[popIn_0.4s_ease-out]"
              title={pm.nameJa}
            >
              <img src={pm.spriteUrl} alt={pm.nameJa} className="w-full h-full object-contain" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

```tsx
// src/components/GetCollectionDock.tsx
export function GetCollectionDock({ config, masterById }: {...}) {
  return (
    <div className="grid grid-cols-2 gap-2 p-2">
      <GetCollectionRow player={config.players[0]} totalQuestions={config.questionCount} masterById={masterById} />
      <GetCollectionRow player={config.players[1]} totalQuestions={config.questionCount} masterById={masterById} />
    </div>
  );
}
```

### popIn アニメーションのCSS（globals.cssに追加）

```css
@keyframes popIn {
  0%   { transform: scale(0);    opacity: 0; }
  60%  { transform: scale(1.15); opacity: 1; }
  100% { transform: scale(1.0);  opacity: 1; }
}
```

---

## 📝 v2 で決定した他の仕様（変更なし・再掲）

### ① 画面レイアウト
- `h-screen overflow-hidden` で1画面固定
- シルエット最大化

### ② 正解時の全身表示
- REVEAL フェーズで zoom=1.0 + 500ms transition

### ③ 操作説明オーバーレイ
- ゲーム画面（/game）に入るたびに表示
- Enter または任意クリックで閉じる
- localStorage は使わない

### ④-A 鳴き声
- `.ogg` 直接再生

### ④-B TTS
- setup画面にテスト再生ボタン

### 🆕 自動正誤判定
- JUDGING 中の `1〜6` = buzz したプレイヤーの選択肢 → 自動判定
- ホストの 1/2/9/0 キー判定は廃止、マウスクリックに統一

---

## 🗓 実装順序（v3）

### Phase 6.1: 基盤改修（30〜40分）
1. `answer(index)` アクションを gameStore に追加 + ユニットテスト
2. `useKeyBindings` のキーマップ変更（1〜6 → answer）
3. `SilhouetteCanvas` の REVEAL 時 zoom=1.0 + transition
4. 鳴き声 `.ogg` 直参照に変更

### Phase 6.2: UI刷新（40〜50分）
5. `HowToPlayOverlay` 新規作成、/game 入場時に毎回表示
6. タイトル画面に「あそびかた」ボタン追加
7. ゲーム画面レイアウトを `h-screen` 1画面収納に
8. **`GetCollectionRow` / `GetCollectionDock` 新規作成（プレイヤー別GET表示）** 🆕
9. `PokedexPanel` を削除、新仕様に置き換え
10. popIn アニメーションを globals.css に追加
11. `HostControlPanel` をマウスクリック前提に
12. `ChoiceButtons` の数字バッジ強調、JUDGING時ハイライト

### Phase 6.3: 結果画面 + 音声 + テスト（20〜25分）
13. 結果画面（/result）も `GetCollectionRow` を再利用して拡大表示
14. setup画面に「TTSテスト再生」ボタン
15. E2Eテストを新キーマップに対応して更新
16. 全テスト・lint・typecheck・実機動作確認

**合計 90〜115分**

---

## ✅ 修正後の完走判定（v3版）

- [ ] 1画面スクロールなしでゲーム画面全体が見える
- [ ] シルエットが正解/タイムアウト時に全身ズームアウト
- [ ] タイトル画面に「あそびかた」ボタンがある
- [ ] ゲーム画面へ入るたびに操作説明オーバーレイが表示される
- [ ] 回答者が JUDGING 中に `1〜4`（または `1〜6`）を押すと自動で正誤判定される
- [ ] 画面の「⭕正解」「❌不正解」ボタンをクリックで手動判定も可能
- [ ] **画面下部に P1 / P2 専用の GET コレクションエリアが左右に並ぶ** 🆕
- [ ] **捕獲した瞬間にカラー画像がポップアニメーションで追加される** 🆕
- [ ] **`GET n/totalQuestions` の進捗表示と達成バッジ（🏆/⭐）が出る** 🆕
- [ ] 結果画面でも同じスタイルで捕獲コレクションが大きく並ぶ
- [ ] Chrome で鳴き声が聞こえる
- [ ] Setup で TTSテストボタンが動作
- [ ] Unit Test 48件 + 新規3件 = 51件 全PASS
- [ ] E2Eテスト 3件 全PASS
- [ ] `npm run typecheck` / `lint` / `test` / `test:e2e` 全クリア

---

## 🚦 最終ご確認

以下の仕様で実装に入ります。**問題なければ「実装OK」とお伝えください**。

### 確定事項（v3）

1. **キー自動判定**: JUDGING 中 `1〜6` = buzz したプレイヤーの選択肢番号で自動判定
2. **ホストの 1/2/9/0 キー廃止**: マウスクリックボタンで手動判定
3. **画面下部に P1/P2 別 GET コレクション**: 各自のゲットポケモンをカラー画像で横並び表示 🆕
4. **`GET n/m` の進捗表示**: プレイヤーごとに正解数/総問題数を表示 🆕
5. **捕獲時のポップアニメーション**: `scale(0) → 1.15 → 1.0` (400ms) 🆕
6. **操作説明**: ゲーム画面に入るたびに毎回表示
7. **鳴き声**: `.ogg` 直接再生（Chrome のみ対応）
8. **TTS**: 設定画面にテスト再生ボタン、音声選択UIは省略

### 調整したい細部（任意・お聞かせください）

- 捕獲アイコンのサイズ: 5問なら **大** / 10問なら **中** / 15〜20問なら **小** に自動調整で良いか？
- コレクション枠の背景色: 現案は薄い青（P1側）・薄い赤（P2側）だが、**ポケモンの黄色/赤/緑など自然色**にした方が見栄えする？
- 結果画面での捕獲表示: ゲーム画面と同じサイズ？ **より大きくドーン！と見せる** 演出が良い？
- パーフェクト達成時（GET n/n）の特別演出: バッジ🏆だけで良いか、**画面全体に🎉エフェクト** も欲しいか？

以上、ご判断いただければ **Phase 6 実装 → 全機能動作確認** までフルでお任せいただけます。
