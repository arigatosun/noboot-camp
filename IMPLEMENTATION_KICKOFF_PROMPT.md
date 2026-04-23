# 🚀 Pokemon Quiz Battle 実装開始プロンプト

以下を新しいClaude Codeセッションの **最初のメッセージ** として丸ごとコピー＆ペーストしてください。

---

## 📋 コピー用プロンプト（ここから下を丸ごとコピー）

```
Pokemon Quiz Battle プロジェクトの完全自律実装をお願いします。ユーザーである私は一切実装に関与しません。質問なしで最後まで完走してください。

【プロジェクト概要】
ポケモンを題材にした、出題者1人＋回答者2人の3人制AIクイズゲーム。部分拡大シルエット×鳴き声をメイン出題形式とし、正解時はポケモン図鑑が点灯＆説明文を音声読み上げする。ブートキャンプの学習用プロジェクトで、身内利用のみ（非公開）。

【作業ディレクトリ】
C:\Users\nesta\OneDrive\Desktop\nobootcamp\noboot-camp

【唯一の真実源（設計書 + テスト設計書）】
同ディレクトリの `pokemon_quiz_design.md` と `test_design.md` を参照してください。
- `pokemon_quiz_design.md`：特に付録A〜L（技術仕様付録）が実装指示書です。複数回のレビューを経て91/100点で「自律実装GO」判定済み。
- `test_design.md`：テスト設計書。Part 3〜5 のテストケース一覧を実装します。
両者は整合が取れており、両方に従ってください。

【既存ファイルの扱い】
同ディレクトリには既に以下が存在しますが、これらは設計書のPDFを生成するためのドキュメント用ファイルです。実装とは分離してください：
- pokemon_quiz_design.md / .html / .pdf（設計書と派生物）
- build_pdf.js（PDF生成スクリプト）
- package.json / package-lock.json / node_modules/（markedのみ依存）
- .git/（gitリポジトリ）

これらを維持しつつプロジェクトを構築するため、実装時は以下のいずれかの方針を取ってください：
(A) ドキュメント関連ファイル群を `_docs/` サブディレクトリに移動してから、トップ直下にNext.jsプロジェクトを作る
(B) package.json は付録A.3の内容にマージ（既存のmarked依存を保持しつつnext/react/zustand等を追加）して進める

方針Aを推奨します。判断はClaude側で行い、実行前に簡潔な一文だけで理由を説明してください（確認は不要）。

【実装順序（設計書 §12・付録Jに準拠）】
1. 既存ドキュメント類を `_docs/` に退避
2. 付録A.2 ディレクトリ構造の通りに空ディレクトリとスケルトンを作成
3. 付録A.3〜A.5 の各設定ファイル（package.json / tsconfig.json / next.config.mjs / tailwind.config.ts / postcss.config.mjs / .nvmrc / .gitignore / .env.example）を全文そのまま作成。加えて package.json の devDependencies に test_design.md Part 2.3 のテスト関連パッケージ（vitest / @testing-library/react / @testing-library/jest-dom / @testing-library/user-event / jsdom / @playwright/test）を追加。scripts にも test / test:watch / test:ui / test:e2e を追加。`vitest.config.ts` および `vitest.setup.ts` を test_design.md Part 6.2〜6.3 の通りに作成
4. 付録B の型定義を `src/types/index.ts` に配置
5. `scripts/` 配下に fetch-pokemon-master.mjs（付録F）、generate-pools.mjs（付録H）、convert-cries.sh（付録F.2）、generate-placeholder-sounds.sh（付録E.3）を作成（スクリプト本体だけ先に配置、実行は後で）
6. `src/lib/` 配下に以下を実装：
   - silhouette.ts（付録A.6）
   - scoring.ts（付録I）
   - state-machine.ts（付録C）
   - tts.ts（付録G）
   - claude.ts（付録D）
   - random-pool.ts（付録H）
   - sfx.ts（付録E）
   - pokeapi-cache.ts（付録F.3の読込側）
   **同時に** `src/lib/__tests__/` 配下にテストを作成：
   - scoring.test.ts（test_design.md Part 3.1 の TC-I-01〜TC-I-05 全て）
   - state-machine.test.ts（Part 3.2 の TC-C-01〜TC-C-03）
   - random-pool.test.ts（Part 3.3 の TC-H-01〜TC-H-03）
   - silhouette.test.ts（Part 3.4 の TC-S-01〜TC-S-02）
7. `src/stores/` 配下に gameStore.ts と collectionStore.ts を付録K通りに実装
   **同時に** `src/stores/__tests__/` 配下にテストを作成：
   - gameStore.test.ts（test_design.md Part 4.2 の TC-Z-01〜TC-Z-07）
   - collectionStore.test.ts（Part 4.3 の TC-CS-01〜TC-CS-03）
8. `src/app/api/` 配下のRouteHandlers（generate-distractors / generate-explanation / soften-description）を付録D.1のClaudeクライアントで実装
9. `src/components/` 配下に §9.1 レイアウトに従って ScoreBoard / SilhouetteCanvas / PokedexPanel / HostControlPanel / ChoiceButtons / DexRevealModal / Timer を実装
10. `src/hooks/` 配下に useKeyBindings（付録C.4・§4.3のショートカット）と useZoomAnimation（付録A.6 + §4.2）を実装
11. `src/app/` 配下に (/, /setup, /game, /result) の4ページを実装
12. `npm install` → `npm run typecheck` → `npm run lint` → **`npm run test`** が通る状態にする（テストは全PASS必須）
13. `e2e/` 配下に Playwright のE2Eテストを test_design.md Part 5.2 の例に倣って最低1本（quiz-flow.spec.ts）作成し、`npm run test:e2e` が通る状態にする
14. `npm run dev` で http://localhost:3000 が起動し、タイトル→設定→ゲーム→結果 の遷移がキーボードのみで完走できることを確認
15. データ取得は最後に実行：`npm run build:data`（PokeAPI一括取得、20〜30分かかる）

【実装中の判断ルール（設計書に2通り書いてある場合の優先順位）】
- 付録C.1 の状態遷移表と付録K の実装が食い違う場合 → 付録K の実装を優先
- §4.4 のズーム倍率表と付録I の計算式が食い違う場合 → 付録I の計算式を優先（表は目安）
- §7.2 のコンボ表記と付録I の comboBonus 関数が食い違う場合 → 付録I の関数を優先
- 付録B の型と付録K の初期化値が食い違う場合 → 付録B の型を優先
- その他の軽微な矛盾は、より具体的な（コード寄りの）記述を優先
- 型エラーや未定義シンボルは自己解決してOK（例：型のexport漏れを追加する等、設計書を壊さない範囲での微修正は許容）

【素材・外部依存の扱い】
- 効果音ファイル（public/sounds/sfx/*.mp3）は実ファイル不在でOK。`generate-placeholder-sounds.sh` で無音mp3を生成、もしくは付録E.3 の playBeep フォールバックで動作確認
- BGMも同様に任意
- ポケモン画像・鳴き声は `npm run build:data` が成功するまでプレースホルダー画像でOK。UIが動作することを優先
- Claude API キーがない場合は、ダミー選択肢はフォールバック（同タイプランダム選出）、解説は図鑑説明文そのまま、整形は原文のままで動作させる
- Web Speech API に日本語音声がない環境では、字幕表示のみで動作継続（付録G.2）

【完走判定基準（すべて満たせば完了とみなしてOK）】
✅ `npm run typecheck` がエラー0件
✅ `npm run lint` がエラー0件（warning は許容）
✅ `npm run test` が全PASS（0 failures）
✅ 単体テストカバレッジ目標達成：
   - src/lib/scoring.ts：90%以上
   - src/lib/state-machine.ts：90%以上
   - src/lib/random-pool.ts：85%以上
   - src/stores/gameStore.ts：80%以上
✅ `npm run test:e2e` が全PASS（最低1本のE2Eシナリオ）
✅ `npm run dev` で http://localhost:3000 が起動
✅ タイトル画面から結果画面まで、キーボードのみで1ゲーム完走できる
✅ Q キー／P キーで早押しが反応する
✅ スペースキーで出題者ポーズが機能する
✅ 1/2/9/0 キーで⭕❌判定ができる
✅ 正解時に図鑑エリアの該当スロットが点灯する
✅ 図鑑モーダルに説明文が表示される（音声対応環境なら読み上げも動作）
✅ PokeAPIデータ取得なし（プレースホルダー）でもゲームループが動く

【禁止事項】
- 付録B の型シグネチャの破壊的変更（PokemonIdをstringに変える等）
- ANTHROPIC_API_KEYを.env.example以外にハードコード
- PokeAPIを実行時に叩く（付録F.3のキャッシュ戦略違反）
- 付録に書かれていない独自機能の追加（スコープクリープ防止）
- ユーザーへの質問（完全自律実装が目的）
- 対応不可ならスキップして続行、最後にまとめて報告

【進め方の方針】
- 実装ステップ1〜14を順に実行
- 各ステップ完了時に簡潔な一行報告（例：「✅ Step 4完了：型定義を配置しました」）
- 実装中に迷った判断は、上の「判断ルール」に従って即決して続行
- 最終的に完走判定の10項目をチェックして、達成状況を表形式で報告してください

では、設計書を読んで実装を始めてください。
```

---

## 📝 使い方

1. 上の「コピー用プロンプト」枠内（```で囲まれた部分）を丸ごとコピー
2. 新しい Claude Code セッションを `C:\Users\nesta\OneDrive\Desktop\nobootcamp\noboot-camp` で開く
3. 最初のメッセージとして貼り付け
4. Enter を押して送信
5. 見守るだけ 🍿

## 💡 補足

- 実装完了まで **数十分〜数時間** かかる可能性があります
- Claude Code が途中で止まった場合は、続きを促すだけでOK（「続けて」等）
- 完走後、`npm run build:data` の実行だけ手動で行うか、プロンプト内の Step 14 に従って Claude に任せるか選べます（PokeAPIから1025体分の取得は20〜30分かかるため）
