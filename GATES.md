# GATES — fenlon11/pmOS#3801

- [x] G1: The site builds (theme audit included)
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3801; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=b763faa07d6ae4390cbb6dfbb2c319ab857bf4548730d8f2cb77650045df0b79; output-bytes=118
- [x] G2: The repo suite passes, including the `printSummary` tests
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3801; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=4cbeaf71a9576e3007c071dcf87491bf55912b82fa5c65cf0d7cc5ddbca4a107; output-bytes=117
- [x] G3: (manual; verifier: loop-review) local `npm run start`, all 20 answered: screen screenshots at 375×812 and 1440×900 show the button; a print-media screenshot shows only the result; `page.pdf` is 1 page; the CTA still carries the score to `/consulting`. Evidence: screenshot and PDF paths plus the page count in GATES.md
  EVIDENCE: build-lane run 2026-12-12 (next start :3871, script ~/pmOS/scratchpad/pmos-3801/check.mjs): button count 0 before / 1 after all 20 answered at 375 and 1440, no console errors; screens ~/pmOS/scratchpad/pmos-3801/screen-375.png, screen-1440.png; print-media ~/pmOS/scratchpad/pmos-3801/print-1440.png shows only title+date, score, band, three jobs, CTA line with persistentmomentum.com/consulting; ~/pmOS/scratchpad/pmos-3801/self-audit.pdf = 1 page (Letter); click calls window.print once; CTA → /consulting?from=self-audit shows "30 out of 60". Reviewer re-runs.
