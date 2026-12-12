# Gates — fenlon11/pmOS#3765

- [x] G1: The repo check passes
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3765; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=dee1cfc07ccf2544ca30496d486730affccf7b25ece79d0569dbcdfee79c6dea; output-bytes=117
- [x] G2: Reviewer gate (manual) confirms the route picks the snapshot matching the post's platform (code read or a fixture run).
  EVIDENCE: review lane 2, 2026-12-12: code read of route.ts:78-92 + lib/marketing-perf.ts (key = id+platform, own platform first, null-platform fallback). Fixture run: old main logic gave instagram post a views=900 (tiktok row); new helper gives 120 (instagram) and facebook post 40 (facebook). Live pmOS data: 132 posted rows, all perf platform = queue platform = instagram, so the equality join matches today.
