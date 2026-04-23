# 🧪 Pokemon Quiz Battle テスト設計書

> **対象読者：** テスト設計を初めて行うエンジニア
> **前提：** 設計書 `pokemon_quiz_design.md` v1.8 を実装する直前の段階
> **ゴール：** 自律実装と並行してテストが走り、品質を担保できる状態を作る

---

# 📖 Part 1：テスト設計の基礎（5分で読める）

## 1.1 テストって何のためにやるの？

テストは「バグを見つける活動」だと思われがちですが、本質は **3つの役割** があります。

| 役割 | 何をするか | 例（本プロジェクト） |
|---|---|---|
| 🔍 **バグ検出** | コードの不具合を見つける | スコア計算が間違っていないか |
| 📋 **仕様確認** | 「こう動くべき」を明文化 | 「誤答したら-50pt」を実行コードで証明 |
| 🛡 **回帰防止** | 修正で他が壊れないか監視 | UI調整でスコアロジックが崩れていないか |

> **初心者へのアドバイス：**
> 最初は「バグを見つける」ではなく **「仕様を書く代わりにテストを書く」** と考えると取り組みやすいです。

## 1.2 テストの種類（3分類だけ覚えればOK）

```
         ▲
        ╱ ╲         少ない・遅い・全体的
       ╱E2E╲        ← ユーザーが触るフローを検証
      ╱─────╲
     ╱ 結合  ╲      ← 複数の部品を組み合わせて検証
    ╱─────────╲
   ╱  単体      ╲    ← 関数1つだけを検証
  ╱──────────────╲   多い・速い・部分的
```

| 種類 | 英語名 | 何を見るか | 本プロジェクトの例 |
|---|---|---|---|
| 🧩 **単体テスト** | Unit Test | 関数1つの入出力 | `zoomMultiplier(4.0) === 3.0` を検証 |
| 🔗 **結合テスト** | Integration Test | 複数モジュールの協調 | Zustandストアで状態遷移が正しく連鎖するか |
| 🎮 **E2Eテスト** | End-to-End Test | ユーザー操作の一連 | Q キー押下 → 正解判定 → 図鑑点灯まで |

## 1.3 テスト設計の5ステップ（初めての人向け）

以下を **順番通りに** やれば誰でもテスト設計できます。

```
Step 1: テスト対象を洗い出す
   ↓ （何をテストする？）
Step 2: テスト観点を抽出する
   ↓ （どんな観点で見る？）
Step 3: テストケースを作る
   ↓ （具体的な入出力は？）
Step 4: 優先順位をつける
   ↓ （全部は無理、どれから？）
Step 5: 実行計画を立てる
   ↓ （いつ誰が？）
```

### 各ステップの具体例（zoomMultiplier関数を例に）

**Step 1: テスト対象を洗い出す**
> `src/lib/scoring.ts` の `zoomMultiplier(zoom: number): number`

**Step 2: テスト観点を抽出する**
以下の観点で見る：
- ✅ **正常系**：仕様通りの入力で仕様通りの出力になるか
- ⚠️ **境界値**：最小値/最大値/境目で正しく動くか
- 🚫 **異常系**：仕様外の入力が来たときに壊れないか

**Step 3: テストケースを作る**
| # | 観点 | 入力 | 期待値 | 根拠 |
|---|---|---|---|---|
| 1 | 正常系 | `zoom = 1.0` | `1.0` | 付録I |
| 2 | 正常系 | `zoom = 4.0` | `3.0` | 付録I |
| 3 | 正常系（中間） | `zoom = 2.5` | `2.0` | 線形補間 |
| 4 | 境界値（下限外） | `zoom = 0.5` | `1.0` | clamp処理 |
| 5 | 境界値（上限外） | `zoom = 5.0` | `3.0` | clamp処理 |

**Step 4: 優先順位をつける**
- 🔴 High：スコア計算ロジック（ゲームの根幹）
- 🟡 Medium：状態遷移（誤動作するとバグに見える）
- 🟢 Low：UI演出（手動確認でもOK）

**Step 5: 実行計画を立てる**
- 単体テストは Vitest でCI時に自動実行
- E2Eは実装完了後に手動 + Playwrightで一部自動化

