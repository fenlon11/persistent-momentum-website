# Gates — fenlon11/pmOS#3723

- [x] G1: The repo suite passes, including the new page-view cases
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3723; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=55203f0dcc4d8ddbac03de7716feb78a4dfd9946b89a387fbfd0068a684c6006; output-bytes=117
- [x] G2: The site builds
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3723; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=189ba8a99fe5ce721a3d54ea95d9c5fb1761a2736deba51d3b09f4ece64897e2; output-bytes=118
- [x] G3: On the branch preview, `/` sends one `/api/pv` beacon and a non-existent path sends none; the 404 page renders as before at 375x812 and 1440x900 (manual gate; screenshot paths + request log as evidence)
  EVIDENCE: Vercel preview of this tree (fix/pmOS-3723-preview, deployment 8488714373) built `success` but is behind Vercel SSO (project ssoProtection all_except_custom_domains, no automation-bypass key), so Playwright got "Login – Vercel". Ran the same check on this branch's production build (`next build` + `next start -p 3723`, headless Chromium): 1440x900 and 375x812 `/` -> 200, 1 /api/pv request `{"path":"/","entry":true}`; `/no-such-page-<n>` -> 404, 0 /api/pv requests, data-pv-skip present. Production before the change: the 404 sent 1 /api/pv request at both sizes. 404 screenshots: branch vs production byte-identical (md5 0f5d4740… at 1440x900, c805d181… at 375x812). Re-run after the self-review fixes (local-branch-r2-*.png): same counts, same md5s; a 404 landing followed by a click to `/` sends `{"path":"/","entry":false}`. Script + screenshots: ~/pmOS/scratchpad/pmOS-3723/ (g3.mjs, g3-404-then-home.mjs, before-prod-*.png, local-branch*-*.png).
- [x] G4: The new `bump_site_page_view`, run against 1,000 seeded rows + `/other` in a rolled-back transaction, adds to `/other` without the advisory lock, and under the cap still inserts a new path row (manual gate; SQL + output as evidence)
  EVIDENCE: scratch local Postgres 17.9 (initdb, port 55433), both migrations applied in order, each case in BEGIN..ROLLBACK, advisory locks read from pg_locks for pg_backend_pid(). Under cap: `/under-cap-new` row views=1 entries=1, advisory_locks_held=1. 1,000 seeded rows + `/other`(views 5): bump('/new-x', false) -> other_views=6, new_x_rows=0, day_rows=1001, advisory_locks_held=0. Existing `/seed-7` over cap -> views 2 entries 1. At cap with no `/other` -> `/other` created views=1, advisory_locks_held=1. After rollback rows=0. Grants: service_role EXECUTE only; prosecdef=f; proconfig={search_path=""}. Contrast, pre-change function over cap: advisory_locks_held=1. SQL + output in the handoff comment.

## Post-merge checks
- PM1: The migration is applied to the site's Supabase project and `pg_get_functiondef('public.bump_site_page_view(text,boolean)'::regprocedure)` shows the `/other` short-circuit.
  How: run the read-only function-definition query on klrr and quote the line.
  Status: pending
- PM2: Live counting still works: a visit to https://persistentmomentum.com/ raises today's `/` views; a visit to https://persistentmomentum.com/no-such-page-<random> adds no row.
  How: Playwright the two URLs, then read today's rows in `site_page_views_daily`; then close fenlon11/pmOS#3721 with the merge link.
  Status: pending
