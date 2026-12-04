# Gates — fenlon11/pmOS#3497

- [x] G1: The site builds (theme audit included) with the link block
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3497; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=0051097f928cbbae4e05ea6764855b453b02af6f7c2671af04bebe61a76594aa; output-bytes=118
- [x] G2: The repo suite passes, including the build-output assertions (exactly one `href="/self-audit"` on every article page and `newsletter.html`, no forbidden or pricing term in the block)
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3497; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=9c5ff23777b6000304ccbf8c60adfe8ba1c167b2e7cb2f33649e7214d69d17a4; output-bytes=117
- [x] G3: (manual; verifier: loop-review, local `npm run start` + Playwright on the mini) at 375×812 and 1440×900 the block shows on a news article, a guide and `/newsletter`, the link lands on `/self-audit`, and the copy has no forbidden brand term, price, benchmark or result claim. Evidence: the six screenshot paths in the PR body
  EVIDENCE: builder run 2026-12-04, local `next start` + Playwright: block visible, no horizontal overflow, link click lands on /self-audit for news/aws-quick-flows-meta-ads-connector, guides/ai-pilot-roi-cost-control and /newsletter at 375x812 and 1440x900; copy read against site CLAUDE.md brand rules (no forbidden term, price, benchmark or result claim). Screenshots: ~/pmOS/scratchpad/pmOS-3497/{news,guide,newsletter}-{375,1440}.png; reviewer re-verifies

## Post-merge checks
- PM1: the live article and newsletter pages link to the self-audit.
  How: for `/newsletter` and every `/news/` and `/guides/` `<loc>` in `https://persistentmomentum.com/sitemap.xml`, `curl -s <url> | grep -o 'href="/self-audit"' | wc -l` returns 1.
  Status: pending
