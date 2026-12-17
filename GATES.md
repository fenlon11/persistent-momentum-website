# Gates — fenlon11/pmOS#3987

- [x] G1: The repo suite passes, including the new device-token cases
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3987; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=935b67fea01425e60075790f4dbab5d0669e505387a31abbae675a0a336f1ba6; output-bytes=117
- [ ] G2: Reviewer confirms criteria 2, 3 and 4 on the preview deploy with the request/response output, seeded rows removed afterwards (manual gate)
  EVIDENCE: pending

## Post-merge checks
- PM1: fenlon11/pmOS#3986 no longer reproduces on main.
  How: on production, one correct-PIN login returns a `Set-Cookie: dashboard_device=…; Max-Age=7776000`; one wrong-PIN POST without the cookie returns 401 (not 503) while under the ceiling; then close fenlon11/pmOS#3986 with the merge link.
  Status: pending
