# Gates — fenlon11/pmOS#3870

- [x] G1: The repo suite passes, including the new regression test
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3870; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=cc04e0f6adc11252de6a0037e6a9f69ea4d853ba706ee50548ed60b01d0217c8; output-bytes=117
- [x] G2: Reviewer re-runs the finding's evidence on the branch and confirms the symptom is gone (manual gate)
  EVIDENCE: review lane 2, 2026-12-14: scratch driver over origin/main lib/inquiry-stage.ts vs branch. main: c1bidi_leaked=[9b,202e,2066,2028], hyphenless_prefix_matches=0, null_date THROWS 'Cannot read properties of null (reading slice)', dedupeById/needsUpdate absent. branch: c1bidi_leaked=[], hyphenless_prefix_matches=1, null_date '3f2a9c1e  -  A  -  new  -', dedupe 3->2, needsUpdate(won,won)=false. New test file against main code: SyntaxError (missing export dedupeById). Live klrr --list (read-only): exit=0, '(no inquiries)'; SQL count(*)=0 on contact_submissions agrees.

## Post-merge checks
- PM1: fenlon11/pmOS#3868 no longer reproduces on main.
  How: re-run the finding's evidence command on main; then close fenlon11/pmOS#3868 with the merge link.
  Status: pending
