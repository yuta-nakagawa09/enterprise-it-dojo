## Summary

- 変更の目的とユーザーに見える変化を簡潔に記載してください。

## Verification Evidence (`principle-prove-it-works`)

- [ ] `npm run factory:check` (`validate:content` / `security:check` / `typecheck` / `lint` / `test` / `build`) passed
- [ ] `.agents/skills/verify-it-dojo/scripts/verify.sh` passed (`.verify-evidence/latest.json`)
- [ ] Vercel Preview Deployment で主要導線を確認

## pstack Structural Checklist

- [ ] **Boundary discipline**: 外部クエリ・収録JSONは Zod スキーマで検証されている
- [ ] **Type discipline**: 不要な `any` や不安全なキャストを追加していない
- [ ] **Behavior tests**: 内部実装ではなく入出力・ユーザー観察可能な振る舞いをテストした
- [ ] **Security discipline**: `dangerouslySetInnerHTML` や秘密情報を追加していない
- [ ] **Public metadata hygiene**: 公開タイトル・slug・ラベルに不要な固有略称が混入していない
