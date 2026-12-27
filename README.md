# エンタープライズIT実戦道場 (`enterprise-it-dojo`)

**GitHub + Vercel + pstack** で運用する、ソフトウェアファクトリー型の **完全決定論・APIキー不要** 学習＆実戦アセスメントプラットフォームです。

ITストラテジスト（ST）／ビジネスアナリスト（BA）／社内ITコンサルタント（ITC）の3ロールを対象に、**実践教本6冊＋高解像度図表2枚＋修羅場ケース演習8本＋実戦アセスメント問題バンク250項目** を1つの Next.js アプリに統合しています。

---

## 主な機能

| ページ | 内容 |
| --- | --- |
| **ホーム (`/`)** | プラットフォーム概要、ブラウザ自動保存の個人進捗サマリー、5ドメイン一覧、4段階ランク判定基準 |
| **実践教本・図表 (`/curriculum`)** | ゼロベース設計書・比較ガイド・ST/BA/ITC実践教本・運用ガイドの全6冊（目次・読了時間・関連問題ジャンプ付）と高解像度図表2枚の拡大ビュー |
| **修羅場ケース演習 (`/cases`)** | オリジナル8ケース（Case A〜H）。ロール別フィルタ、回答メモ自動保存、模範判断の骨子の開閉、4観点×5点＝20点満点の自己採点ルーブリック |
| **全問学習スタジオ (`/study`)** | 250項目（SJT160＋定量60＋適性30）の5軸フィルタ・キーワード検索・続きから再開・★ブックマーク・習得済管理・弱点プール自動連携・深掘り解説パネル（220/220対応） |
| **実戦アセスメント (`/assessment`)** | 7モード（総合35問／フル模試60問240点／高難度30問／定量10・60問／適性30問／ドメイン別／弱点克服）、SVGレーダーチャート、0点NG悪習慣アラート、21列UTF-8 BOM付CSV＆JSON出力、診断履歴モーダル |

---

## ソフトウェアファクトリー構成

```mermaid
flowchart LR
  I["GitHub Issue\n(feature_factory / content_update)"] --> B["Branch\nfeat/* · content/*"]
  B --> A["AI Agent / Developer\n+ pstack (.agents/plugins/pstack)"]
  A --> G["Local Gate\nnpm run factory:check\nverify-it-dojo"]
  G --> PR["Pull Request\n(PULL_REQUEST_TEMPLATE)"]
  PR --> CI["GitHub Actions CI\nvalidate · security · typecheck\nlint · test · build · smoke"]
  PR --> VP["Vercel Preview Deploy"]
  CI --> M["Merge to main"]
  VP --> M
  M --> PROD["Vercel Production\n(Tokyo: hnd1)"]
```

- **決定論的コンテンツゲート**: `scripts/validate-content.ts` が問題バンク250件・教本6冊・ケース8本・図表2枚を Zod スキーマで検証し、重複ID・配点不整合・欠落を自動ブロック
- **セキュリティ防御**: HTTPセキュリティヘッダー（CSP / `X-Frame-Options` / `nosniff` / `Referrer-Policy` / `Permissions-Policy`）、`dangerouslySetInnerHTML` 禁止、APIクエリ上限（200文字）、ワークフローActionsの40桁SHA固定
- **GitHub Actions CI & SAST**: `.github/workflows/ci.yml`（`factory-gate` + `security-gate`）、`.github/workflows/codeql.yml`、`.github/dependabot.yml`

---

## 2分で Vercel にデプロイする手順（環境変数不要）

1. [Vercel](https://vercel.com/new) にログインし、**Add New → Project** から `yuta-nakagawa09/enterprise-it-dojo` を Import
2. **Environment Variables の設定は不要**（完全決定論・外部LLMキーなし）
3. **Deploy** をクリック（リージョン `hnd1` 東京が `vercel.json` で自動適用されます）

以降、`main` へのマージで自動本番デプロイ、PR 作成で自動 Preview 環境が発行されます。

---

## ローカル開発・検証コマンド

```bash
npm install

# 開発サーバー
npm run dev

# ファクトリー全チェック（コンテンツ検証・セキュリティ・型・Lint・Vitest・ビルド）
npm run factory:check

# 実サーバー疎通スモークテスト
npm run smoke

# プロジェクト固有検証スキル（実サーバー検証・証跡保存）
chmod +x .agents/skills/verify-it-dojo/scripts/verify.sh
.agents/skills/verify-it-dojo/scripts/verify.sh
```

証跡ファイルは `.verify-evidence/latest.json` に保存されます。

---

## API エンドポイント（読み取り専用）

- `GET /api/health` — ヘルスチェック＆コンテンツ件数
- `GET /api/questions?type=all|sjt|quant|apt&domain=dom_a..dom_e&difficulty=Practitioner|Lead|Principal&q=...` — 問題検索
- `GET /api/curriculum` / `GET /api/curriculum?slug=...` — 実践教本インデックス・本文
- `GET /api/cases?role=...&domain=...` — ケース演習＆採点ルーブリック

---

## ライセンス

- アプリケーション本体: MIT
- 同梱 `.agents/plugins/pstack/`: MIT（`VENDOR_UPSTREAM.md` 参照）
