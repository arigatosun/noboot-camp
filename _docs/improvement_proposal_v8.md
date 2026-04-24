# Pokemon Quiz Battle 改善提案書 v8

v7 までで基本体験は完成。v8 では「**早押しした後、永遠に考え込めてしまう**」という戦略的抜け道を塞ぐための **5 秒回答制限** を追加する。

> 📅 作成日: 2026-04-24
> 🎯 v7 → v8: JUDGING フェーズに 5 秒タイマーを追加、時間切れなら自動で誤答扱い
> 🏷 実装規模: **30 〜 40 分**

---

## 🎯 課題

### 現状の問題

- プレイヤーが早押し（Q または P）すると `phase='JUDGING'`、タイマー・ズーム共に停止
- 選択肢（1〜6）を押すまでの制限時間がないため、**延々と考え込める**
- これは「戦略的に buzz → シルエット固定 → ゆっくり考える」という抜け道になる
- 対戦相手にとって不公平（相手は考える機会を奪われ、待つしかない）

### あるべき姿

```
buzz 押下
  ↓
JUDGING フェーズ（5 秒カウントダウン開始）
  ├── 5秒以内に 1〜6 押下 or ホストが手動判定 → 通常のjudge
  └── 5秒経過 → 自動で誤答扱い（-50pt、ロックアウト、相手に回答権）
```

---

## 🔧 実装方針

### 追加する定数

```ts
// src/lib/state-machine.ts（または gameStore.ts）
export const ANSWER_TIME_LIMIT_MS = 5000;
```

### ストアの変更

#### GameRuntimeState / GameState に 1 フィールド追加

```ts
// src/types/index.ts（GameRuntimeState）と gameStore.ts（GameState）
answerDeadline: number | null;  // performance.now() ベースのデッドライン
```

#### buzz アクションで設定

```ts
// src/stores/gameStore.ts
buzz: (slot) => {
  ...
  set({
    ...
    answerDeadline: now + ANSWER_TIME_LIMIT_MS,  // 🆕
  });
},
```

#### 各種リセット箇所でクリア

- `loadNextQuestion` / `nextOrFinish` / `resetAll`
- `judge`（正誤問わず、JUDGING から抜けるとき）
- `timeout`（REVEAL に遷移するとき）

```ts
answerDeadline: null,
```

### UI 側の処理

#### 新規フック `useAnswerTimer`

```ts
// src/hooks/useAnswerTimer.ts
'use client';
import { useEffect, useState } from 'react';
import { useGameStore } from '@/stores/gameStore';

export function useAnswerTimer(onExpire: () => void): number {
  const [remainingMs, setRemainingMs] = useState(0);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const s = useGameStore.getState();
      if (s.phase !== 'JUDGING' || s.answerDeadline === null) {
        setRemainingMs(0);
        raf = requestAnimationFrame(tick);
        return;
      }
      const rem = Math.max(0, s.answerDeadline - performance.now());
      setRemainingMs(rem);
      if (rem <= 0) {
        onExpire();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onExpire]);

  return remainingMs;
}
```

#### ゲーム画面で結線

```tsx
// src/app/game/page.tsx
const handleAnswerTimeout = useCallback(() => {
  const s = useGameStore.getState();
  if (s.phase !== 'JUDGING' || !s.currentBuzzer) return;
  playSfx('wrong');
  judge(s.currentBuzzer, false);
}, [judge]);

const answerRemainingMs = useAnswerTimer(handleAnswerTimeout);
```

#### 表示：選択肢の上に大きくカウントダウン

```tsx
{phase === 'JUDGING' && (
  <div className={clsx(
    'text-center text-lg font-bold',
    answerRemainingMs <= 2000 ? 'text-red-400 animate-pulse' : 'text-yellow-300'
  )}>
    ⏱ 残り {(answerRemainingMs / 1000).toFixed(1)} 秒で 答えてね！
  </div>
)}
```

- 3 秒未満で黄色 → 2 秒以下で赤色 + パルス
- 既存の「選択肢キー 1〜6 を おして！」文言の上に配置

---

## 📂 影響ファイル

| ファイル | 変更内容 | 規模 |
|---|---|---|
| `src/types/index.ts` | `GameRuntimeState.answerDeadline: number \| null` 追加 | 極小 |
| `src/stores/gameStore.ts` | `GameState.answerDeadline` 追加、`buzz`/`judge`/`timeout`/`loadNextQuestion`/`nextOrFinish` で設定・解除、定数 `ANSWER_TIME_LIMIT_MS = 5000` | 中 |
| `src/hooks/useAnswerTimer.ts` | **新規**：rAF ベースの回答残時間フック | 小 |
| `src/app/game/page.tsx` | `useAnswerTimer` を組込、タイムアウト時に `judge(currentBuzzer, false)`、カウントダウン UI 表示 | 中 |
| `src/stores/__tests__/gameStore.test.ts` | TC-Z-12：buzz で `answerDeadline` が設定される / judge で null に戻る / loadNextQuestion で null | 小 |

### テスト追加

**TC-Z-12: buzz 時に answerDeadline が設定される**
```ts
it('buzz 時に answerDeadline が now + 5000ms に設定される', () => {
  const base = 10_000;
  let now = base;
  const spy = vi.spyOn(performance, 'now').mockImplementation(() => now);

  useGameStore.getState().startSession(makeConfig(), makeMaster(), { kids: [25] });
  useGameStore.getState().loadNextQuestion();
  useGameStore.getState().startPlaying();
  now = base + 2000;
  useGameStore.getState().buzz('P1');
  expect(useGameStore.getState().answerDeadline).toBe(base + 2000 + 5000);
  spy.mockRestore();
});
```

