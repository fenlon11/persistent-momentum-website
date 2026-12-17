# Gates — fenlon11/pmOS#3984

- [x] G1: The site builds (theme audit included)
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3984; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=c4377935c417e54d9d859dc4a9624334fbea2e6d9445c8b619bd60892bd07fb0; output-bytes=118
- [x] G2: The repo suite passes, including absent, each-of-seven, unknown and empty size cases, and the unchanged PW body
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3984; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=d488bccf4758e14ebd99f2854aa1f989183dfc1f5236ea498ede11fd03081648; output-bytes=117
- [ ] G3: (manual; verifier: loop-review, read-write SQL through the pmOS Supabase MCP) The migration is applied, an out-of-set size is rejected, and two production `/newsletter` submits (with and without a size) each return 200 and save the expected `company_size`. Test rows are deleted, and the PW test members are removed or confirmed filtered. Evidence: the SQL reads and HTTP results in the PR body
  EVIDENCE: pending
- [ ] G4: (manual; verifier: loop-review) Playwright screenshots of `/newsletter` and one article page at 375×812 and 1440×900 show the labelled optional select with no overlap
  EVIDENCE: pending

## Post-merge checks
- PM1: the first real sign-up after the merge carries a stored size or a deliberate null.
  How: when N44's visitor→subscriber slot first reads a new 7-day sign-up, read `select created_at, company_size, pw_status from newsletter_signups order by created_at desc limit 5` (no email printed).
  Status: pending
