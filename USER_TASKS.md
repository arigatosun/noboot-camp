# 🧑‍💻 ユーザー並行作業リスト — Pokemon Quiz Battle

実装AI（Claude Code）が進めている間に、あなたの側で並行して進められる作業一覧です。
優先度の高い順に並んでいます。

---

## 🔑 【最優先・必須】Claude API キーの取得

### Claude API キーとは？

**`ANTHROPIC_API_KEY`** は、Anthropic社（Claudeの開発元）が提供する**Claude API**を呼び出すための認証用シークレットキーです。

- 形式：`sk-ant-api03-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` のような長い文字列
- **発行時に一度だけ表示される**（再表示不可、なくしたら再発行）
- 本プロジェクトでは、以下のAI補助機能に使われます：
  - ダミー選択肢の自動生成（似ているポケモンを提案）
  - 正解時のトリビア解説の自動生成
  - 図鑑説明文の子ども向け整形

> **⚠️ よくある誤解**：
> Claude API キーは **Claude.ai（Webチャット）の Pro プラン** や **Claude Code の課金** とは**別物**です。
> Claude Proを契約していても、API利用には別途 API キーと API課金が必要です。

### 料金の目安

- 従量課金（Pay-as-you-go）
- `claude-sonnet-4-6` 利用時の目安：**入力 $3／100万トークン、出力 $15／100万トークン**
- 本クイズゲームは1ゲームあたり数円程度の想定（身内利用なら月数百円以内で十分）
- **初回登録時に $5 程度の無料クレジット**が付与されることが多い（時期により変動）

### 取得手順

1. ブラウザで https://console.anthropic.com/ にアクセス
2. アカウント作成（Googleアカウント等でサインイン可）
3. **支払い方法を登録**（"Billing" → クレジットカード追加 or プリペイドチャージ）
   - ⚠️ 支払い方法を登録しないとAPIキーを発行してもリクエストが通りません
4. 左メニューの「**API keys**」をクリック
5. 「**Create Key**」ボタンを押す
6. キー名（例：`pokemon-quiz-local`）を入力して作成
7. 表示された `sk-ant-api03-...` を **その場でコピー**（閉じると二度と見れません）
8. メモ帳など安全な場所に一時保管

### セキュリティ注意事項

- ❌ GitHub や Slack、チャット画面に貼り付けない（漏れたら速攻で悪用される）
- ❌ `.env.example` や他のコミット対象ファイルに書かない
- ✅ `.env.local`（gitignore 対象）にのみ貼り付ける
- ✅ 漏らしてしまったら Console の API keys 画面で即座に Revoke（無効化）

### キーの設置先（実装完了後、こちらで案内します）

実装が Phase 0 まで進んだ段階で、プロジェクト直下に `.env.example` が生成されます。
その段階で：

```bash
# プロジェクト直下にコピー
cp .env.example .env.local

# .env.local をテキストエディタで開いて、以下の行の値を実キーに置き換え
ANTHROPIC_API_KEY=sk-ant-api03-あなたの取得したキー
```

> **APIキーがなくてもゲーム自体は動きます**（フォールバック動作）。設定画面で「AI機能OFF」を選ぶか、キーなしで起動すると、ダミー選択肢は同タイプのランダム出題、解説は図鑑原文そのまま、になります。

---

## 💻 【推奨】環境確認

### Node.js バージョン確認

ターミナル（PowerShell または Git Bash）で：

```bash
node -v
```

- **20.11.0 以上**が必要
- 古い場合：https://nodejs.org/ja から LTS（推奨版）をダウンロードしてインストール
- 複数バージョン切り替えたい場合：nvm-windows や Volta の導入を検討

### ffmpeg（任意・鳴き声のSafari対応用）

**不要なら無視してOK。** Chrome/Edge/Firefoxで動けば良いなら飛ばしてください。

- PokeAPIから取得した鳴き声は `.ogg` 形式。Safari では再生できないため、`.mp3` に変換したい場合のみ必要
- Windowsなら：https://www.gyan.dev/ffmpeg/builds/ から `release-essentials` をDL → PATHに追加
- 確認：`ffmpeg -version`

---

## 🔊 【任意・品質UP】効果音・BGM 素材の調達

実装中は **無音プレースホルダー or Web Audio合成音（ピッ、ピロリン♪）** で動作確認できるので、**後回しで大丈夫**です。
本番っぽい演出にしたい場合に差し替えてください。

### 効果音（10ファイル）

出典：https://soundeffect-lab.info/ （商用利用可・クレジット任意）

`public/sounds/sfx/` 配下に以下のファイル名で配置してください（**ファイル名は厳密に一致させること**）：

