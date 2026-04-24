# Pokemon Quiz Battle 改善提案書 v7

v6.1 実装後のテストプレイで見つかった **4 点の UX 課題** を解消する仕様書。

> 📅 作成日: 2026-04-24
> 🎯 v6.1 → v7: 空説明文フォールバック・REVEALモーダル全身画像・TTS中断・結果画面スリム化
> 🏷 実装規模: **45 〜 60 分**

---

## 📋 課題サマリー

| # | 課題 | 原因 | 修正可否 | 規模 |
|---|---|---|---|---|
| 1 | ポケモンによって説明文が表示 / 読み上げされない | **PokeAPI 自体に日本語説明文が未登録**（127体＝全1025体の12.4%） | ✅ 可能 | 小〜中 |
| 2 | REVEAL モーダルでポケモンの全身シルエットが見えない | モーダルが背景を隠しているのに、モーダル内に全身画像がない | ✅ 可能 | 小 |
| 3 | 次の問題に進むときに前問の読み上げが続いて、鳴き声と被る | `onNext` / 鳴き声再生時に TTS の `cancel()` を呼んでいない | ✅ 可能 | 小 |
| 4 | 結果画面の「今日のコレクション」が重複情報で意味をなさない | 個別プレイヤーの GET 行と下部コレクションが両方ある | ✅ 可能 | 極小 |

---

## 🔍 課題 1 の根本原因調査結果

```
Total: 1025
空 flavorText: 127 体 （12.4%）
空 genus:       112 体 （10.9%）

内訳:
  第 8 世代: 7 体（ヒスイフォームなど『Legends: Arceus』由来）
  第 9 世代: 120 体（『SV』本編＋藍の円盤 DLC 全般）
```

**発見事実**: PokeAPI 自体が、第 8 世代の一部と第 9 世代のほぼ全てについて
`flavor_text_entries` の `ja-Hrkt` と `ja` の両方を持っていません。
英語 (`en`) のテキストはほぼ全種にあるため、次のいずれかの方法で対応可能。

---

## 🔧 修正方針（詳細）

### ① 空説明文のフォールバック（2 段構え）

**レベル A（必須・即時実装）: 実行時テンプレート**

`DexRevealModal` と TTS で、`flavorText` が空の場合に動的生成：

```ts
function resolveFlavor(pokemon: PokemonMaster): string {
  if (pokemon.flavorText && pokemon.flavorText.trim()) return pokemon.flavorText;
  const typeJa = pokemon.types.map(typeToJa).join('・');
  const genusPart = pokemon.genus ? `${pokemon.genus}です。` : '';
  return `${pokemon.nameJa}は、${typeJa}タイプの ポケモンです。${genusPart}`;
}

function typeToJa(t: PokemonType): string {
  const MAP: Record<PokemonType, string> = {
    normal: 'ノーマル', fire: 'ほのお', water: 'みず', electric: 'でんき',
    grass: 'くさ', ice: 'こおり', fighting: 'かくとう', poison: 'どく',
    ground: 'じめん', flying: 'ひこう', psychic: 'エスパー', bug: 'むし',
    rock: 'いわ', ghost: 'ゴースト', dragon: 'ドラゴン', dark: 'あく',
    steel: 'はがね', fairy: 'フェアリー',
  };
  return MAP[t];
}
```

- 画面表示にも TTS にも同じテンプレートを使用
- 既存データのある 898 体には影響なし
- 残り 127 体も **「〇〇タイプの ポケモンです」** と最低限の情報が表示・読み上げされる

**レベル B（任意・将来対応）: パッチスクリプトで英語版取得 + Claude 翻訳**

```js
// scripts/patch-missing-flavor.mjs（将来追加の提案）
// 1. master.json を読む
// 2. flavorText が空のものについて、PokeAPI から en の flavor_text_entries を取得
// 3. ANTHROPIC_API_KEY があれば Claude で日本語（やさしい言葉）に翻訳
// 4. キーがなければそのまま en を保存（TTSは日本語テンプレートを優先）
// 5. master.json を上書き保存
```

**v7 ではレベル A のみ実装**。レベル B はユーザー判断で後日実施可。

### ② REVEAL モーダルに全身画像を表示

