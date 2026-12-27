# AGENTS.md — エンタープライズIT実戦道場 Software Factory Rules

このリポジトリは **GitHub + Vercel + pstack** で運用する「ソフトウェアファクトリー」型の学習＆実戦アセスメント基盤（`enterprise-it-dojo`）です。
人間・AIエージェントは変更を行う際、以下のループと構造的制約に従ってください。

## Software Factory Loop

```text
Issue (feature_factory / content_update)
  -> Branch (feat/*, fix/*, content/*)
  -> Implement (pstack principles)
  -> Deterministic Gate: npm run factory:check
  -> Runtime Verification: .agents/skills/verify-it-dojo/scripts/verify.sh
  -> PR (PULL_REQUEST_TEMPLATE checklist)
  -> GitHub Actions CI + Vercel Preview Deploy
  -> Merge -> Vercel Production Auto-Deploy
```

## Hard Structural Constraints (pstack Principles)

1. **`principle-type-system-discipline`**:
   - TypeScript `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true` を維持する。
   - 外部クエリ・問題バンク・教本・ケースデータは discriminated union と Zod スキーマ (`src/lib/schemas.ts`) で表現し、不正状態を型・バリデーションで排除する。
2. **`principle-boundary-discipline`**:
   - HTTP クエリ (`GET /api/questions`, `GET /api/curriculum`, `GET /api/cases`) と収録JSON (`src/data/*.json`) は境界で Zod 検証する。
   - 採点・出題・フィルタ・CSV出力 (`src/lib/quiz-engine.ts`) と Markdown 解析 (`src/lib/markdown-parser.ts`) は純粋関数として保つ。
3. **`principle-encode-lessons-in-structure`**:
   - 「250問の重複ID」「SJTの配点不整合（0/1/2/4以外）」「図表欠落」「公開メタデータへの不要な固有略称混入」は文章ルールではなく `scripts/validate-content.ts` で強制する。
   - XSS 防止のため `dangerouslySetInnerHTML` を禁止し、`scripts/security-check.mjs` で静的検査する。
4. **`principle-test-behavior-not-implementation`**:
   - 内部実装の詳細ではなく、出題モード件数、ランク判定、0点NGアラート、21列CSV出力、HTTP ステータス、Markdown AST をテストする。
5. **`principle-prove-it-works`**:
   - 完了宣言前に `npm run factory:check` と `.agents/skills/verify-it-dojo/scripts/verify.sh` を実行し、実成果物（`.verify-evidence/latest.json`）で動作を証明する。

## Using pstack Skills

- ベンダー済み pstack 本体: `.agents/plugins/pstack/`（MIT License）
- プロジェクト固有検証スキル: `.agents/skills/verify-it-dojo/SKILL.md`

## Commands

| コマンド | 役割 |
| --- | --- |
| `npm run validate:content` | 問題バンク(250)・教本(6)・ケース(8)・図表(2)の Zod 検証 & メタデータ検査 |
| `npm run security:check` | 静的セキュリティ監査（危険シンク・秘密情報・必須ヘッダー・ワークフローSHA固定） |
| `npm run security:audit` | 依存パッケージ脆弱性チェック（`npm audit --audit-level=high`） |
| `npm run typecheck` | strict TypeScript 型チェック |
| `npm run lint` | ESLint チェック |
| `npm run test` | Vitest 振る舞いテスト |
| `npm run build` | Next.js 本番ビルド |
| `npm run smoke` | 本番サーバーを起動し全ルート・API境界・ヘッダーを検証して自動停止 |
| `npm run factory:check` | 上記ゲート（validate:content / security:check / typecheck / lint / test / build）を一括実行 |
