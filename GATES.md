# Gates — fenlon11/pmOS#3973

- [x] G1: The repo suite passes, including the new pin-guard cases
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3973; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=216f96afd3d3fa827a40c8a056c082633e050aa3035a64a086bbc3356865498e; output-bytes=117
- [ ] G2: Reviewer confirms criterion 2 (51st key gets 503 + Retry-After at the global ceiling) and criterion 6 (function EXECUTE limited to service_role) with the command output (manual gate)
  EVIDENCE: pending

## Post-merge checks
- PM1: fenlon11/pmOS#3965 no longer reproduces on main.
  How: on production, `select count(*) from pg_proc where proname = 'dashboard_pin_recent_failures_all'` returns 1; one wrong-PIN POST to https://persistentmomentum.com/api/auth/pin returns 401 (not 503) while under the ceiling; then close fenlon11/pmOS#3965 with the merge link, naming fenlon11/pmOS#3972 for the session part.
  Status: pending