## 1.4 「どこから手をつけたらいいか分からない」への回答

初心者が最もつまづくポイントです。答えはシンプル：

### 🎯 最初の一手：「純粋関数から」

純粋関数 = 「入力が同じなら必ず同じ出力を返し、副作用がない関数」

本プロジェクトの純粋関数の例：
- `zoomMultiplier(zoom)` — 入力1つ、出力1つ
- `comboBonus(combo)` — 同上
- `calcCorrectDelta(...)` — 入力数個、出力1つ
- `resolveBuzz(events)` — 入力配列、出力1つ

これらは **テストが超簡単** で、しかも **ゲームの根幹ロジック** なので、効果が高い。

```typescript
// これだけでテスト完成
test('zoomMultiplier returns 3.0 at zoom=4.0', () => {
  expect(zoomMultiplier(4.0)).toBe(3.0);
});
```

> **初心者への鉄則：**
> **最初は純粋関数に絞ってOK**。UI・非同期・外部連携は後回しで十分です。

---

# 🎯 Part 2：本プロジェクトのテスト戦略

## 2.1 テスト方針

本プロジェクトは **「自律実装＋自動テスト」** を両立させるため、以下の方針を採用します。

| 項目 | 方針 |
|---|---|
| **テスト駆動度** | テストファースト寄り（実装前にテストケースを用意しておき、実装者（Claude Code）がテストを通す形で進める） |
| **カバレッジ目標** | コア純粋関数：90%以上 / ストア：80%以上 / UI：主要動線のみ |
| **自動/手動の切り分け** | ロジック＝自動、演出＝手動、外部API＝モック |
| **テストのタイミング** | `npm run typecheck && npm run test` を都度実行、CI化は任意 |

## 2.2 テストの優先度と範囲

### 🔴 **必須（MVP完走判定に含める）**

| # | 対象 | 理由 |
|---|---|---|
| T1 | 付録I スコア計算関数群 | ゲームの根幹、バグると体験が壊れる |
| T2 | 付録C `resolveBuzz` 同時押し判定 | 家族で揉める原因になる |
| T3 | 付録H `pickRandomId` 重複排除 | 同じポケモンが2回出ないことの保証 |
| T4 | 付録K Zustand ストアの状態遷移 | ゲーム進行の正しさ |
| T5 | 付録A.6 `computeBoundingBox` | 画像処理、数値が正しくないと切り出しが崩れる |

### 🟡 **推奨（余裕があれば）**

| # | 対象 | 理由 |
|---|---|---|
| T6 | `computeCurrentZoom` 時間補間 | アニメーションの時間依存バグ検出 |
| T7 | Claude API レスポンスのパース | 想定外フォーマットへの耐性 |
| T8 | TTS フォールバック（付録G.1） | 環境依存バグの早期発見 |

### 🟢 **手動でOK（自動化コスパが悪い）**

| # | 対象 | 手段 |
|---|---|---|
| T9 | 図鑑ライティング演出 | 実機で目視確認 |
| T10 | 鳴き声・効果音の再生 | 実機で耳で確認 |
| T11 | ズームアウトアニメの滑らかさ | 実機で目視確認 |
| T12 | 読み上げの声色・速度 | 実機で耳で確認 |

## 2.3 使うツール

| 種類 | ツール | 採用理由 |
|---|---|---|
| **テストランナー** | Vitest 1.6 | Jest互換、Next.jsで動作実績、高速 |
| **アサーション** | Vitest標準 (`expect`) | 追加ライブラリ不要 |
| **DOM/Component** | @testing-library/react 16 | React公式推奨 |
| **E2E** | Playwright 1.45 | Next.js公式推奨、クロスブラウザ |
| **モック** | Vitest `vi.mock` | Zustandストア・fetch・Claude APIをモック |

### 追加パッケージ（既存の付録A.3 package.jsonに追記）

```json
{
  "devDependencies": {
    "vitest": "1.6.0",
    "@vitest/ui": "1.6.0",
    "@testing-library/react": "16.0.0",
    "@testing-library/jest-dom": "6.4.6",
    "@testing-library/user-event": "14.5.2",
    "jsdom": "24.1.0",
    "@playwright/test": "1.45.0"
  },
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:ui": "vitest --ui",
    "test:e2e": "playwright test"
  }
}
```

