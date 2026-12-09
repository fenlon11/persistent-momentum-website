# Gates — fenlon11/pmOS#3656

- [x] G1: The site builds (theme audit included)
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3656; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=79230d93accdb5e490d53f8236c93481d2c9619fe10a05a2a0054d5bf8e73455; output-bytes=118
- [x] G2: The repo suite passes, including the audit schema, saved columns and unchanged HubSpot payload
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3656; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=3bc7f0786292140420c9ed78ac77c8c74c0428ebced146bfd3fc60994648c202; output-bytes=117
- [x] G3: (manual; verifier: loop-review, local `npm run start` + Playwright) at 375×812 and 1440×900 the box shows the audit's score, band and three jobs; a submit stores them, "Remove" stores none, a fresh visit shows no box; migration applied; test rows deleted. Evidence: screenshots and SQL reads in the PR body
  EVIDENCE: reviewer r2 2026-12-09 05:32Z, local next start -p 3657 on 5ef0c69 wired to klrr (HubSpot off by liveFormGuid, Resend unset), scripts/verify/review-pmos3656-g3.mjs: migration applied via site PR #81 + apply-migrations.mjs (APPLIED klrrjnzpkvdlfucjrasy: 20261209050000_contact_submissions_audit.sql; information_schema 3 rows audit_band text, audit_score integer, audit_top_three ARRAY, all nullable). At 375 and 1440 the box shows '30 out of 60: A steady share of your week runs by hand / Top three jobs: Lead follow-up, Scheduling, Weekly reporting', matching the audit page. Rows read: with-375 and with-1440 = 30/steady/{Lead follow-up,Scheduling,Weekly reporting}; removed-375 and removed-1440 = null/null/null; fresh visit box count=0 at both sizes. 4 test rows deleted by id (returning 4 ids). Screenshots scripts/verify/screenshots/pmOS-3656-r2-{audit,box,fresh}-{375,1440}.png

## Post-merge checks
- PM1: the columns exist in prod.
  How: `select column_name from information_schema.columns where table_name='contact_submissions' and column_name like 'audit_%'` on the pmOS Supabase project returns 3 rows.
  Status: pending
- PM2: the live flow carries the score.
  How: the reviewer completes `/self-audit` on the production site, presses the button, confirms the box with Playwright, submits with an internal test address, reads `select audit_score, audit_band, audit_top_three from contact_submissions order by created_at desc limit 1`, and deletes that row by id.
  Status: pending
