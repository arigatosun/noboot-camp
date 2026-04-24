# Pokemon Quiz Battle 改善提案書 v6

実プレイで発見された **6つの UX 課題** を解消するための仕様書です。v5 までで実装した機能は維持し、体験品質を底上げします。

> 📅 作成日: 2026-04-24
> 🎯 v5 → v6 の変更: テンポ改善（ズーム並列化・継続）、両者誤答フロー、獲得ポイント強調、TTS 最適化
> 🏷 すべて **実装可能**。作業時間目安: **45〜70 分**

---

## 🎯 課題サマリー

| # | 課題 | 原因 | 修正可否 | 規模 |
|---|---|---|---|---|
| 1 | 鳴き声 → ズーム開始まで時間がかかる | `computeCurrentZoom` が 0〜3 秒を静止時間として設計している | ✅ 可能 | 小 |
| 2 | 誤答後、P2 移行時にズームが最初からやり直し | `judge wrong` で `timerStartedAt` をリセットし `elapsedBeforePause` を保持していない | ✅ 可能 | 小 |
| 3 | 両者誤答したあと誰も答えられずタイムアウトまで待つ | `lockedOutSlot` が単一値。後から誤答した側が上書きしてしまう | ✅ 可能 | 中 |
| 4 | 正解時の獲得ポイントがわかりにくい | `ScoreFlash` の小さなフラッシュのみ。REVEAL モーダルに表示なし | ✅ 可能 | 小 |
| 5 | TTS がポケモンのタイプを読み上げるのが不要 | `DexRevealModal` で `types.join('・')` を読み上げ文に含めている | ✅ 可能 | 極小 |
| 6 | TTS が説明文を 2 回読む | React StrictMode による useEffect 二重実行 + `tts.cancel()` のタイミング | ✅ 可能 | 小 |

---

## 🔧 修正方針（詳細）

### ① 鳴き声とズームを並列化（テンポ改善）

**現状**:
```ts
// src/stores/gameStore.ts / computeCurrentZoom
if (t < 3) return q.initialZoom;   // 最初 3 秒は静止
if (t >= 12) return 1.0;
const p = (t - 3) / 9;
```

- 0〜3秒は「鳴き声フェーズ」として敢えてズームを止めていた（設計書 §4.1 に準拠）
- しかしプレイすると「鳴き声が終わってからしばらく待たされる」感覚

**修正**: 鳴き声と同時にズームアウト開始。全体 12 秒をかけて 1.0 に到達。

```ts
export function computeCurrentZoom(elapsedMs: number, q: Question): number {
  const t = elapsedMs / 1000;
  if (t >= 12) return 1.0;
  const p = t / 12;                // 0〜12 秒を 0〜1 に正規化
  const easeOut = 1 - Math.pow(1 - p, 2);
  return q.initialZoom - (q.initialZoom - 1.0) * easeOut;
}
```

- 鳴き声は `new Audio().play()` で非同期に再生 → ズームと独立に進行
- 画面切替感が滑らかになり、「待たされる」体感を削減

**テストへの影響**: `gameStore.test.ts` の `computeCurrentZoom: 初期3秒は initialZoom 維持` 部分を「t=0 → initialZoom、t=12 → 1.0」に更新。

### ② 誤答後のズーム継続（タイマー保持）

**現状の不具合 2 箇所**:

**A. `buzz` が経過時間を保存していない**

```ts
// src/stores/gameStore.ts / buzz
set({
  buzzEvents: events,
  currentBuzzer: winner,
  phase: 'JUDGING',
  pausedAt: now,
  // ❌ elapsedBeforePause を保持していない
  // ❌ timerStartedAt を null にしていない
});
```

これが原因で JUDGING 中も `timerStartedAt` が進み続ける → `useZoomAnimation` で計算される `elapsedMs` は「phase !== PLAYING」なので `elapsedBeforePause`（=0）を使う → **ズームが initialZoom に戻る**。

**B. `judge wrong` で `timerStartedAt` をリセットしている**

