# Gates — fenlon11/pmOS#3656

- [x] G1: The site builds (theme audit included)
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3656; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=17ed275a03baa33447585936eda046038a93ebe75d82df3de67e7952e647bc80; output-bytes=118
- [x] G2: The repo suite passes, including the audit schema, saved columns and unchanged HubSpot payload
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3656; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=3bc7f0786292140420c9ed78ac77c8c74c0428ebced146bfd3fc60994648c202; output-bytes=117
- [ ] G3: (manual; verifier: loop-review, local `npm run start` + Playwright) at 375×812 and 1440×900 the box shows the audit's score, band and three jobs; a submit stores them, "Remove" stores none, a fresh visit shows no box; migration applied; test rows deleted. Evidence: screenshots and SQL reads in the PR body
  EVIDENCE: pending
ABANDON: G3 reviewer-owned by the spec (verifier: loop-review). Round 2 builder re-ran the UI half locally (Playwright 375x812 + 1440x900, /api/consulting intercepted; script scripts/verify/capture-pmos3656.mjs in pmOS). Migration NOT applied by the builder (apply_migration denied headless); since round 2 handleInquiry retries the save without the audit columns, so merge order cannot lose a lead row. Reviewer applies the migration and does the DB-row half.

## Post-merge checks
- PM1: the columns exist in prod.
  How: `select column_name from information_schema.columns where table_name='contact_submissions' and column_name like 'audit_%'` on the pmOS Supabase project returns 3 rows.
  Status: pending
- PM2: the live flow carries the score.
  How: the reviewer completes `/self-audit` on the production site, presses the button, confirms the box with Playwright, submits with an internal test address, reads `select audit_score, audit_band, audit_top_three from contact_submissions order by created_at desc limit 1`, and deletes that row by id.
  Status: pending