---

# 🧩 Part 3：単体テストの設計（純粋関数）

## 3.1 付録I `scoring.ts` のテスト

### 対象関数
- `zoomMultiplier(zoom)`
- `comboBonus(combo)`
- `calcCorrectDelta(difficulty, zoomAtBuzz, remainingSec, combo, hintUsed)`
- `calcWrongDelta()`
- `nextCombo(prev, correct)`
- `perfectBonus(player, totalQuestions)`

### テストケース

**TC-I-01: zoomMultiplier の正常系（3点）**

| 入力 `zoom` | 期待値 | 根拠 |
|---|---|---|
| 1.0 | 1.0 | 式の下限 |
| 4.0 | 3.0 | 式の上限 |
| 2.5 | 2.0 | 線形補間の中間値（`1 + (1.5/3)*2 = 2.0`） |

**TC-I-02: zoomMultiplier の境界値（2点）**

| 入力 `zoom` | 期待値 | 根拠 |
|---|---|---|
| 0.5 | 1.0 | 下限 clamp |
| 5.0 | 3.0 | 上限 clamp |

**TC-I-03: comboBonus（3点）**

| 入力 `combo` | 期待値 |
|---|---|
| 2 | 0 |
| 3 | 50 |
| 5 | 150 |

**TC-I-04: calcCorrectDelta の典型ケース**

| ケース | difficulty | zoom | remainSec | combo | hintUsed | 期待値 |
|---|---|---|---|---|---|---|
| キッズ・全身 | kids | 1.0 | 0 | 1 | false | 100 |
| ふつう・最大ズーム早押し | normal | 4.0 | 10 | 1 | false | 200×3+100=700 |
| ガチ・5連続コンボ | gachi | 4.0 | 5 | 5 | false | 500×3+50+150=1700 |
| ヒント使用で30%減 | normal | 1.0 | 0 | 1 | true | Math.floor(200 × 0.7)=140 |

**TC-I-05: nextCombo（2点）**

| prev | correct | 期待値 |
|---|---|---|
| 3 | true | 4 |
| 3 | false | 0 |

### Vitestのテストコード例（これを `src/lib/__tests__/scoring.test.ts` に書く）

```typescript
import { describe, it, expect } from 'vitest';
import {
  zoomMultiplier, comboBonus, calcCorrectDelta,
  calcWrongDelta, nextCombo, perfectBonus,
} from '../scoring';

describe('scoring.ts', () => {
  describe('zoomMultiplier', () => {
    it.each([
      [1.0, 1.0],
      [4.0, 3.0],
      [2.5, 2.0],
    ])('zoom=%f → %f', (zoom, expected) => {
      expect(zoomMultiplier(zoom)).toBeCloseTo(expected, 5);
    });

    it('clamps below 1.0 to 1.0', () => {
      expect(zoomMultiplier(0.5)).toBe(1.0);
    });
    it('clamps above 4.0 to 3.0', () => {
      expect(zoomMultiplier(5.0)).toBe(3.0);
    });
  });

  describe('comboBonus', () => {
    it('returns 0 when combo < 3', () => {
      expect(comboBonus(2)).toBe(0);
    });
    it('returns 50 when 3 <= combo < 5', () => {
      expect(comboBonus(3)).toBe(50);
      expect(comboBonus(4)).toBe(50);
    });
    it('returns 150 when combo >= 5', () => {
      expect(comboBonus(5)).toBe(150);
      expect(comboBonus(10)).toBe(150);
    });
  });

  describe('calcCorrectDelta', () => {
    it('minimum case (kids, zoom=1.0, no bonus)', () => {
      expect(calcCorrectDelta('kids', 1.0, 0, 1, false)).toBe(100);
    });
    it('reduces 30% when hint used', () => {
      expect(calcCorrectDelta('normal', 1.0, 0, 1, true)).toBe(140);
    });
    it('gachi max zoom with 5-combo', () => {
      // 500*3 + 50 + 150 = 1700
      expect(calcCorrectDelta('gachi', 4.0, 5, 5, false)).toBeGreaterThanOrEqual(1700);
    });
  });

  describe('nextCombo', () => {
    it('increments on correct', () => {
      expect(nextCombo(3, true)).toBe(4);
    });
    it('resets on wrong', () => {
      expect(nextCombo(3, false)).toBe(0);
    });
  });
});
```

