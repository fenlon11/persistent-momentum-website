## Gates
- [x] G1: The repo suite passes, including the new regression test
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3977; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=f3026e17f38818e1ced646240783d48677f4cf35ea2c1fc401969bee0a587210; output-bytes=117
- [x] G2: Reviewer re-runs the finding's evidence on the branch and confirms the symptom is gone (manual gate)
  EVIDENCE: review r3 2026-12-16 19:41Z, head 407fd20, next dev :39772 against klrr (migration live): sign in 200 → analytics=200 check authenticated:true; POST /api/auth/logout 200 success; copied cookie after logout → analytics=401 check authenticated:false; sign in again → analytics=200 authenticated:true; anonymous logout and replayed revoked-cookie logout → 200, new session still live (cutoff not moved). Test cutoff row 19:41:44.064Z deleted afterwards (table empty).

## Post-merge checks
- PM1: fenlon11/pmOS#3972 no longer reproduces on main.
  How: re-run the finding's evidence command on main; then close fenlon11/pmOS#3972 with the merge link.
  Status: pending
