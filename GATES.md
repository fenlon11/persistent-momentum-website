## Gates
- [x] G1: The repo suite passes, including the new regression test
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3977; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=2a45b68f577cfcfb74801ffa037a0aeeddb885b794eb363be3a3ea0b435cdd8f; output-bytes=117
- [ ] G2: Reviewer re-runs the finding's evidence on the branch and confirms the symptom is gone (manual gate)
  EVIDENCE: pending

## Post-merge checks
- PM1: fenlon11/pmOS#3972 no longer reproduces on main.
  How: re-run the finding's evidence command on main; then close fenlon11/pmOS#3972 with the merge link.
  Status: pending