## 3.2 付録C `state-machine.ts` の `resolveBuzz` テスト

### 対象
付録C.2 の同時押し判定アルゴリズム

### テストケース

**TC-C-01: 単独早押し**
- 入力：`[{ slot: 'P1', timestamp: 1000, ... }]`
- 期待値：`'P1'`

**TC-C-02: 明確な先着差**
- 入力：P1=1000, P2=1050（50ms差）
- 期待値：`'P1'`（10ms を超えるので先着）

**TC-C-03: 同着（10ms以内）**
- 入力：P1=1000, P2=1005（5ms差）
- 期待値：`'P1'` または `'P2'`（ランダム）
- 検証方法：100回実行し、両者が少なくとも30回以上選ばれることを確認

### コード例

```typescript
import { describe, it, expect } from 'vitest';
import { resolveBuzz } from '../state-machine';

describe('resolveBuzz', () => {
  it('returns the only buzzer if alone', () => {
    expect(resolveBuzz([
      { slot: 'P1', timestamp: 1000, zoomAtBuzz: 3.0, remainingSec: 8 }
    ])).toBe('P1');
  });

  it('returns earliest when diff > 10ms', () => {
    expect(resolveBuzz([
      { slot: 'P2', timestamp: 1050, zoomAtBuzz: 3.0, remainingSec: 8 },
      { slot: 'P1', timestamp: 1000, zoomAtBuzz: 3.0, remainingSec: 8 },
    ])).toBe('P1');
  });

  it('randomly picks within 10ms window', () => {
    const counts = { P1: 0, P2: 0 };
    for (let i = 0; i < 200; i++) {
      const winner = resolveBuzz([
        { slot: 'P1', timestamp: 1000, zoomAtBuzz: 3.0, remainingSec: 8 },
        { slot: 'P2', timestamp: 1005, zoomAtBuzz: 3.0, remainingSec: 8 },
      ]);
      counts[winner]++;
    }
    expect(counts.P1).toBeGreaterThan(50);
    expect(counts.P2).toBeGreaterThan(50);
  });
});
```

## 3.3 付録H `random-pool.ts` のテスト

### テストケース

**TC-H-01: 重複排除**
- プール = `[1, 2, 3, 4, 5]`、excluded = `{1, 2}`
- 期待値：3, 4, 5のいずれか

**TC-H-02: プール枯渇**
- プール = `[1, 2]`、excluded = `{1, 2}`
- 期待値：`null`

**TC-H-03: 重み付き抽選の偏り**
- プール = `[{id:1, weight:10}, {id:2, weight:1}]`
- 1000回実行して id=1 が800回以上出ることを確認

## 3.4 付録A.6 `silhouette.ts` のテスト

画像処理系は jsdom では Canvas APIが制限されるため、**簡易モック** で検証：

**TC-S-01: `computeBoundingBox` — 既知の画像**
- 256x256 の PNG（中央128x128が不透明、周囲透過）を用意
- 期待値：`{x:64, y:64, w:128, h:128}` ±1 誤差まで許容

**TC-S-02: `pickCropRect` — 範囲内に収まる**
- bbox = `{x:0, y:0, w:100, h:100}`、zoomLevel=4
- 期待値：`w===25 && h===25 && 0<=x<=75 && 0<=y<=75`
- 100回実行して境界違反がないことを確認

---

# 🔗 Part 4：結合テスト（Zustandストア）

## 4.1 付録K gameStore のテスト方針

Zustandストアは **実コード（関数群）** なので、テストも普通の単体テストの感覚で書けます。

```typescript
import { useGameStore } from '@/stores/gameStore';

beforeEach(() => {
  useGameStore.setState(initialState); // 毎回リセット
});
```

## 4.2 主要シナリオ

