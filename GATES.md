# Gates — fenlon11/pmOS#3368

- [x] G1: The site builds (theme audit included) with the new copy
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3368; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=3d0635c3252d972f82c7501ed7acce6c650c6ab37c39d33e10732a4609a1318c; output-bytes=118
- [x] G2: The repo suite passes, including the extended `/consulting` rendered-text test (outcome `<h1>` before "Business systems", no pricing terms)
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3368; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=4c719ddcae0e5fd1aa7a187536fef18d67962e0d8b35a190dc1fa911065b6d89; output-bytes=117
- [x] G3: (manual; verifier: loop-review, local `npm run start` + Playwright on the mini) at 375×812 and 1440×900 the hero shows the outcome headline, the rest of the page follows in its old order, and the copy has no forbidden brand term, price, client, testimonial or result. Evidence: the four screenshot paths in the PR body
  EVIDENCE: reviewer re-check 2026-12-03 13:2x (loop-review lane 2), `next start -p 3471` + Playwright: ~/pmOS/scripts/verify/screenshots/pmOS-3368-{375,1440}-{first,full}.png viewed; h1 count 1, innerText order hero<Business systems<AI systems<How an engagement works<Tell us what you need (375: 12,270,484,706,1073; 1440: 77,335,549,771,1138); no horizontal overflow; form present; rendered-text grep for forbidden brand terms/$/pricing/per hour/starting at/testimonial: none. Chat-widget popup over first card at 375 is the pre-existing site-wide widget, outside this diff.

## Post-merge checks
- PM1: the live page leads with the outcome.
  How: `curl -s https://persistentmomentum.com/consulting | grep -o '<h1[^>]*>[^<]*' | head -1` names follow-up, pipeline and reporting.
  Status: pending
