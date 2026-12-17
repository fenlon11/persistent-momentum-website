# Gates — fenlon11/pmOS#3994

- [x] G1: The repo suite passes, including the new regression test
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3994; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=e5bbb50e57bd406cb98880c8a6f490bd7801aaf0989c07ce76b77d61c3dcb258; output-bytes=117
- [x] G2: Reviewer runs criterion 1's `git grep` (empty) and criterion 4's curl sequence on a local `next start` of the branch, and confirms the 6th rotating-/64 POST returns 429 while a fresh-address POST to each route does not (manual gate)
  EVIDENCE: review lane 2, 2026-12-17, head 714bce8: `git grep -n "x-forwarded-for" -- app/api/newsletter app/api/consulting` printed nothing (exit 1); `npm run build` exit 0; `next start -p 3995`, POST /api/newsletter body {} with x-forwarded-for 2001:db8:1:2::1..::5 -> 400 x5, ::6 -> 429; fresh 2001:db8:9:9::1 -> /api/newsletter 400 (Validation failed); fresh 2001:db8:7:7::1 -> /api/consulting 400 (Validation failed). Not 429 on either fresh POST.

## Post-merge checks
- PM1: fenlon11/pmOS#3993 no longer reproduces on main.
  How: `git -C ~/pmOS/projects/persistent-momentum/persistent-momentum-website grep -n "x-forwarded-for" origin/main -- app/api/newsletter app/api/consulting` prints nothing; then close fenlon11/pmOS#3993 with the merge link.
  Status: pending