**TC-Z-01: 正解フロー**
```
初期化 → loadNextQuestion → startPlaying → buzz('P1') → judge('P1', true)
```
期待値：
- `phase === 'REVEAL'`
- `players[0].score > 0`
- `players[0].caughtIds.includes(questionPokemonId)`
- `usedPokemonIds` に問題のIDが追加されている

**TC-Z-02: 誤答フロー**
```
初期化 → loadNextQuestion → startPlaying → buzz('P1') → judge('P1', false)
```
期待値：
- `phase === 'PLAYING'`
- `lockedOutSlot === 'P1'`
- `players[0].score === -50`
- `players[0].combo === 0`

**TC-Z-03: ロックアウト中のbuzz無視**
```
lockedOutSlot='P1' の状態で buzz('P1')
```
期待値：`phase` は変化しない

**TC-Z-04: ポーズ中のbuzz無視（付録C.1修正後の挙動）**
```
phase='PAUSED' で buzz('P1')
```
期待値：`phase === 'PAUSED'` のまま

**TC-Z-05: タイムアウト**
```
phase='PLAYING' で timeout()
```
期待値：
- `phase === 'REVEAL'`
- スコア変動なし
- `usedPokemonIds` にIDが追加

**TC-Z-06: 全問消化でGAME_OVER**
```
questionCount=3 で nextOrFinish を4回呼ぶ
```
期待値：`phase === 'GAME_OVER'`

**TC-Z-07: ポーズ→再開で経過時間が正しく加算**
```
startPlaying → 1秒経過 → hostPause → 2秒経過 → hostResume → 1秒経過
```
期待値：
- `elapsedBeforePause === 1000` ±50ms
- 再開後の `timerStartedAt` が更新されている

## 4.3 collectionStore のテスト

**TC-CS-01: 初回捕獲**
- `addCatch(25, 'P1')` 呼び出し
- 期待値：`entries.length === 1`、`firstCaughtBy === 'P1'`

**TC-CS-02: 2回目以降の捕獲で totalCatches 加算**
- `addCatch(25, 'P1')` を2回
- 期待値：`totalCatches === 2`、`firstCaughtBy` は変わらず

**TC-CS-03: localStorage永続化**
- `addCatch` 後、`localStorage.getItem('pokemon-quiz-collection')` が JSON を返す

---

# 🎮 Part 5：E2E テスト（Playwright）

## 5.1 必須シナリオ（手動でも自動でも可）

### E2E-01：タイトルから設定画面まで
1. `/` を開く
2. 「PRESS START」相当のボタンをクリック
3. `/setup` に遷移することを確認

### E2E-02：1問を完走する（最重要）
1. `/setup` で出題者名・P1・P2の難易度を入力
2. ゲーム開始
3. 鳴き声が再生され、シルエットが表示されることを確認
4. `Q` キー押下 → 早押しが反応
5. 選択肢の正解をクリック
6. 出題者が `1` キーで⭕判定
7. 図鑑モーダルに説明文が表示される
8. 「次の問題」ボタンで次問へ

### E2E-03：誤答 → 相手にチャンス
1. P1 が早押し → 出題者が `2` キーで❌判定
2. P1がロックアウトされ、P2だけが早押しできる状態になる
3. P2 が早押しして正解

### E2E-04：全問完走 → 結果画面
1. 3問設定で全問進行
2. `/result` に遷移
3. 勝者表示、スコア、捕獲コレクションが表示される

## 5.2 Playwright コード例（E2E-02）

```typescript
// e2e/quiz-flow.spec.ts
import { test, expect } from '@playwright/test';

test('1問を完走できる', async ({ page }) => {
  await page.goto('http://localhost:3000');
  await page.getByRole('button', { name: /start|スタート/i }).click();

  await page.fill('[data-testid="host-name"]', 'ママ');
  await page.fill('[data-testid="p1-name"]', 'ナナミ');
  await page.fill('[data-testid="p2-name"]', 'タロウ');
  await page.getByRole('button', { name: /はじめる/ }).click();

  // 鳴き声再生から少し待つ
  await page.waitForTimeout(1000);

  // P1 が早押し
  await page.keyboard.press('KeyQ');

  // 選択肢が出ているはず
  const firstChoice = page.locator('[data-testid="choice-0"]');
  await expect(firstChoice).toBeVisible();
  await firstChoice.click();

  // 出題者が正解ジャッジ
  await page.keyboard.press('Digit1');

  // 図鑑モーダルが表示される
  await expect(page.locator('[data-testid="dex-reveal"]')).toBeVisible();
});
```