**TC-Z-13: judge 完了で answerDeadline が null になる**
```ts
it('judge(correct) または judge(wrong) で answerDeadline が null に戻る', () => {
  useGameStore.getState().startSession(makeConfig(), makeMaster(), { kids: [25] });
  useGameStore.getState().loadNextQuestion();
  useGameStore.getState().startPlaying();
  useGameStore.getState().buzz('P1');
  expect(useGameStore.getState().answerDeadline).not.toBeNull();
  useGameStore.getState().judge('P1', true);
  expect(useGameStore.getState().answerDeadline).toBeNull();
});
```

**TC-Z-14: loadNextQuestion で answerDeadline が null にリセットされる**

---

## 🎮 インタラクション設計

### 正常フロー（5秒以内に回答）

```
t=0     P1 buzz → JUDGING 開始、answerDeadline=5000ms後
t=2.5s  P1 が 1 キー押下 → judge fires → REVEAL or PLAYING
         → answerDeadline=null
```

### 時間切れフロー

```
t=0     P1 buzz → JUDGING 開始
t=5.0s  useAnswerTimer が onExpire を発火 → judge(P1, false)
         → P1: -50pt、lockedOutP1=true、phase=PLAYING
         → ズームが止まった位置から再開、P2 が早押しできる
```

### 片方が誤答＋時間切れで両者ロックアウト

```
t=0     P1 buzz → JUDGING
t=2.0s  P1 が誤答キー押下 → lockedOutP1=true、PLAYING 再開
t=3.0s  P2 buzz → JUDGING
t=8.0s  P2 時間切れ → lockedOutP2=true、PLAYING 再開
t=12s   overall timeout → revealReason='both_wrong'（v6.1 の挙動）
```

全既存ロジックと整合する。

---

## 🚦 微調整（任意）

### ① 制限時間の値
- 提案：**5 秒**
- 代替案：
  - 4 秒（テンポ重視）
  - 6 〜 7 秒（子ども配慮）
  - 難易度別: kids=7秒 / normal=5秒 / hard=4秒 / gachi=3秒

### ② 時間切れ時の扱い
- **提案：通常の誤答扱い**（-50pt + ロックアウト）
- 代替案：
  - 罰金なしでロックアウトのみ（やさしめ）
  - 両者に等しくタイムアウト扱い（今の実装と似て厳しめ）

### ③ UI 表現
- **提案：上部に「⏱ 残り X.X 秒」テキスト**、選択肢エリアの外枠に progress ring、2 秒以下で赤パルス
- 代替案：画面全体の赤フィルター、カウントダウンの効果音

### ④ 音声フィードバック（将来）
- 「ピ、ピ、ピ、ピーッ！」のカウントダウン音
- 既存 `countdown.mp3`（effects フォールバック or 合成音）を活用

---

## ✅ 完走判定（v8）

- [ ] buzz 押下後、画面に「⏱ 残り X.X 秒で 答えてね！」と表示される
- [ ] 残り 2 秒以下で赤色＋パルスになる
- [ ] 5 秒以内に 1〜6 キーを押すと通常通り judge される
- [ ] 5 秒経過しても何も押さないと自動で誤答扱い（-50pt、ロックアウト）
- [ ] その後、相手がズームの続きから早押しできる
- [ ] ホストのマウス手動判定も 5 秒以内なら通常通り動作
- [ ] Unit 62 件（61 + TC-Z-12〜14 の 3 件、差し引き 1 件減で実質 61→62）全PASS
- [ ] E2E 3 件 全PASS
- [ ] `typecheck` / `lint` エラー 0

---

## 🛠 実装順序

### ステップ 1: 型とストア（10 分）
1. `GameState.answerDeadline: number \| null` 追加
2. `ANSWER_TIME_LIMIT_MS` 定数追加
3. `buzz` で設定、`judge` / `timeout` / `loadNextQuestion` / `nextOrFinish` で null にリセット
4. TC-Z-12 / 13 / 14 を追加

### ステップ 2: UI 層（15 分）
5. `src/hooks/useAnswerTimer.ts` 新規
6. `src/app/game/page.tsx` に組込：タイムアウトハンドラ、カウントダウン表示
7. スタイル：残り 2 秒以下で赤色＋パルス

### ステップ 3: テスト & 動作確認（10 分）
8. Unit 62 件 全PASS
9. E2E 3 件 全PASS（影響なし想定）
10. 実機検証：
    - buzz してから 5 秒待つ → 自動誤答
    - buzz してから 2 秒以内に 1〜6 押す → 通常 judge
    - カウントダウン表示が正しい

---

## 🚦 最終ご確認

### 確定事項

1. **制限時間: 5 秒**
2. **時間切れ時の扱い: 通常の誤答扱い**（-50pt、ロックアウト）
3. **UI: 残り秒数表示、2 秒以下で赤色パルス**
4. **音声フィードバック: まずは無音、必要なら追加**

### 選択肢（任意、スキップ可）

- 制限時間を変えたい？（4秒・6秒・難易度別 など）
- 時間切れ時の扱いを変えたい？（罰金なし、両者タイムアウト扱い、など）

**「実装OK」** で即 Phase 9 に着手します。所要時間: **30〜40 分**
