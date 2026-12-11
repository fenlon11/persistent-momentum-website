# Gates — fenlon11/pmOS#3655

- [x] G1: The site builds (theme audit included)
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3655; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=a7e7ae394595d7c87d299b27362f7059e123e3ba88e40c2da2ec58864c6d6ad8; output-bytes=118
- [x] G2: The repo suite passes, including `resolveReferrer`, the saved `referrer`, `source` still `'consulting'`, and the unchanged HubSpot payload
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3655; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=57828498d361b8f363b85808628509b6949fee17550b18866835ed4521b8ae6a; output-bytes=117
- [x] G3: (manual; verifier: loop-review) the migration is applied to the pmOS Supabase project and three local test submissions wrote `self-audit`, `direct` and `article` with `source = 'consulting'`; test rows deleted. Evidence: the SQL reads in the PR body
  EVIDENCE: manual, build lane 2026-12-11 05:11Z on merged head: column applied by review round 1 (APPLIED klrrjnzpkvdlfucjrasy: 20261209000000_contact_submissions_referrer.sql); `next start -p 3655` with klrr env, Playwright submits from /consulting?from=self-audit, /consulting, and /news/openai-chatgpt-dots-plus-salesforce → nav Consulting opened on the Tailscale address (all 200); klrr read `select id, source, referrer ... where email like 'g3-pmos3655-%'` → consulting|self-audit (4e1ea7ab), consulting|direct (da79975e), consulting|article (f8a6f526); `delete ... where id in (...) returning id` returned all 3 ids. Verifier loop-review re-checks.


## Post-merge checks
- PM1: the column exists in prod.
  How: `select column_name from information_schema.columns where table_name='contact_submissions' and column_name='referrer'` on the pmOS Supabase project returns `referrer`.
  Status: pending
- PM2: a live inquiry carries its origin.
  How: submit one test inquiry on production from `https://persistentmomentum.com/consulting?from=self-audit` with an internal test address, then `select source, referrer from contact_submissions order by created_at desc limit 1` → `consulting | self-audit`.
  Status: pending
