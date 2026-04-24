# Pokemon Quiz Battle 改善提案書 v6.1（補遺）

v6 最終版からの **軽微だが重要な 1 点の変更** を記した補足仕様書。v6 最終版と併せて実装する。

> 📅 作成日: 2026-04-24
> 🎯 v6 最終版 → v6.1: 両者誤答時の REVEAL タイミングを**即時**から**ズーム完了（＝タイムアウト）時**に変更
> 🏷 実装計画: v6 最終版と同じステップに吸収、**追加工数ほぼゼロ**

---

## 🎯 変更点

### 従来（v6 最終版）

```
P1 誤答 → P2 誤答 → ❌ 即 REVEAL（両者不正解）
```

### 新仕様（v6.1）

```
P1 誤答 → P2 誤答 → ズーム継続（誰も buzz できない）
  → zoom が 1.0 に到達（= タイムアップ）→ ❌ REVEAL（両者不正解）
```

### 変更の狙い

- 両者誤答直後に即正解を見せてしまうと「**もう少し考えれば分かったのに…**」という惜しい体験を奪う
- 全身が見えるまでズームを続けることで、**「あっ、それか！」のアハ体験**を残す
- 次の問題に行く前に納得感も醸成される

---

## 🔧 実装への影響（v6 最終版からの差分）

### 差分はストアの 2 箇所のみ

#### 変更 1: `judge(slot, false)` の分岐ロジック削除

**v6 最終版（削除）**:
```ts
const bothLocked = nextLockedP1 && nextLockedP2;
set({
  ...
  phase: bothLocked ? 'REVEAL' : 'PLAYING',
  revealReason: bothLocked ? 'both_wrong' : null,
  ...
});
```

**v6.1（シンプル化）**:
```ts
set({
  ...
  phase: 'PLAYING',                 // 常に PLAYING、即 REVEAL しない
  lockedOutP1: nextLockedP1,
  lockedOutP2: nextLockedP2,
  currentBuzzer: null,
  buzzEvents: [],
  timerStartedAt: performance.now(),
  // elapsedBeforePause は保持（②の対応）
});
```

両者ロックアウトになっても PLAYING を継続。buzz 関数で両者ロック判定済みなので、誰も早押しできない状態で自然にズームが進む。

#### 変更 2: `timeout()` で REVEAL 理由を判定

```ts
timeout: () => {
  const s = get();
  if (s.phase !== 'PLAYING') return;
  if (!s.currentQuestion) return;
  // lockedOut 状態で REVEAL 理由を決定
  const reason: RevealReason =
    s.lockedOutP1 && s.lockedOutP2 ? 'both_wrong' : 'timeout';
  ...
  set({
    ...
    phase: 'REVEAL',
    revealReason: reason,
    usedPokemonIds: new Set([...s.usedPokemonIds, s.currentQuestion.pokemonId]),
  });
},
```

- **両者ロック済み** → `revealReason='both_wrong'`（両者不正解として表示）
- **P1 or P2 がまだ試していない** → `revealReason='timeout'`（時間切れとして表示）

### UI への影響

ゲーム中のロックアウト表示を**両者ロック時に専用メッセージ**にする：

```tsx
{phase === 'PLAYING' && (lockedOutP1 || lockedOutP2) && (
  <div className="text-center text-xs animate-pulse">
    {lockedOutP1 && lockedOutP2 ? (
      <span className="text-orange-300">
        🔒 両者ロックアウト中 — 時間切れまで答えは出ません
      </span>
    ) : (
      <span className="text-red-300">
        🔒 {lockedOutP1 ? 'P1' : 'P2'} はロックアウト — もう一方が早押しできます
      </span>
    )}
  </div>
)}
```

### テストへの影響

v6 最終版で予定した `TC-Z-08` の内容が変わる：

**v6 最終版の TC-Z-08**:
> 両者誤答 → `phase='REVEAL'`, `revealReason='both_wrong'`

**v6.1 の TC-Z-08**:
> 両者誤答 → `phase='PLAYING'`（継続）, `lockedOutP1=true, lockedOutP2=true`

追加で **TC-Z-10-b**:
> 両者ロック中に `timeout()` → `phase='REVEAL'`, `revealReason='both_wrong'`

合計テスト数: 55 → **57件**（v6 最終版と同じ）

---

## ✅ 更新した完走判定

- [ ] 鳴き声再生と同時にシルエット縮小が始まる
- [ ] P1 誤答後 → P2 がズームの続きから見られる
- [ ] **P1 誤答 → P2 誤答 → ズーム継続でフルボディ到達 → 「両者不正解」表示** 🆕
- [ ] 誰も buzz せずタイムアップ → 「時間切れ」表示
- [ ] 正解時：+NNN pt 大表示 + 内訳
- [ ] TTS がタイプを読まない、1 回だけ読む
- [ ] Unit 57件・E2E 3件 全PASS
- [ ] typecheck / lint クリア

---

## 🚦 結論

- **v6 最終版の方針は維持**。違いはストア内の 2 箇所の分岐条件のみ
- **追加工数はほぼゼロ**（むしろロジックがシンプルに）
- ユーザー体験としては大幅に改善（惜しさ演出・納得感）

→ v6.1 仕様で Phase 7 実装に着手します。
