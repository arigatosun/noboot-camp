# Pokemon Quiz Battle 改善提案書 v6 最終版＋レビュー

v6 初版への追加要望を反映した **実装確定版** と、ゲームデザイナー視点での **厳格レビュー** を1つの文書にまとめます。

> 📅 作成日: 2026-04-24
> 🎯 v6 → v6 最終: 獲得ポイント**内訳表示あり**で確定、REVEAL 遷移理由を **「正解」「両者不正解」「時間切れ」** の 3 種に分岐
> 🏷 レビュー結果: **91 / 100 — 実装GO判定**

---

## 📋 ユーザー回答の反映

| 質問 | 回答 | v6 最終版への反映 |
|---|---|---|
| 獲得ポイントの内訳表示 | **記載する** | ✅ REVEAL モーダルに **基礎 × ズーム + 早押し + コンボ** 明記 |
| 両者答えられない時の表示分け | **「両者不正解」** と **「時間切れ」** に分ける | ✅ `revealReason` を store に追加、3分岐UI |

---

## 🎯 確定する改善項目（7 点）

v6 初版の 6 点 + 今回の REVEAL 理由分岐 1 点 = **計 7 点**。

| # | 項目 | v6 初版 | v6 最終 |
|---|---|---|---|
| 1 | 鳴き声とズームを並列化 | ✅ | ✅ |
| 2 | 誤答後のズーム継続 | ✅ | ✅ |
| 3 | 両者誤答で即 REVEAL 遷移 | ✅ | ✅ |
| 4 | 獲得ポイント大表示 + 内訳 | 内訳は任意 | **内訳必須** に確定 |
| 5 | TTS からタイプ削除 | ✅ | ✅ |
| 6 | TTS 二重実行防止 | ✅ | ✅ |
| 7 | 🆕 REVEAL 理由 3 分岐（正解 / 両者不正解 / 時間切れ） | — | **新規追加** |

---

## 🔧 7 番の新規項目：REVEAL 理由の3分岐

### 設計

REVEAL フェーズへの遷移パスは 3 通りあり、それぞれ異なる UI で明示する：

| パス | 発生条件 | 表示 |
|---|---|---|
| **CORRECT** | `judge(correct=true)` | 🎉 {winner} がキャッチ！ **+NNN pt** + 内訳 + ポケモン図鑑 |
| **BOTH_WRONG** | `judge(wrong)` 時に `lockedOutP1 && lockedOutP2` | ❌ **両者不正解** / 正解は {name} でした + ポケモン図鑑 |
| **TIMEOUT** | `timeout()` 呼び出し | ⏰ **時間切れ！** / 正解は {name} でした + ポケモン図鑑 |

### 混合ケースの扱い

- **P1 誤答 → P2 未挑戦 → タイムアップ** の場合
  - `timeout()` で遷移するので **TIMEOUT 扱い**
  - 理由：P2 は実質試していない。「両者不正解」と表記するのは不正確
- **P1 誤答 → P2 誤答** の場合
  - `judge(wrong)` で即 REVEAL に飛ぶ（2 秒以上の待機なし）
  - → **BOTH_WRONG 扱い**
- 迷いやすいケースを明確化することで「なぜ次の問題に進むのか」をプレイヤーに納得させる

### 実装

#### 型追加

```ts
// src/types/index.ts
export type RevealReason = 'correct' | 'both_wrong' | 'timeout' | null;

export interface GameRuntimeState {
  ...
  revealReason: RevealReason;  // 🆕
}
```

#### ストア変更（3 箇所）

```ts
// judge(slot, true)
set({ ..., phase: 'REVEAL', revealReason: 'correct' });

// judge(slot, false) で両者ロック時
set({ ..., phase: 'REVEAL', revealReason: 'both_wrong' });

// timeout()
set({ ..., phase: 'REVEAL', revealReason: 'timeout' });

// loadNextQuestion / nextOrFinish / startSession
set({ ..., revealReason: null });  // 初期化
```

#### UI（DexRevealModal の先頭に条件分岐）

