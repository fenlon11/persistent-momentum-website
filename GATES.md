# GATES — fenlon11/pmOS#3665

- [x] G1: The site builds (theme audit included)
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3665; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=1f1ebe042b9b041c1a9b31b0207dedafad4a25240567b459464740979f3e13a8; output-bytes=118
- [x] G2: The repo suite passes, including `normalizePath`, `isCountableHost`, `isBot` and the always-204 handler with a failing `bump`
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3665; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=f25e5f0d6dcfc866cd4cfdc62943d7aad2ab649754bcf23d7da7c2f2a444c2cc; output-bytes=117
- [x] G3: (manual; verifier: loop-review) local `npm run start`: `/api/pv` answers 204 with no `Set-Cookie` for a page load, and Playwright at 375×812 and 1440×900 shows `/` unchanged with no console errors. Evidence: the response headers and the two screenshots' paths in GATES.md
  EVIDENCE: builder re-run 2026-12-10 05:35Z (round 2, rebased on origin/main `2a6eeaa`) on `npx next start -p 3917`: `curl -i -X POST /api/pv -d '{"path":"/","entry":true}'` → `HTTP/1.1 204 No Content`, headers `vary`, `Date`, `Connection`, `Keep-Alive` only (no `Set-Cookie`). Round-1 finding: prod Host + browser UA + `Sec-Fetch-Site: cross-site` + `Origin: https://evil.example` → 204 and `bump` never reached (0 log lines); same request with `same-origin` + `Origin: https://persistentmomentum.com` → 204 and `bump` reached (`page view may not be counted: Supabase not configured`). A real Chromium beacon carries `sec-fetch-site: same-origin`. Self-review fixes: a landing from an external referrer then a reload sends `entry:true` then `entry:false` (`~/pmOS/scratchpad/pmos-3665/reload.mjs`); a 5,000-byte body → 204 without being read. Playwright 375x812 and 1440x900 (`~/pmOS/scratchpad/pmos-3665/g3.mjs`): landing `{"path":"/","entry":true}` → 204, client nav `entry:false` → 204, setCookie null, localStorage/sessionStorage 0. Screenshots `~/pmOS/scratchpad/pmos-3665/home-375x812.png`, `~/pmOS/scratchpad/pmos-3665/home-1440x900.png`: `/` renders as before. Console errors: only HubSpot's own CORS error from the untouched HubSpot script (non-goal). Reviewer re-runs.

## Post-merge checks
- PM1: the table exists in prod.
  How: after the review loop's `apply-migrations.mjs` run, on pmOS Supabase `select to_regclass('public.site_page_views_daily'), has_function_privilege('anon','public.bump_site_page_view(text,boolean)','execute')` → `site_page_views_daily | false`.
  Status: pending
- PM2: a real visit is counted.
  How: load `https://persistentmomentum.com/` in a fresh browser (Playwright, not a bot UA), wait 5 s, then `select day, path, views, entries from site_page_views_daily where path = '/' order by day desc limit 1` shows today's row with `views ≥ 1` and `entries ≥ 1`.
  Status: pending
