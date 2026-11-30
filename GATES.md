# Gates — fenlon11/pmOS#3280

- [x] G1: The repo suite passes, including the four new news-sitemap cases
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3280; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=ce860562cd41bcd8ec82dbfa99b2d38ab4cc88e5982bee075ffc59ddd324bb4e; output-bytes=117
- [ ] G2: (manual; verifier: loop-review, curl of the PR's Vercel preview) the preview's `/news-sitemap.xml` has at least one `<url>`, and any entry older than 48 h has no `news:news` element. Evidence: curl output pasted in the PR
  EVIDENCE: pending

## Post-merge checks
- PM1: live news sitemap is never empty.
  How: `curl -s https://persistentmomentum.com/news-sitemap.xml | grep -c '<loc>'` ≥ 1 on a day with no article in the last 48 h.
  Status: pending
- PM2: Search Console reads `news-sitemap.xml` as Success.
  How: the next read-only Search Console read (browser-lane row, as `f4849f86`) shows `news-sitemap.xml` status Success with ≥ 1 discovered URL after Google's next fetch of the file.
  Status: pending