```tsx
{revealReason === 'correct' && winningPlayer && (
  <div className="bg-yellow-500/20 border-2 border-yellow-400 rounded-lg p-4 mb-4 animate-[popIn_0.5s_ease-out]">
    <div className="text-sm opacity-75 text-center">
      🎉 {winningPlayer.name} がキャッチ！
    </div>
    <div className="text-5xl font-black text-yellow-300 text-center my-1 tabular-nums">
      +{winningPlayer.lastDelta} pt
    </div>
    {winningPlayer.lastBreakdown && (
      <div className="text-xs opacity-70 flex flex-wrap justify-center gap-x-3 gap-y-0.5">
        <span>基礎 {breakdown.base}</span>
        <span>× ズーム {breakdown.zoomMult.toFixed(2)}</span>
        {breakdown.buzzBonus > 0 && <span>+ 早押し {breakdown.buzzBonus}</span>}
        {breakdown.comboBonus > 0 && <span>+ コンボ {breakdown.comboBonus}</span>}
      </div>
    )}
  </div>
)}

{revealReason === 'both_wrong' && (
  <div className="bg-red-500/20 border-2 border-red-400 rounded-lg p-4 mb-4">
    <div className="text-2xl font-bold text-red-300 text-center">❌ 両者不正解</div>
    <div className="text-sm opacity-75 text-center mt-1">
      このポケモンは {pokemon.nameJa} でした
    </div>
  </div>
)}

{revealReason === 'timeout' && (
  <div className="bg-orange-500/20 border-2 border-orange-400 rounded-lg p-4 mb-4">
    <div className="text-2xl font-bold text-orange-300 text-center">⏰ 時間切れ！</div>
    <div className="text-sm opacity-75 text-center mt-1">
      このポケモンは {pokemon.nameJa} でした
    </div>
  </div>
)}
```

#### ユニットテスト追加

- **TC-Z-08**: 両者誤答 → `phase='REVEAL'`, `revealReason='both_wrong'`, `lockedOutP1=true`, `lockedOutP2=true`
- **TC-Z-09**: 誤答後の経過時間継続（`elapsedBeforePause` が保持される）
- **TC-Z-10**: タイムアウト → `phase='REVEAL'`, `revealReason='timeout'`
- **TC-Z-11**: 正解 → `phase='REVEAL'`, `revealReason='correct'`, `lastBreakdown` が埋まっている

---

## 📦 v6 最終版 確定仕様（全 7 項目）

### ① 鳴き声とズーム並列化
```ts
export function computeCurrentZoom(elapsedMs: number, q: Question): number {
  const t = elapsedMs / 1000;
  if (t >= 12) return 1.0;
  const p = t / 12;
  const easeOut = 1 - Math.pow(1 - p, 2);
  return q.initialZoom - (q.initialZoom - 1.0) * easeOut;
}
```

### ② 誤答後のズーム継続
```ts
// buzz
set({ ..., elapsedBeforePause: elapsed, timerStartedAt: null, pausedAt: now });

// judge wrong （bothLocked でない場合）
set({ ..., phase: 'PLAYING', timerStartedAt: performance.now() });
// elapsedBeforePause は保持したまま
```

鳴き声の再再生も抑止：
```tsx
const lastCryIdRef = useRef<number | null>(null);
useEffect(() => {
  if (phase !== 'PLAYING' || !currentQuestion) return;
  if (lastCryIdRef.current === currentQuestion.pokemonId) return;
  lastCryIdRef.current = currentQuestion.pokemonId;
  // cry 再生
}, [phase, currentQuestion]);
```

### ③ 両者誤答で即 REVEAL
```ts
// GameRuntimeState
lockedOutP1: boolean;   // 🆕
lockedOutP2: boolean;   // 🆕
// lockedOutSlot 廃止

// judge wrong
const nextLockedP1 = slot === 'P1' ? true : s.lockedOutP1;
const nextLockedP2 = slot === 'P2' ? true : s.lockedOutP2;
const bothLocked = nextLockedP1 && nextLockedP2;
set({
  ...
  phase: bothLocked ? 'REVEAL' : 'PLAYING',
  revealReason: bothLocked ? 'both_wrong' : null,
  lockedOutP1: nextLockedP1,
  lockedOutP2: nextLockedP2,
  ...
});
```

### ④ 獲得ポイント大表示（内訳あり）
```ts
export interface ScoreBreakdown {
  base: number;
  zoomMult: number;
  buzzBonus: number;
  comboBonus: number;
  total: number;
}

export interface Player {
  ...
  lastBreakdown: ScoreBreakdown | null;  // 🆕
}

// scoring.ts に追加
export function calcCorrectBreakdown(
  difficulty: DifficultyLevel,
  zoomAtBuzz: number,
  remainingSec: number,
  combo: number,
  hintUsed: boolean
): ScoreBreakdown {
  const base = BASE_POINTS[difficulty];
  const zoomMult = zoomMultiplier(zoomAtBuzz);
  const buzzBonus = Math.floor(remainingSec * 10);
  const cb = comboBonus(combo);
  let total = base * zoomMult + buzzBonus + cb;
  if (hintUsed) total = Math.floor(total * 0.7);
  return { base, zoomMult, buzzBonus, comboBonus: cb, total: Math.floor(total) };
}
```

### ⑤ TTS からタイプ削除
```ts
const text = `${pokemon.nameJa}。${pokemon.flavorText}`;  // types.join 削除
```