```ts
set({
  ...
  phase: 'PLAYING',
  lockedOutSlot: slot,
  timerStartedAt: performance.now(),  // ❌ 0からやり直しになる
  // elapsedBeforePause も 0 のまま
});
```

**修正**: `hostPause` と同じパターンで経過時間を保存し、`judge wrong` 時は `elapsedBeforePause` を保持したまま `timerStartedAt` を再起動。

```ts
// buzz 修正案
buzz: (slot) => {
  ...
  const now = performance.now();
  const elapsed = s.elapsedBeforePause + (now - (s.timerStartedAt ?? now));
  ...
  set({
    buzzEvents: events,
    currentBuzzer: winner,
    phase: 'JUDGING',
    pausedAt: now,
    elapsedBeforePause: elapsed,   // 🆕 buzz 時点の経過を保存
    timerStartedAt: null,          // 🆕 タイマー停止
  });
},
```

```ts
// judge wrong 修正案
set({
  ...
  phase: 'PLAYING',
  lockedOutP1: newLockedP1,        // （③で仕様変更）
  lockedOutP2: newLockedP2,
  currentBuzzer: null,
  buzzEvents: [],
  timerStartedAt: performance.now(),  // 🆕 再開、elapsedBeforePause は保持したまま
});
```

これで **誤答 → PLAYING 復帰時、ズームは止まった位置から滑らかに続行** する。

**副次効果**: 鳴き声を再再生しないため、`src/app/game/page.tsx` の cry再生ロジックも修正：

```tsx
const lastCryIdRef = useRef<number | null>(null);
useEffect(() => {
  if (phase !== 'PLAYING' || !currentQuestion) return;
  // 同じ問題の再突入なら鳴き声は再生しない
  if (lastCryIdRef.current === currentQuestion.pokemonId) return;
  lastCryIdRef.current = currentQuestion.pokemonId;
  const a = new Audio(`/sounds/cries/${currentQuestion.pokemonId}.ogg`);
  a.volume = 0.707;
  cryAudioRef.current = a;
  a.play().catch(() => {});
}, [phase, currentQuestion]);
```

---

### ③ 両者誤答で即 REVEAL へ移行

**現状の設計**:
- `lockedOutSlot: PlayerSlot | null`（単一値）
- P1 誤答 → `lockedOutSlot='P1'`
- P2 誤答 → `lockedOutSlot='P2'`（P1 の情報が**上書き**されてしまう）
- 結果、両者誤答なのに P1 が再度 buzz できる（= バグ）
- さらに、両者 lockedOut 状態を検出できないのでタイムアウトまで放置

**修正**: スロット別の独立フラグに変更。

#### 型定義の変更

```ts
// src/types/index.ts
export interface GameRuntimeState {
  ...
  lockedOutP1: boolean;    // 🆕
  lockedOutP2: boolean;    // 🆕
  // lockedOutSlot: 削除
}
```

#### ストアの変更

```ts
// src/stores/gameStore.ts / judge wrong
const nextLockedP1 = slot === 'P1' ? true : s.lockedOutP1;
const nextLockedP2 = slot === 'P2' ? true : s.lockedOutP2;
const bothLocked = nextLockedP1 && nextLockedP2;

set({
  config: updatedConfig,
  phase: bothLocked ? 'REVEAL' : 'PLAYING',
  lockedOutP1: nextLockedP1,
  lockedOutP2: nextLockedP2,
  currentBuzzer: null,
  buzzEvents: [],
  timerStartedAt: bothLocked ? null : performance.now(),
  usedPokemonIds: bothLocked
    ? new Set([...s.usedPokemonIds, q.pokemonId])
    : s.usedPokemonIds,
});
```

- 両者ロックアウト → `phase: 'REVEAL'` でポケモン公開、タイマー停止
- どちらか一方がまだならば通常通り PLAYING 継続

```ts
// buzz 判定も変更
if (slot === 'P1' && s.lockedOutP1) return;
if (slot === 'P2' && s.lockedOutP2) return;
```

```ts
// loadNextQuestion / 初期状態もリセット
set({
  ...
  lockedOutP1: false,
  lockedOutP2: false,
});
```

