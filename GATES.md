# Gates — fenlon11/pmOS#4029

- [x] G1: The site builds (theme audit included)
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-4029; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=232cd5f0c9261f97eab710fd452a19597b79a6461f25615c5c6efbed6be02dc9; output-bytes=118
- [x] G2: The repo suite passes, including the new copy cases and the unchanged newsletter and consulting tests
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-4029; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=789ec09c39be10a2090c57a762ffc9a23d0c2b620ff1f5edbb9d07967ad5070c; output-bytes=117
- [x] G3: Reviewer (manual; verifier: loop-review) Playwright with a stubbed `/api/newsletter` shows, on `/newsletter`, an article, the home hero and the footer, the unchanged message plus exactly one `/self-audit` link after success and none after a 400; screenshots at 375×812 and 1440×900 for light and dark tone. Evidence: the assertion output and screenshot paths in the PR body
  EVIDENCE: loop-review 2026-12-19 reran `node ~/pmOS/scripts/verify/capture-pmos4029.mjs http://localhost:3471 /news/openai-gpt-6-3-astra ~/pmOS/scripts/verify/screenshots/pmOS-4029` against `next start` of 65d7259 with /api/newsletter stubbed via page.route: ALL PASS, 20/20 (5 slots x 2 viewports x {200, 400}); after 200 status text unchanged, +1 /self-audit link, 0 inside status; after 400 +0. Screenshots viewed: scripts/verify/screenshots/pmOS-4029/{newsletter,hero}-{375x812,1440x900}.png, readable, no overlap.
- [x] G4: Reviewer (manual; verifier: loop-review) After the deploy, the static `/self-audit` link count on production `/newsletter` matches the pre-deploy count (curl output quoted in the PR body)
  EVIDENCE: loop-review 2026-12-19 pre-merge: prod `curl -s https://persistentmomentum.com/newsletter | grep -o 'href="/self-audit"' | wc -l` = 1; same count on local next start of the branch = 1 (link is client-only). Post-deploy prod count is re-read in the review close-out (step 6a) and quoted in the done comment.

## Post-merge checks
- PM1: a real reader uses the link.
  How: once `newsletter_signups` has a new non-test row after the merge, read `select count(*) from contact_submissions where referrer = 'self-audit' and created_at > '<merge date>'` (no email printed); record the count, any value including 0 is a valid reading at 30 days.
  Status: pending
