# Gates — fenlon11/pmOS#3442

- [x] G1: The repo suite passes, including the new `decisionContext` test (no title, no closed-set word from a title in the context) and the unchanged `merge-approved` tests
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3442; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=361c9f25ded4885fb07d0e7bd70822ec52d5245035170e71c6a1a112b0ea5369; output-bytes=117
- [x] G2: (manual; verifier: loop-review on the mini, Test plan step 2) `classifyDecision` over the PR #73 question plus the new context built from its four real titles returns `delegated`. Evidence: the pasted command output
  EVIDENCE: builder 2026-12-04 07:03Z — classifyDecision(PR #73 question + decisionContext from its 4 real titles read from the PR head) → {"class":"delegated","reason":"outside the foundation §2.4 closed set"}; same context with the titles appended → {"class":"money","reason":"mentions \"renew\""}
- [x] G3: (manual; verifier: loop-review on the mini, Test plan step 3) row 53ebb009 reads `decision_class` = `delegated` with the new context, stamped by `decision-classify.mjs --apply` (its output line quoted), or the builder's note that PR #73 had already closed. Evidence: the `pm.js decisions list` JSON for the row
  EVIDENCE: builder 2026-12-04 07:03Z — context set to the new decisionContext output + decision_class null (guarded on class=money, unanswered); `decision-classify.mjs` dry run printed `53ebb009  delegated  outside the foundation §2.4 closed set`; `--apply` printed `decision-classify: 1 unclassified row(s) older than 1h, 1 stamped`; pm.js decisions list → "decision_class":"delegated","answered":false; pm_decision_log "classified 53ebb009 as delegated" at 2026-12-04 07:03:29Z

## Post-merge checks
- PM1: the next weekly news run (Mon 2026-12-07 or its Tue retry) files its "Merge PM AI-news PR #N" row with no article title in `context`, and the row is classed `delegated`.
  How: `node ~/pmOS/projects/persistent-momentum-system/pm.js decisions list --since 3d --match "Merge PM AI-news" --json` → newest row `decision_class` = `delegated`, `context` holds no title from the PR.
  Status: pending
- PM2: PR #73 merges through `merge-approved.mjs` after the operator pass answers row 53ebb009 `merge` (not by hand).
  How: `gh pr view 73 -R fenlon11/persistent-momentum-website --json state,mergedAt` → `MERGED`; `agents/logs/pm-news-drafts.stdout.log` shows the merge-approved line for PR #73.
  Status: pending