#### UI への影響

- `ChoiceButtons` / `HostControlPanel` / `game/page.tsx` で `lockedOutSlot` を参照している箇所を `lockedOutP1`/`lockedOutP2` に置き換え
- 「🔒 P1 はロックアウト中」の表示も両者個別に

#### テストへの影響

- `TC-Z-02`〜`TC-Z-03`：`lockedOutSlot` → `lockedOutP1`/`lockedOutP2`
- 新規テスト **TC-Z-08**：両者誤答で `phase === 'REVEAL'` に遷移することを検証

---

### ④ 獲得ポイントをもっと目立たせる

**現状**:
- `ScoreBoard` 内で `ScoreFlash` が `+NNN` を 1.2 秒フラッシュ（小さい）
- `DexRevealModal` には獲得ポイントが表示されていない

**修正**: REVEAL モーダル内に **大きく獲得ポイントを表示** し、計算内訳も見せる。

```tsx
// DexRevealModal に追加
{gotPoints !== undefined && gotPoints > 0 && (
  <div className="text-center bg-yellow-500/20 rounded-lg p-4 mb-4 border-2 border-yellow-400 animate-[popIn_0.5s_ease-out]">
    <div className="text-sm opacity-75">
      🎉 {winnerName} がキャッチ！
    </div>
    <div className="text-5xl font-black text-yellow-300 my-1 tabular-nums">
      +{gotPoints} pt
    </div>
    {breakdown && (
      <div className="text-xs opacity-70 flex flex-wrap justify-center gap-x-3 gap-y-0.5">
        <span>基礎 {breakdown.base}</span>
        <span>× ズーム {breakdown.zoomMult.toFixed(2)}</span>
        {breakdown.buzzBonus > 0 && <span>+ 早押し {breakdown.buzzBonus}</span>}
        {breakdown.comboBonus > 0 && <span>+ コンボ {breakdown.comboBonus}</span>}
      </div>
    )}
  </div>
)}

{/* タイムアウト or 両者誤答の場合 */}
{!gotPoints && (
  <div className="text-center bg-red-500/20 rounded-lg p-3 mb-4 border border-red-400">
    <div className="text-2xl font-bold text-red-300">⏰ 誰も答えられず…</div>
    <div className="text-sm opacity-75 mt-1">正解は {pokemon.nameJa} でした</div>
  </div>
)}
```

**データの取り回し**:
- 現在 `Player.lastDelta` に獲得差分が入っている
- 加えて `breakdown`（基礎・ズーム倍率・早押し・コンボ）を store に保存
- 新しい型 `ScoreBreakdown` を追加：

```ts
// src/types/index.ts
export interface ScoreBreakdown {
  base: number;
  zoomMult: number;
  buzzBonus: number;
  comboBonus: number;
  total: number;
}

export interface Player {
  ...
  lastDelta: number;
  lastBreakdown: ScoreBreakdown | null;  // 🆕
}
```

- `judge(correct)` で計算後、`lastBreakdown` に保存
- `DexRevealModal` で `winnerPlayer.lastBreakdown` を参照して内訳表示

---

### ⑤ TTS でタイプを読まない

**現状**:
```ts
// src/components/DexRevealModal.tsx
const text = `${pokemon.nameJa}。${pokemon.types.join('・')}タイプ。${pokemon.flavorText}`;
```

- 「ピカチュウ。でんき・フェアリータイプ。ほっぺたの…」と読む
- タイプ名の「でんき」は画面に表示されているので耳で聞く必要なし
- 「フェアリー」「はがね」「スチール」など英語語彙が混じると読み上げが崩れる

**修正**: タイプ部分を読み上げ対象から削除（画面表示は維持）。

```ts
// 修正後
const text = `${pokemon.nameJa}。${pokemon.flavorText}`;
```

- 画面の `<span className="...">{t}</span>` によるタイプ表示は残す
- ふりがな付き（v7 以降の拡張ポイント）もこの機会に検討候補

---

### ⑥ TTS が 2 回読み上げる問題の解消

