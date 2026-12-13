# Gates — fenlon11/pmOS#3839

- [x] G1: The repo suite passes, including the three new regression tests
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3839; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=224eb4412e9309ca34e5f38a74d81877d4776bd1c684c483d9265d0adf3e0dd6; output-bytes=117
- [x] G2: The Next build passes with the beacon change
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3839; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=baf9aef6fb7eff99d954404f8d7313e34ae8a18fcc94f9b13178d479cceff374; output-bytes=118
- [x] G3: Reviewer runs the three new tests against `origin/main`'s `lib/page-views.ts` and confirms they fail there, then pass on the branch (manual gate)
  EVIDENCE: reviewer lane 2, 2026-12-13: scratch /tmp/g3-3839.9kl0 = branch lib/page-views.test.ts + `git show origin/main:lib/page-views.ts` (ac2ff5e) with a stub `shouldDeferForPrerender` returning false; `node --test` -> pass 18 / fail 3, the 3 failures exactly the new #3839 tests (non-browser UA counted; 'not json' logged 'page view may not be counted:'; shouldDeferForPrerender(true) false). Same test file with branch lib/page-views.ts (372ff32) -> pass 21 / fail 0.

## Post-merge checks
- PM1: On production, a header-less `curl -A 'curl/8.5.0' -X POST https://persistentmomentum.com/api/pv -H 'content-type: text/plain' --data '{"path":"/pv-probe-3838"}'` returns 204 and adds no `/pv-probe-3838` row in the day's page-view table; a page load of `/` in Playwright still adds one view; a `--data 'not json'` POST leaves no error-level `page view may not be counted` line in the Vercel logs.
  How: run the two curls and one Playwright load, then read the page-view rows for today in the pmOS platform DB and the Vercel runtime logs for `/api/pv`; then close fenlon11/pmOS#3838 with the merge link.
  Status: pending
