# Gates — fenlon11/pmOS#3423

- [x] G1: The site builds (theme audit included) with the new page
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3423; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=3ef29965c5f7a15d8c2c83bc6dc183b95e44e987deaed746d99a72ab84278c17; output-bytes=118
- [x] G2: The repo suite passes, including `lib/self-audit.test.ts` (20 questions, scorer cases, rendered HTML with `/consulting` link and no pricing or forbidden terms)
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3423; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=cf10b394fc4a3f6c77309e2e7635d527216be182a95b1542594c0a6a6b270a78; output-bytes=117
- [x] G3: (manual; verifier: loop-review, local `npm run start` + Playwright on the mini) at 375×812 and 1440×900 a full run shows score, band and top three jobs with the `/consulting` CTA, no request leaves the page after load, and the copy has no forbidden brand term, price, benchmark or result claim. Evidence: the four screenshot paths and the network log in the PR body
  EVIDENCE: builder run 2026-12-03, `next start` + scripts/verify/capture-pmos3423.mjs: 375x812 and 1440x900 both show 20 fieldsets, "30 out of 60", band "A steady share of your week runs by hand", top three Quote follow-up / Collections / Status updates, CTA "Bring your score to a 20-minute intro call" href=/consulting, no horizontal overflow. Requests after load: footer logo image (static) at both sizes, plus at 1440 one Next RSC prefetch of /privacy from the site-wide footer Link; none carry answers, no request fired by answering. Screenshots ~/pmOS/scripts/verify/pmos3423/{first,result}-{375,1440}.png. Reviewer re-runs.

## Post-merge checks
- PM1: the live page and sitemap entry exist.
  How: `curl -s https://persistentmomentum.com/self-audit | grep -o '<h1[^>]*>[^<]*' | head -1` shows "Where Your Week Goes", and `curl -s https://persistentmomentum.com/sitemap.xml | grep -c '/self-audit'` returns 1.
  Status: pending
