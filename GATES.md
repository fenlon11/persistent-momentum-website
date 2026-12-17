# Gates — fenlon11/pmOS#4003

- [x] G1: The repo suite passes, including the new regression test
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-4003; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=6ce7873dabfb735c92ede1ec097de563ae0f538915d47b62a5bb67308814a907; output-bytes=117
- [x] G2: Reviewer re-runs the finding's evidence on the branch and confirms the symptom is gone (manual gate)
  EVIDENCE: review r2 on c8a64ce: next start, DASHBOARD_PIN set, supabaseAdmin null -> POST /api/auth/pin wrong+right PIN both HTTP503 'Login is unavailable' for VERCEL_ENV unset/preview/production, and VERCEL_ENV=preview with unreachable Supabase URL (RPC error) HTTP503; next dev no creds -> wrong 401, right 200 (limiter skipped).

## Post-merge checks
- PM1: fenlon11/pmOS#3999 no longer reproduces on main.
  How: on PMW main run `git grep -n VERCEL_ENV app/api/auth/pin/route.ts` (expect no output) and `npm test` (expect pass); then close fenlon11/pmOS#3999 with the merge link.
  Status: pending
