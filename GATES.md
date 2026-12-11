# Gates — fenlon11/pmOS#3674

- [x] G1: The site builds (includes audit:theme)
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3674; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=7dd9d77f8b3a2c8bbb6ff86dee2776d1f1c21ce254c66ffcc8c1c3bb33f80fe2; output-bytes=118
- [x] G2: The unit suite passes, including the new retry/regex/warning cases
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3674; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=ed7b3a5230387d4d6c820a50562288d652e8bb114968e93c63b71ca639b9ff0f; output-bytes=117
- [ ] G3: Reviewer runs the branch locally with Playwright at 375×812 and 1440×900: /self-audit copy reads as in Scope item 4; after click-through the /consulting box shows the score; changing the stored audit in another tab then submitting shows the updated box instead of submitting (manual gate)
  EVIDENCE: pending

## Post-merge checks
- PM1: persistentmomentum.com/self-audit shows the new copy and /consulting still accepts an inquiry.
  How: Playwright read of https://persistentmomentum.com/self-audit (copy text) and a GET of /consulting returning 200; then close fenlon11/pmOS#3671 with the merge link.
  Status: pending