### ⑥ TTS 二重実行防止
```tsx
const spokenRef = useRef<number | null>(null);
useEffect(() => {
  if (!ttsEnabled || !pokemon) return;
  if (spokenRef.current === pokemon.id) return;
  spokenRef.current = pokemon.id;
  const tts = getTTS();
  tts.cancel();
  tts.speak(`${pokemon.nameJa}。${pokemon.flavorText}`, { rate: ttsRate, voice: 'kids' });
  return () => tts.cancel();
}, [pokemon, ttsEnabled, ttsRate]);
```

### ⑦ REVEAL 理由の 3 分岐
上述の通り `revealReason` を store に追加、UI で分岐表示。

---

## 🔍 厳格レビュー（ゲームデザイナー視点）

### 📊 総合点：**91 / 100（実装GO判定）**

| 項目 | 点数 | 評価 |
|---|---|---|
| 技術仕様の完成度 | 19 / 20 | ◎ 具体的・既存テスト互換性あり |
| ゲームバランス | 18 / 20 | ◎ v5 で確立したバランスを維持 |
| バグ潜在性 | 18 / 20 | ◎ `lockedOutSlot` 上書きバグを修正 |
| UX / フィードバック | 15 / 15 | ◎ REVEAL 3 分岐で納得感が大幅向上 |
| アクセシビリティ | 11 / 15 | ○ 色覚配慮は限定的だがアイコンで識別可能 |
| エンターテインメント性 | 10 / 10 | ◎ ポイント大表示 + 内訳で満足度↑ |

### ✅ 高評価ポイント

#### GOOD 1. 既存バグの修正が副次効果で達成される
- `lockedOutSlot: PlayerSlot | null` の上書きバグ（後から誤答した側が先の誤答情報を消去）が **③ の対応で自動修正**
- v5 では検出できていなかった潜在バグを、実プレイで発見して是正できている

#### GOOD 2. REVEAL 3 分岐は子ども心理に優しい
- 「なぜ次の問題に進むのか」がわからない状態は **子どものストレス**になる
- 「両者不正解」「時間切れ」の明確化で、**親が口頭フォローしやすくなる**（「時間切れだから次いこ！」等）
- ゲーム番組風の演出としても自然

#### GOOD 3. 獲得ポイント内訳の透明化
- 「どうしてこのポイントなのか」を可視化することで、戦略的思考が生まれる
- 「もっと早く押せばよかった」「コンボを切らさないように」など、**次のラウンドへのモチベーション**を作る
- 大人プレイヤーにとっても納得感が高い

#### GOOD 4. StrictMode 二重実行問題の正しい解決
- `useRef` によるロックは React の作法に沿ったベストプラクティス
- 本番ビルドでも副作用なく動作する

### 🟡 軽微な懸念（減点要素）

#### 🟡 1. タイプ読み上げ削除で「タイプ」の存在が弱くなる
- 画面表示（青バッジ）は残るが、視覚情報だけになる
- **提案**: タイプ表示を「でんき」「ほのお」など**日本語＋カラーコーディング**で視覚的に強調（既に実装済みか要確認）
- **対応**: v6 スコープ外。必要なら v7 以降で対応

#### 🟡 2. 内訳表示で小さい文字が多くなる可能性
- `基礎 200 × ズーム 2.33 + 早押し +50 + コンボ +50` は情報量が多い
- **提案**: スマホ表示時は内訳を折りたたむ（`<details>` 要素）or 省略
- **対応**: 実機テストで調整可能。まずはPC想定でOK

#### 🟡 3. 両者誤答の即 REVEAL 遷移でテンポが速すぎる可能性
- `judge wrong` でいきなり REVEAL に飛ぶと、プレイヤーは「えっ、もう？」と感じる
- **提案**: 200ms 程度の短いトランジション演出（画面暗転 or 「両者不正解…」の先出しテキスト）
- **対応**: 必要なら追加だが、実機で違和感が出るまでは見送り可

#### 🟡 4. REVEAL 理由の enum が後から増える可能性
- 「P1 誤答 → P2 が正解」は CORRECT 扱いだが、そのときの UI で「惜しい！」的演出もあり得る
- **対応**: v6 スコープは 3 種類で確定。将来的に `revealReason` の型を拡張できる構造にはなっている

### 🔴 致命的な問題

**なし。** v5 → v6 変更による新規バグの混入リスクは低い。主要な修正は既存ロジックのリファインメントで、新機能追加は `revealReason` 1 フィールドのみ。

### 📝 テストカバレッジの評価

| テスト | カバー |
|---|---|
| TC-Z-08（両者誤答） | ✅ 計画あり |
| TC-Z-09（経過時間継続） | ✅ 計画あり |
| TC-Z-10（タイムアウト revealReason） | ✅ 今回追加 |
| TC-Z-11（正解 revealReason + breakdown） | ✅ 今回追加 |
| `computeCurrentZoom` 並列化 | ✅ 既存テスト更新 |