**原因の特定**:

```tsx
// src/components/DexRevealModal.tsx
useEffect(() => {
  if (!ttsEnabled) return;
  const tts = getTTS();
  tts.speak(text, ...);
  return () => tts.cancel();
}, [pokemon, ttsEnabled, ttsRate]);
```

- Next.js の `reactStrictMode: true` により、**開発環境で useEffect が 2 回呼ばれる**
- 初回 effect: `speak()` を呼ぶ（Web Speech API のキューに追加）
- cleanup: `cancel()` で消す（タイミングによっては既に発話開始済み）
- 2 回目 effect: 再度 `speak()` → 場合によっては 2 回読まれる

**修正**: `useRef` で「このポケモンにつき1回しか speak しない」ようロック。

```tsx
// DexRevealModal.tsx 修正案
const spokenRef = useRef<number | null>(null);

useEffect(() => {
  if (!ttsEnabled || !pokemon) return;
  // 同じポケモンに対する2回目以降の呼び出しは無視（StrictMode 対策）
  if (spokenRef.current === pokemon.id) return;
  spokenRef.current = pokemon.id;

  const tts = getTTS();
  tts.cancel();                                          // 念のため先にキューをクリア
  const text = `${pokemon.nameJa}。${pokemon.flavorText}`;  // ⑤の修正も同時適用
  tts.speak(text, { rate: ttsRate, voice: 'kids' });

  return () => {
    tts.cancel();
  };
}, [pokemon, ttsEnabled, ttsRate]);
```

- 初回 effect: `spokenRef.current = pokemon.id` にして speak
- cleanup が走っても `spokenRef.current` はそのまま
- 2 回目 effect: 同じ pokemon.id なので早期 return → 2 回読まれない
- 次の問題（pokemon.id 変化）: ref の値が違うので speak が新たに実行される

**本番ビルドでも効く**: 本番では StrictMode 二重実行はないので元々1回。ref のロックは不要だが副作用もないので安全に残す。

---

## 🗂 影響ファイル一覧

### 修正
| ファイル | 内容 | 規模 |
|---|---|---|
| `src/types/index.ts` | `ScoreBreakdown` 追加、`Player.lastBreakdown` 追加、`GameRuntimeState` の `lockedOutSlot` を `lockedOutP1`/`lockedOutP2` に | 中 |
| `src/stores/gameStore.ts` | `computeCurrentZoom` 並列化、`buzz` に elapsedBeforePause 保存、`judge(wrong)` で両者ロック判定＋ `bothLocked` で REVEAL 遷移、`lastBreakdown` 保存 | 大 |
| `src/stores/__tests__/gameStore.test.ts` | `lockedOutSlot` → `lockedOutP1/P2`、TC-Z-08 新規、`computeCurrentZoom` テスト更新 | 中 |
| `src/app/game/page.tsx` | 鳴き声再生を `pokemonId` 変化時のみに、`lockedOutSlot` 参照を修正 | 中 |
| `src/components/DexRevealModal.tsx` | TTS 二重実行防止、タイプ削除、獲得ポイント大表示エリア追加 | 中 |
| `src/components/ChoiceButtons.tsx` | `lockedOutSlot` 依存の修正 | 小 |
| `src/components/SilhouetteCanvas.tsx` | `isPaused`（JUDGING）判定の表記調整（任意） | 極小 |

### 新規
なし（既存ファイルの修正のみ）

---

## 📋 テストへの影響

### 既存テストの更新

| テスト | 変更理由 |
|---|---|
| TC-Z-02（誤答フロー） | `lockedOutSlot='P1'` → `lockedOutP1=true, lockedOutP2=false` |
| TC-Z-03（ロックアウト中の buzz 無視） | 同上 |
| computeCurrentZoom テスト | `t=2000 → 3.0` ではなく `t=2000 → easeOut 値`、`t=12000 → 1.0` は継続 |

### 新規テスト

| ID | 内容 |
|---|---|
| TC-Z-08 | 両者誤答 → `phase === 'REVEAL'`、`lockedOutP1 && lockedOutP2`、`usedPokemonIds` に追加 |
| TC-Z-09 | 誤答後の経過時間継続（`elapsedBeforePause` が正しく保持される） |