| ファイル名 | 用途 | 推奨音源 |
|---|---|---|
| `dex_light.mp3` | 図鑑点灯「ピロリン♪」 | 「決定ボタンを押す28」 |
| `pause.mp3` | ズーム停止「ピッ」 | 「ボタン02」 |
| `resume.mp3` | ズーム再開「ピロッ」 | 「ボタン08」 |
| `correct.mp3` | ⭕判定 | 「クイズ正解1」 |
| `wrong.mp3` | ❌判定 | 「クイズ不正解1」 |
| `complete.mp3` | 図鑑コンプリート | 「レベルアップ」 |
| `buzz_p1.mp3` | P1早押し（青） | 「ブザー」低音 |
| `buzz_p2.mp3` | P2早押し（赤） | 「ブザー」高音 |
| `countdown.mp3` | 残り3秒 | 「タイマー」 |
| `result.mp3` | 結果発表ジングル | DOVA-SYNDROME 短尺 |

> 💡 ダウンロード後は必ず `.mp3` 形式でリネームしてください。wavやoggのままだと再生されません。

### BGM（任意）

出典：https://dova-s.jp/ （商用利用可）

- タイトル画面／ゲーム中／結果画面用のBGMを各1曲程度
- `public/sounds/bgm/` 配下に配置（フォルダは後ほど実装時に作成）
- 使いたいBGMが決まったら、ファイル名と用途を教えてください

---

## 🎮 【Phase 3 以降】ブラウザ動作確認（こちらで依頼します）

実装が進むごとにお願いする予定の動作確認：

- [ ] Phase 3 完了時：プレースホルダーでゲームが一通り動くか（タイトル→設定→ゲーム→結果）
- [ ] Phase 3 完了時：キーボード操作（Q / P / Space / 1 / 2 / 9 / 0）が効くか
- [ ] Phase 4 完了時：実データでポケモンの画像・鳴き声が表示・再生されるか
- [ ] Phase 5 完了時：図鑑説明文が音声で読み上げられるか（Web Speech API）
- [ ] Phase 5 完了時：Claude APIでダミー選択肢・トリビアが生成されるか

---

## 📝 参考：実装ロードマップ

| Phase | 内容 | 外部依存 | 目安 |
|---|---|---|---|
| 0 | スケルトン＋設定ファイル | なし | 〜10分 |
| 1 | 型定義＋lib層＋単体テスト | なし | 〜30分 |
| 2 | Zustandストア＋テスト | なし | 〜15分 |
| 3 | UIコンポーネント＋4ページ | なし | 〜60分 |
| 4 | PokeAPI一括取得（1025体） | **PokeAPI** | 20〜30分（自動） |
| 5 | Claude API＋TTS＋E2E | **Claude APIキー** | 〜30分 |

Phase 0〜3 は API キー無しで進められます。並行してキー取得を進めていただけるとスムーズです。

---

## ❓ 困ったら

- Claude API キーの取得で詰まったら、画面をスクリーンショットで共有してください
- エラーメッセージが出たら全文コピペでOKです
- 実装中の判断に疑問があれば途中でも止めてください

---

## 🚀 完成後の使い方（実装完了時）

### ゲームを起動する

```bash
cd C:/Users/nesta/OneDrive/Desktop/nobootcamp/noboot-camp
npm run dev
```

ブラウザで http://localhost:3000 を開いてください。

### APIキーを設定する（AI機能をONにする）

1. プロジェクト直下で：
   ```bash
   cp .env.example .env.local
   ```
2. `.env.local` をテキストエディタで開く
3. `ANTHROPIC_API_KEY=sk-ant-XXXXX...` の行を、取得した実キーに置き換え
4. dev server を再起動（Ctrl+C → `npm run dev`）

キーがなくても起動はします（ダミー選択肢は同タイプのランダム、解説は図鑑原文のまま）。

### よく使うコマンド

```bash
npm run dev           # 開発サーバ起動（http://localhost:3000）
npm run test          # ユニットテスト48件実行
npm run test:e2e      # Playwright E2Eテスト
npm run typecheck     # TypeScript型検査
npm run lint          # ESLint
npm run build:data    # PokeAPIから1025体再取得（既に実行済み）
```

### 効果音ファイルを後から差し替える

`public/sounds/sfx/` に以下のファイル名で MP3 を配置すれば自動的に使われます（現状は合成ビープ音フォールバック）：

- `correct.mp3` / `wrong.mp3` / `dex_light.mp3` / `pause.mp3` / `resume.mp3`
- `buzz_p1.mp3` / `buzz_p2.mp3` / `complete.mp3` / `countdown.mp3` / `result.mp3`

詳細は上記の「効果音・BGM 素材の調達」セクション参照。