**現状**:
```
┌────────────────────────────────┐
│ 🎉 P1 がキャッチ！              │
│ +250 pt                        │
├────────────────────────────────┤
│ No.025  ピカチュウ  でんき      │
│ ねずみポケモン                  │
│ 〔説明文〕                      │
└────────────────────────────────┘
```

**新仕様**:
```
┌────────────────────────────────┐
│ 🎉 P1 がキャッチ！              │
│ +250 pt                        │
├────────┬───────────────────────┤
│  🐭   │ No.025 ピカチュウ       │
│ (全身) │ でんき / ねずみポケモン │
│  ⚡   │ 〔説明文〕              │
└────────┴───────────────────────┘
```

- モーダル左側に **`160×160px` のポケモン全身画像** を配置
- `<img src={pokemon.spriteUrl} />` で PokeAPI 取得画像を直接表示
- シルエットではなく **カラー** で表示（ポケモン図鑑っぽさ）
- 画像が読み込めない場合は `onError` で非表示 or 絵文字に fallback

### ③ 次の問題遷移時に TTS を中断

**現状の問題フロー**:
```
1. REVEAL で TTS 発話開始（3〜5秒かかる）
2. ユーザーが Enter 押下 → nextOrFinish()
3. phase = IDLE → DexRevealModal unmount → cleanup で tts.cancel()
4. phase = PLAYING → 鳴き声再生
5. だが Web Speech API の cancel() が遅延し、前問 TTS が継続
6. 鳴き声と前問 TTS が重なる ❌
```

**修正策（3 箇所で多重に cancel を保証）**:

**修正 1: `onNext` ハンドラで明示的にキャンセル**
```tsx
// src/app/game/page.tsx
onNext: useCallback(() => {
  const s = useGameStore.getState();
  if (s.phase === 'REVEAL' || s.phase === 'NEXT_PROMPT') {
    getTTS().cancel();  // 🆕 前問の読み上げを即停止
    nextOrFinish();
  }
}, [nextOrFinish]),
```

**修正 2: 新しい鳴き声を再生する前にもキャンセル**
```tsx
useEffect(() => {
  if (phase !== 'PLAYING' || !currentQuestion) return;
  if (lastCryIdRef.current === currentQuestion.pokemonId) return;
  lastCryIdRef.current = currentQuestion.pokemonId;
  getTTS().cancel();  // 🆕 前問 TTS が残っていたら強制停止
  // ... cry play
}, [phase, currentQuestion]);
```

**修正 3: DexRevealModal unmount cleanup も継続**（既存）

この 3 重防御で、前問 TTS が次の問題の鳴き声に被るケースを排除。

### ④ 結果画面から「今日のコレクション」削除

**現状**: `/result` ページには以下 2 つのコレクション表示がある：
1. 勝者プレイヤー内に「🎒 GET したポケモン」（コンパクト表示）
2. 画面下部に「🎒 今日のコレクション」として両プレイヤーを再掲（large 表示）

2 は 1 と重複しているため、2 を削除。

**変更箇所**: `src/app/result/page.tsx` の該当セクション削除

```tsx
// 削除対象
<h2 className="text-xl font-bold mb-3">🎒 今日のコレクション</h2>
<div className="grid md:grid-cols-2 gap-3 mb-8">
  <GetCollectionRow player={p1} totalQuestions={total} masterById={masterById} large />
  <GetCollectionRow player={p2} totalQuestions={total} masterById={masterById} large />
</div>
```

**代替提案（任意）**: 勝者カード内の「GET したポケモン」も勝者だけでなく **両プレイヤーのカード内にそれぞれ表示**する方が均等で見やすい。こちらの方がデフォルトとして採用する（↓の仕様変更）。

```tsx
// 両プレイヤーのカード内に表示
{[p1, p2].map(({ player, ... }) => (
  <div className="...">
    {/* スコア・統計 */}
    {player.caughtIds.length > 0 && (
      <div className="mt-3">
        <div className="text-xs opacity-75 mb-1">🎒 GET したポケモン</div>
        <GetCollectionRow player={player} totalQuestions={total} masterById={masterById} />
      </div>
    )}
  </div>
))}
```

---

## 📂 影響ファイル一覧