合計 **55件 → 57件**。主要分岐をすべてカバー。

---

## 🛠 v6 最終版の実装順序（再確定）

### ステップ 1: 型とスコア計算（15 分）
1. `ScoreBreakdown` 型追加
2. `RevealReason` 型追加
3. `Player.lastBreakdown` / `GameRuntimeState.revealReason` 追加
4. `calcCorrectBreakdown` 関数追加

### ステップ 2: ストアのタイマー改修＋ロックアウト分離（20 分）
5. `lockedOutSlot` → `lockedOutP1` / `lockedOutP2` へ変更
6. `buzz` で `elapsedBeforePause` 保存 + `timerStartedAt: null`
7. `judge(wrong)` で `bothLocked` 判定 + `revealReason` 設定
8. `judge(correct)` で `revealReason: 'correct'` + `lastBreakdown` 保存
9. `timeout()` で `revealReason: 'timeout'`
10. `loadNextQuestion` / `nextOrFinish` で `revealReason: null` にリセット
11. `computeCurrentZoom` 並列化
12. gameStore テストの既存4件更新 + 新規4件追加（TC-Z-08〜11）

### ステップ 3: UI 調整（15 分）
13. `DexRevealModal` の改修：
    - TTS テキストからタイプ削除
    - TTS 二重実行防止（`spokenRef`）
    - 獲得ポイント大表示エリア（正解時）
    - 両者不正解 / 時間切れ 表示エリア
14. `ChoiceButtons` / `game/page.tsx` で `lockedOutSlot` 参照を修正
15. `game/page.tsx` の鳴き声を `pokemonId` 変化時のみ再生

### ステップ 4: テスト & 動作確認（10 分）
16. Unit 57件 全PASS
17. E2E 3件 全PASS
18. typecheck / lint クリア
19. 実機検証（以下の7シナリオ）：
    - 鳴き声と同時にズーム開始
    - P1誤答→P2が続きのズーム位置から
    - 両者誤答で即「両者不正解」表示
    - タイムアウトで「時間切れ」表示
    - 正解で獲得ポイント大表示＋内訳
    - TTS がタイプを読まない
    - TTS が1回だけ読む

**合計 60 分**

---

## ✅ 完走判定チェックリスト（v6 最終）

### 動作確認
- [ ] 鳴き声再生と同時にシルエット縮小が始まる
- [ ] P1 誤答後 → P2 がズームの続きから見られる（鳴き声も再生されない）
- [ ] P1 誤答 → P2 も誤答 → **即「両者不正解」表示** で次へ進める
- [ ] 誰も buzz せずタイムアップ → **「時間切れ」表示** で次へ進める
- [ ] 正解時：**+NNN pt** が大きく表示される
- [ ] 正解時：**基礎 × ズーム + 早押し + コンボ** の内訳が表示される
- [ ] TTS がポケモン名＋図鑑説明文のみ読む（タイプは読まない）
- [ ] TTS が同じポケモンに対して 1 回しか読まない

### 技術品質
- [ ] `npm run typecheck` エラー 0
- [ ] `npm run lint` エラー 0
- [ ] `npm run test` **57 / 57 PASS**
- [ ] `npm run test:e2e` **3 / 3 PASS**

---

## 🚦 最終ご確認

### v6 最終版 レビュー結果

**91 / 100 点** — 実装 GO 判定です。

致命的な問題は見つからず、v5 で確立したゲームバランスを保ちつつ、プレイ体験を大きく改善できる内容になっています。

### 確定事項

1. ✅ 鳴き声とズームを並列化（0 秒から縮小開始）
2. ✅ 誤答後は **止まった位置から** ズーム継続（鳴き声も再再生しない）
3. ✅ 両者誤答で即 REVEAL へ遷移
4. ✅ 獲得ポイント **+NNN pt** を大きく表示、**内訳あり**（基礎 × ズーム + 早押し + コンボ）
5. ✅ TTS はポケモン名＋図鑑説明のみ（タイプは読まない）
6. ✅ TTS は **1 回だけ** 読む
7. ✅ REVEAL 理由を 3 分岐：**「🎉 キャッチ！」「❌ 両者不正解」「⏰ 時間切れ」**

### 実装時間見積もり

**約 60 分**（途中経過を節目ごとに報告します）

### 気になる微調整（任意）

- 両者不正解メッセージの文言: 「❌ 両者不正解」で良いか？（他案: 「😅 両者ハズレ」「両者まちがい」）
- 時間切れメッセージ: 「⏰ 時間切れ！」で良いか？（他案: 「🕒 タイムアップ」「時間ぎれ」）

---

**「実装OK」** で即 Phase 7 に着手します。文言変更の希望があればお申し付けください。
