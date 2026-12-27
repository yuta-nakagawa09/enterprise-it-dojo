# Feature Map (`enterprise-it-dojo`)

| Route | Purpose | Key Verification |
| --- | --- | --- |
| `/` | Home dashboard & progress overview | HTTP 200, brand title, security headers |
| `/curriculum` | 6 docs index + 2 interactive diagrams | HTTP 200, diagrams served |
| `/curriculum/[slug]` | Markdown doc reader + sticky TOC | HTTP 200 for all static slugs |
| `/cases` | 8 simulation cases + 20pt rubric | HTTP 200, memo & rubric UI |
| `/study` | 250-item study studio | HTTP 200, filter & deep guide |
| `/assessment` | 7-mode assessment + radar + CSV | HTTP 200, deterministic scoring |
| `/api/health` | Health & asset counts | 250 Q / 6 docs / 8 cases / 2 diagrams |
| `/api/questions` | Zod-validated question query | 44 for `dom_a`, 400 on invalid/long `q` |
| `/api/curriculum` | Curriculum index & slug lookup | 6 docs, 404 on unknown slug |
| `/api/cases` | Case & rubric API | 8 cases, 400 on invalid role |