| ファイル | 変更内容 | 規模 |
|---|---|---|
| `src/lib/flavor.ts` | **新規**：`resolveFlavor()` と `typeToJa()` ヘルパー | 小 |
| `src/components/DexRevealModal.tsx` | `resolveFlavor` を使って表示 / TTS テキスト生成、全身画像追加 | 中 |
| `src/app/game/page.tsx` | `onNext` と鳴き声再生前に `getTTS().cancel()` を呼ぶ | 小 |
| `src/app/result/page.tsx` | 下部「今日のコレクション」削除、両プレイヤーのカード内に配置 | 小 |

### テストへの影響
- 既存テスト: 変更なし（UIの振る舞い調整のみ）
- 新規テスト: `resolveFlavor` の単体テストを追加推奨（3件）
  - 空文字 → テンプレート生成される
  - テキストあり → そのまま返される
  - types が複数のときに「でんき・ひこう」と連結される

---

## 🛠 実装順序

### ステップ 1: flavor フォールバック（15 分）
1. `src/lib/flavor.ts` に `resolveFlavor` / `typeToJa` を実装
2. `src/lib/__tests__/flavor.test.ts` で単体テスト 3 件
3. `DexRevealModal` の `flavorText` 直参照を `resolveFlavor(pokemon)` に置換（表示・TTS 両方）

### ステップ 2: REVEAL モーダル全身画像（10 分）
4. `DexRevealModal` のヘッダーを 2 カラムレイアウトに（画像 + メタ情報）
5. `<img onError>` でロード失敗時は非表示にして画像枠を消す

### ステップ 3: TTS 中断の 3 重防御（10 分）
6. `game/page.tsx` の `onNext` ハンドラに `getTTS().cancel()` 追加
7. 鳴き声再生 useEffect の先頭に `getTTS().cancel()` 追加
8. DexRevealModal の useEffect cleanup は既存維持

### ステップ 4: 結果画面スリム化（5 分）
9. `result/page.tsx` の下部「今日のコレクション」セクション削除
10. 両プレイヤーカード内に `GetCollectionRow` を配置（勝者限定ロジックを削除）

### ステップ 5: テスト & 動作確認（15 分）
11. Unit 60件（57 + flavor 3件）全PASS
12. E2E 3件 全PASS
13. `typecheck` / `lint` エラー 0
14. 実機検証（5 シナリオ）：
    - 第9世代ポケモン（ニャオハなど）で「くさタイプのポケモンです」と表示・読み上げ
    - REVEAL モーダルに全身のカラー画像が出る
    - TTS 途中で Enter → 即座に止まって次の鳴き声に被らない
    - 結果画面で「今日のコレクション」がない
    - 両プレイヤーカード内にそれぞれ GET 表示

---

## ✅ 完走判定チェックリスト（v7）

- [ ] 第 9 世代のポケモン（ニャオハ・マスカーニャ等）で説明文が表示される
- [ ] 同じく TTS で読み上げられる
- [ ] 既存ポケモン（ピカチュウ等）の表示・読み上げは従来通り
- [ ] REVEAL モーダルに全身カラー画像が表示される
- [ ] Enter で次の問題に進むと、前問 TTS が即座に停止する
- [ ] 鳴き声と前問 TTS が重なって再生されない
- [ ] 結果画面下部の「今日のコレクション」が消えている
- [ ] 結果画面の両プレイヤーカード内に GET 表示がある
- [ ] Unit 60件 / E2E 3件 全PASS
- [ ] `typecheck` / `lint` エラー 0

---

## 🚦 最終ご確認

### 確定事項

1. **空説明文のフォールバック**: 実行時テンプレート `「{nameJa}は、{type}タイプのポケモンです。」` で対応（パッチスクリプトは見送り）
2. **REVEAL 全身画像**: モーダル左上に 160×160 px のカラー画像
3. **TTS 中断**: `onNext` + 鳴き声再生前 の 2 箇所で cancel 呼び出し（3重防御）
4. **結果画面スリム化**: 下部コレクション削除、両プレイヤーカード内に配置

### 軽微な微調整（任意）

- 空説明文フォールバックの文言: 「{name}は、{type}タイプのポケモンです」で良い？（他案: 「{genus}の{name}。{type}タイプ。」）
- REVEAL 全身画像のサイズ: 160×160 で良い？（もっと大きく 240×240 にも可）
- 結果画面のカード内 GET 表示: 全員必ず出す？ それとも GET 数が 0 なら隠す？

**「実装OK」** あるいは調整点があれば教えてください。即 Phase 8 に着手します。

所要時間目安: **45 〜 60 分**