---

## 🛠 実装順序

### ステップ1: スコア計算の情報充実（15 分）
1. `ScoreBreakdown` 型追加
2. `calcCorrectDelta` が内訳も返すよう拡張（または並列関数追加）
3. `Player.lastBreakdown` フィールド追加

### ステップ2: ストアのタイマー制御改修（15 分）
4. `buzz` で elapsedBeforePause 保存
5. `judge wrong` で timerStartedAt 再起動、elapsedBeforePause 保持
6. `computeCurrentZoom` を並列版に修正
7. gameStore テストの該当箇所更新

### ステップ3: 両者誤答フロー（15 分）
8. `lockedOutSlot` → `lockedOutP1` / `lockedOutP2` への変更
9. `judge wrong` で `bothLocked` 判定と REVEAL 遷移
10. UI 側（ChoiceButtons / game/page.tsx）の参照書き換え
11. TC-Z-08 / TC-Z-09 追加

### ステップ4: UI 調整（15 分）
12. `DexRevealModal` に獲得ポイント大表示エリア
13. `DexRevealModal` の TTS テキストからタイプ削除
14. `DexRevealModal` の TTS 二重実行防止（`useRef`）
15. `game/page.tsx` の鳴き声再生を pokemonId 変化時のみに

### ステップ5: テスト & 動作確認（10 分）
16. Unit テスト全PASS確認
17. E2E テスト全PASS確認
18. typecheck / lint 全クリア
19. 実機で：①ズームが最初から動く ②誤答後の継続 ③両者誤答で次の問題に進める ④獲得ポイント大表示 ⑤⑥TTS 確認

**合計 70 分程度**

---

## ✅ 完走判定（v6）

- [ ] 鳴き声の再生と同時にシルエットの縮小が始まる
- [ ] 鳴き声再生中にも最終的に全身見えるところまでズームアウトする（12 秒の間）
- [ ] P1 誤答後、P2 の解答権に移るとき鳴き声が再生され直さない
- [ ] P1 誤答後、P2 はズームが止まった位置から続きで見られる（最初に戻らない）
- [ ] 両プレイヤーが誤答した場合、即 REVEAL フェーズに遷移して答えが表示される
- [ ] 正解時、獲得ポイント `+NNN pt` が **REVEAL モーダル内で大きく表示**される
- [ ] 獲得ポイントの内訳（基礎・ズーム倍率・早押し・コンボ）が表示される
- [ ] タイムアウト/両者誤答時は「誰も答えられず…」と表示されポイント表示は出ない
- [ ] TTS が **ポケモン名 → 図鑑説明文** の順で読む（**タイプは読まない**）
- [ ] TTS が同じポケモンに対して **1 回しか読み上げない**
- [ ] Unit テスト 55件（53→+2）全PASS
- [ ] E2E テスト 3件 全PASS
- [ ] `typecheck` / `lint` エラー 0

---

## 🚦 最終ご確認

以下の内容で **Phase 7 実装** に着手します。

### 確定事項

1. ✅ ズーム開始を 0 秒時点からに（鳴き声と並列）
2. ✅ 誤答後のズームは止まった位置から継続
3. ✅ 両者誤答で即 REVEAL へ遷移
4. ✅ REVEAL モーダルに獲得ポイント大表示＋内訳
5. ✅ TTS からタイプ読み上げ削除
6. ✅ TTS 二重実行防止

### 軽微な選択（任意、スキップ可）

- 獲得ポイントの **内訳表示**（基礎 × ズーム × 早押し × コンボ）は必要 / 不要？
  - 推奨：**表示ありで実装**。大人が見たときの納得感が高い。子どもはスコア大数字だけ見ればよい
- 両者誤答時のメッセージ文言: 「誰も答えられず…」で良い？それとも「両者不正解」「時間切れ」など？

---

**「実装OK」** でそのまま Phase 7 に着手します。調整点があればお申し付けください。
