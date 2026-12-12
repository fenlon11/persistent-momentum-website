# Gates — fenlon11/pmOS#3817

- [x] G1: The site builds (theme audit included)
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3817; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=53ed887d4b48dd8a009038d422fe03886eb4e6b1e419e5a23bd8d619296ea759; output-bytes=118
- [x] G2: The repo suite passes, including stage parsing, null → `new`, and a list line with no email, name or message
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3817; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=fb042fbcbf5847723831c8c4091d71604250e824534aa795dfdab1d7b8fc0b59; output-bytes=117
- [ ] G3: (manual; verifier: loop-review, read-write SQL through the pmOS Supabase MCP) the migration is applied, an out-of-set stage is rejected, the CLI sets `call_booked` on a single test row and refuses an ambiguous prefix, and a production `/consulting` submit still saves a row; all test rows are deleted. Evidence: the SQL reads and CLI output in the PR body
  EVIDENCE: pending

## Post-merge checks
- PM1: the first real inquiry gets a stage.
  How: when N26's `PM inquiries` slot first reads ≥ 1, run `node scripts/inquiry-stage.mjs --list` and confirm the row shows `new`.
  Status: pending