---

# 🛠 Part 6：テスト実装の順序

## 6.1 初めての人はこの順番で

```
① 環境構築（Vitestをインストール & vitest.config.ts作成）
   ↓
② 純粋関数のテスト（scoring.ts → random-pool.ts → state-machine.ts）
   ↓ 🎉 ここで「テストって簡単！」と感じる
③ 画像処理のテスト（silhouette.ts）
   ↓
④ ストアのテスト（gameStore → collectionStore）
   ↓
⑤ コンポーネントのテスト（任意）
   ↓
⑥ E2Eテスト（Playwrightで主要動線1〜2本）
```

## 6.2 vitest.config.ts（最小構成）

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

## 6.3 vitest.setup.ts

```typescript
import '@testing-library/jest-dom/vitest';
```

## 6.4 ディレクトリ構造（テスト配置）

```
src/
├── lib/
│   ├── scoring.ts
│   ├── __tests__/
│   │   ├── scoring.test.ts
│   │   ├── state-machine.test.ts
│   │   ├── random-pool.test.ts
│   │   └── silhouette.test.ts
│   └── ...
├── stores/
│   ├── gameStore.ts
│   ├── __tests__/
│   │   ├── gameStore.test.ts
│   │   └── collectionStore.test.ts
│   └── ...
└── ...

e2e/
├── quiz-flow.spec.ts
├── judge-flow.spec.ts
└── full-session.spec.ts
```

## 6.5 実行コマンドまとめ

```bash
# 単体・結合テスト全実行
npm run test

# ウォッチモード（開発中）
npm run test:watch

# UI付きで見やすく
npm run test:ui

# E2Eテスト
npm run test:e2e
```

---

# 🎯 Part 7：手動テストチェックリスト

自動化が難しい演出系は、実機で以下を目視・体感チェック。

## 7.1 演出・アニメーション

- [ ] ズームアウトが滑らか（カクつきなし、9秒で全身）
- [ ] 鳴き声再生中にシルエットが部分拡大で表示
- [ ] 早押し時にズームが即フリーズ
- [ ] スペースキーでズームが即フリーズ
- [ ] ポーズ中に赤いPAUSEリングがパルス
- [ ] 正解時、図鑑スロットが黒→カラーにフェード（0.4秒）
- [ ] P1正解なら青、P2正解なら赤に点灯
- [ ] 図鑑モーダルがスライドインする
- [ ] 図鑑コンプリート時に祝福演出

## 7.2 音響

- [ ] 鳴き声がoggまたはmp3で再生される
- [ ] 効果音（ピロリン・カチッ）が再生される
- [ ] 音量が妥当（うるさすぎない・小さすぎない）
- [ ] 読み上げの声色が子どもモード/大人モードで変わる
- [ ] 読み上げ速度が設定通り（0.8/1.0/1.2倍）
- [ ] 日本語音声がない環境で字幕表示に切り替わる

## 7.3 入力

- [ ] `Q` キーでP1早押しが反応（P2は反応しない）
- [ ] `P` キーでP2早押しが反応（P1は反応しない）
- [ ] `Space` キーで出題者ポーズ
- [ ] `1` キー：P1正解
- [ ] `2` キー：P1不正解
- [ ] `9` キー：P2正解
- [ ] `0` キー：P2不正解
- [ ] `R` キー：鳴き声再生（cryPlaysが減る）
- [ ] `Enter` キー：次の問題

## 7.4 エラー経路

- [ ] Claude API キー未設定でもゲームが進行する（フォールバック動作）
- [ ] PokeAPIデータ未取得時にプレースホルダーで動作する
- [ ] 効果音ファイル不在時にWeb Audio ビープが鳴る
- [ ] ネットワーク切断時にAI機能がオフに切り替わる

---

# 📎 Part 8：自律実装プロンプトへの組み込み方

