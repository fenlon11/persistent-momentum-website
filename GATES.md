# Gates — fenlon11/pmOS#3846

- [x] G1: The repo suite passes, including `lib/dashboard-session.test.ts`
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3846; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=8f5fbe149f73fbb02d3bab28ff49fa204ecf0161d166ec48120a11698f1ad05c; output-bytes=117
- [x] G2: The production build passes
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3846; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=61da45706bab131fe4c0861597a7f666837f3ddf7f2a17b5d2462f61d40ec301; output-bytes=118
- [x] G3: On a local `next start` of the branch with a test `DASHBOARD_PIN`, curl `/api/marketing` and `/api/tasks` with `-b "dashboard_session=authenticated"` returns 401 for both, and the cookie from a correct PIN POST returns 200 for both; reviewer re-runs it (manual gate; paste the commands and status codes, never the PIN or the token)
  EVIDENCE: manual 2026-12-13 round 2 (rework `dashboard-session.ts` key = HMAC(SUPABASE_SERVICE_ROLE_KEY, DASHBOARD_PIN)) — `DASHBOARD_PIN=<test> SUPABASE_SERVICE_ROLE_KEY=<test> npx next start -p 3846`; `curl -s -o /dev/null -w '%{http_code}' -b 'dashboard_session=authenticated' http://127.0.0.1:3846/api/marketing` → 401, `/api/tasks` → 401; POST correct PIN to `/api/auth/pin` → 200, cookie `<expiry>.<64hex>`; that cookie on `/api/marketing` → 200, `/api/tasks` → 200; a +30-day token signed with the PIN alone → 401; `999999999999.<sig>` → 401; re-run after the pin-route guard: same results, and PIN POST with `SUPABASE_SERVICE_ROLE_KEY` unset → 401 `not configured` (no 500)

## Post-merge checks
- PM1: the forged cookie is refused in production.
  How: `curl -s -o /dev/null -w "%{http_code}" -b "dashboard_session=authenticated" https://persistentmomentum.com/api/marketing` returns 401; then close fenlon11/pmOS#3844 with the merge link.
  Status: pending
