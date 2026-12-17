# Gates — fenlon11/pmOS#3987

- [x] G1: The repo suite passes, including the new device-token cases
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3987; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=935b67fea01425e60075790f4dbab5d0669e505387a31abbae675a0a336f1ba6; output-bytes=117
- [x] G2: Reviewer confirms criteria 2, 3 and 4 on the preview deploy with the request/response output, seeded rows removed afterwards (manual gate)
  EVIDENCE: review lane 2, 2026-12-17, PR head 5d37185 built and served by `next start` (agent loop/** branches get no Vercel preview) against the site's Supabase klrr, scratch PIN; log ~/pmOS/scripts/verify/pmOS-3987-g2.log. C4: correct PIN → 200, Set-Cookie dashboard_device Max-Age=7776000; Secure; HttpOnly; SameSite=strict. Seeded 50 rows (recent_failures_all 0 → 50). C2: device cookie + correct PIN → 200 + dashboard_session set; no cookie + correct PIN → 503 Retry-After 900. C3: device cookie + wrong PIN x6 → 401 x5 then 429 Retry-After 900. Cleanup: rows left for seed+test keys 0, recent_failures_all back to 0.

## Post-merge checks
- PM1: fenlon11/pmOS#3986 no longer reproduces on main.
  How: on production, one correct-PIN login returns a `Set-Cookie: dashboard_device=…; Max-Age=7776000`; one wrong-PIN POST without the cookie returns 401 (not 503) while under the ceiling; then close fenlon11/pmOS#3986 with the merge link.
  Status: pending
