# Gates — fenlon11/pmOS#4267

- [x] G1: The repo suite passes, including the two new fixture tests
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-4267; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=e615c9ca9b85678e7c0cbaa2d2e4e912bbe5a6834ddcfaf6fdef34bd023aa824; output-bytes=117
- [x] G2: The reviewer runs the collector live on the branch and sees `ok` with a nonzero count for both ids (manual gate)
  EVIDENCE: review lane 2, 2026-12-22 — `python3 scripts/news/collect.py --out /tmp/rv4267/out` printed `  3  ok          gemini-api-changelog` and ` 20  ok          claude-app-release-notes` (claude-blog ` 13  ok`); claude-blog vs claude-app-release-notes item URL overlap 0

## Post-merge checks
- PM1: The next scheduled collector run on main reports both ids `ok` with nonzero counts.
  How: read that run's summary output, then close fenlon11/pmOS#4261 with the merge link.
  Status: pending
