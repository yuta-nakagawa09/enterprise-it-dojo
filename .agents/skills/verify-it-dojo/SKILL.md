---
name: verify-it-dojo
description: Verification skill for エンタープライズIT実戦道場 (enterprise-it-dojo) — drives the built Next.js production server across all pages, API endpoints, security headers, and static diagram assets, saving proof to .verify-evidence/latest.json.
---

# verify-it-dojo

Proves that `enterprise-it-dojo` runs cleanly in production mode (`next start`) with:
- All 7 pages returning HTTP 200 and security headers (`/`, `/curriculum`, `/curriculum/zero-base-design`, `/curriculum/it-strategist`, `/cases`, `/study`, `/assessment`)
- API endpoints `/api/health`, `/api/questions`, `/api/curriculum`, `/api/cases` returning expected validated counts and `400`/`404` on invalid inputs
- Static assets `/diagrams/domain-role-matrix.png`, `/diagrams/transformation-loop.png`, and `/icon.svg` returning HTTP 200
- Clean process teardown and evidence JSON written to `.verify-evidence/latest.json`

## Usage

```bash
.agents/skills/verify-it-dojo/scripts/verify.sh
```
