# Gates — fenlon11/pmOS#4064

- [x] G1: The repo suite passes, including the new VERCEL_ENV=production regression test
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-4064; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=36be5246a8bf2d60d35f83a2abd0d9df290c57b55f86a75b0647e3b61c3ce390; output-bytes=117
- [x] G2: The site builds
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-4064; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=de4df8b11140472c0e7e8455420ff2545ab999c6ebf83b37a87e039ec581e0cb; output-bytes=118
- [x] G3: Reviewer confirms the new test fails against `lib/dashboard-session.ts` from 4dbc83c and passes on the branch (manual gate)
  EVIDENCE: reviewer 2026-12-19: `git show 4dbc83c:lib/dashboard-session.ts > lib/dashboard-session.ts && node --test lib/dashboard-session.test.ts` → `✖ without Supabase, VERCEL_ENV=production alone fails closed…` `AssertionError: Missing expected rejection.` pass 24 / fail 1; branch file restored → `node --test lib/dashboard-session.test.ts lib/pin-guard.test.ts` pass 35 / fail 0

## Post-merge checks
- PM1: fenlon11/pmOS#4061 no longer reproduces on main.
  How: `git -C <repo> show origin/main:lib/dashboard-session.ts | grep -n limiterFailsClosed` shows the guard uses the shared predicate, and `curl -s -w ' %{http_code}' https://persistentmomentum.com/api/analytics` still returns 401 unauthenticated; then close fenlon11/pmOS#4061 with the merge link.
  Status: pending
