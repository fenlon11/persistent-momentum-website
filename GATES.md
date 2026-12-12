# GATES — fenlon11/pmOS#3803

- [x] G1: The repo suite passes, including the new history-entry and `from`-strip tests
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3803; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=b92cfb973d07f57ca091f48fa9a13ca7e9e033ff53f1f4e838d194b38df6c699; output-bytes=117
- [x] G2: Production build succeeds
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3803; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=68086919bcba08494e618f9f5ff8219055aec68df0fbb60cd97245d37c8a2ed5; output-bytes=118
- [ ] G3: Reviewer confirms the CLAUDE.md "Two Supabase projects" section matches `lib/supabase.ts` and the env names it reads (manual gate)
  EVIDENCE: pending

## Post-merge checks
- PM1: On production, open `/consulting?from=self-audit`; the address bar drops `from` after load and a consulting submit still records `self-audit` (a test inquiry, deleted after).
  How: Playwright against https://persistentmomentum.com/consulting?from=self-audit, read `location.search` after load; submit a test inquiry, read the row's `referrer` on klrr, delete the test row.
  Status: pending
- PM2: Comment on fenlon11/pmOS#3800 that items 2, 3, 5 and 6 shipped with the merge link; leave it open for item 1 (newsletter tagging).
  How: `gh issue comment 3800 -R fenlon11/pmOS`.
  Status: pending
