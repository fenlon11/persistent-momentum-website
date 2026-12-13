# Gates — fenlon11/pmOS#3861

- [x] G1: The repo suite passes, including the new regression tests (a)–(d)
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3861; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=3f413cb391801cae118fa2bccb98cf6660aa099def4d61f8287c8418b97892d1; output-bytes=117
- [x] G2: Reviewer runs Acceptance 1–3 with Playwright on the branch (local `next dev` or preview), `/api/consulting` aborted, and posts `location.search` and each intercepted body (manual gate)
  EVIDENCE: review loop 2026-12-13, `next start -p 3961` on 2199d8b build, script ~/pmOS/scratchpad/pmOS-3861-review/acc.mjs, /api/consulting aborted, 1440x900 + 375x812 both identical: A1 (load ?from=self-audit → /about → Back) search="" body.from="self-audit" state.pmTag="self-audit" Next keys kept; A2 (direct) search="" body.from="self-audit"; A3 (no from) search="" body.from=null. Screenshots scripts/verify/screenshots/pmOS-3861-*.png

## Post-merge checks
- PM1: fenlon11/pmOS#3860 no longer reproduces on production.
  How: Playwright against https://persistentmomentum.com/consulting?from=self-audit with `/api/consulting` routed to abort: client-nav to /about, Back, submit; the intercepted body has `from: "self-audit"`. Then close fenlon11/pmOS#3860 with the merge link.
  Status: pending