## 8.1 既存の実装プロンプトに追記する文言

`IMPLEMENTATION_KICKOFF_PROMPT.md` の「実装順序」に以下を追加：

```
【テスト実装（各ステップ並行）】
- Step 6（src/lib実装）と同時に src/lib/__tests__/ 配下に各 .test.ts を作成
  - scoring.test.ts、state-machine.test.ts、random-pool.test.ts、silhouette.test.ts は必須
  - 本プロジェクトのテスト設計書 test_design.md Part 3 のテストケース一覧に従うこと
- Step 7（src/stores実装）と同時に src/stores/__tests__/ 配下に gameStore.test.ts、collectionStore.test.ts を作成
  - test_design.md Part 4 のシナリオを全て実装
- package.json に Vitest 等のテスト関連 devDependencies を追加
  - test_design.md Part 2.3 の一覧通り
- vitest.config.ts および vitest.setup.ts を test_design.md Part 6.2-6.3 の通りに作成

【完走判定基準に追加】
✅ `npm run test` が全PASS（0 failures）
✅ 単体テストのカバレッジ：
   - src/lib/scoring.ts：90%以上
   - src/lib/state-machine.ts：90%以上
   - src/lib/random-pool.ts：85%以上
   - src/stores/gameStore.ts：80%以上
```

## 8.2 テストと実装を同時に進めるメリット

| メリット | 説明 |
|---|---|
| 🎯 仕様の具現化 | テストコードが「動く仕様書」になる |
| 🔄 即時フィードバック | 実装直後に壊れたら即分かる |
| 🧘 安心感 | Claude Code が「テストGreen＝完成」と明確に判断できる |
| 📉 リファクタ安全 | 後から改造しても回帰バグを検出できる |

---

# 🎓 Part 9：テスト設計のコツ（次回以降に活きる）

## 9.1 良いテストケースの作り方

### 同値クラス分割
同じ結果になる入力をグループ化し、代表だけをテストする。

例：`zoomMultiplier` の場合
- [0, 1.0) → 全部 1.0 にclamp（代表：0.5）
- [1.0, 4.0] → 線形（代表：1.0, 2.5, 4.0）
- (4.0, ∞) → 全部 3.0 にclamp（代表：5.0）

→ 無限の入力を5ケースに絞れる。

### 境界値分析
境目の値を必ずテストする（最も壊れやすい）。

例：コンボ判定 `combo >= 3 && combo < 5`
- 2（手前）
- 3（境目）
- 4（中）
- 5（次の境目）

## 9.2 やってはいけないこと

| アンチパターン | なぜダメか |
|---|---|
| ❌ 実装の内部を覗くテスト（private関数テストなど） | リファクタで壊れる |
| ❌ テスト内に業務ロジックを書く | テスト自体にバグが入る |
| ❌ 1つのテストで多くを確認 | どこで壊れたか分からない |
| ❌ `expect(true).toBe(true)` のような空振りテスト | 意味がない |
| ❌ 実行に時間がかかるテスト多数 | 開発サイクルが遅くなる |

## 9.3 迷ったときの指針

- **どこまでテストする？** → コア純粋関数は徹底、UIはスキップで良い
- **モックはどこまで？** → 外部API・時刻・乱数はモック、内部関数はそのまま
- **テストが書きにくい** → コードの設計が悪いサイン（リファクタで改善）
- **カバレッジは何%？** → 100%を目指さず、**「壊れたら困るところ」100%** を目標

---

# ✅ 最初の一歩（アクションアイテム）

初めてのテスト設計、以下を順番にやってみてください：

1. ☐ この設計書 `test_design.md` を通しで1回読む（15分）
2. ☐ 実装プロンプト `IMPLEMENTATION_KICKOFF_PROMPT.md` にテスト指示を追記する（次の回答で対応）
3. ☐ 新セッションで実装開始（Claude Code が実装＋テストを並行実施）
4. ☐ 実装完走後に `npm run test` が全PASSしていることを確認
5. ☐ Part 7 の手動チェックリストを使って実機確認

---

**📝 Document version:** 1.0
**📅 作成日:** 2026-04-23
**👤 担当:** AIクイズ考案ディレクター
