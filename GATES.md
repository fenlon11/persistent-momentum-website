# Gates — fenlon11/pmOS#3723

- [x] G1: The repo suite passes, including the new page-view cases
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3723; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=99ba270d941a066d1bb41472cdc73747f71f179299747aca1f72c99b68511985; output-bytes=117
- [x] G2: The site builds
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3723; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=9702aeffced8f8049eda0f560759abf3300226b662792bea5fb7a2ac5e29c27d; output-bytes=118
- [ ] G3: On the branch preview, `/` sends one `/api/pv` beacon and a non-existent path sends none; the 404 page renders as before at 375x812 and 1440x900 (manual gate; screenshot paths + request log as evidence)
  EVIDENCE: pending
- [ ] G4: The new `bump_site_page_view`, run against 1,000 seeded rows + `/other` in a rolled-back transaction, adds to `/other` without the advisory lock, and under the cap still inserts a new path row (manual gate; SQL + output as evidence)
  EVIDENCE: pending

## Post-merge checks
- PM1: The migration is applied to the site's Supabase project and `pg_get_functiondef('public.bump_site_page_view(text,boolean)'::regprocedure)` shows the `/other` short-circuit.
  How: run the read-only function-definition query on klrr and quote the line.
  Status: pending
- PM2: Live counting still works: a visit to https://persistentmomentum.com/ raises today's `/` views; a visit to https://persistentmomentum.com/no-such-page-<random> adds no row.
  How: Playwright the two URLs, then read today's rows in `site_page_views_daily`; then close fenlon11/pmOS#3721 with the merge link.
  Status: pending
