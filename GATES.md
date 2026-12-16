# Gates — fenlon11/pmOS#3973

- [x] G1: The repo suite passes, including the new pin-guard cases
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3973; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=216f96afd3d3fa827a40c8a056c082633e050aa3035a64a086bbc3356865498e; output-bytes=117
- [x] G2: Reviewer confirms criterion 2 (51st key gets 503 + Retry-After at the global ceiling) and criterion 6 (function EXECUTE limited to service_role) with the command output (manual gate)
  EVIDENCE: reviewer 2026-12-16, own scratch db rvc3973 (Postgres 17, Supabase-style default EXECUTE grants to anon/authenticated/service_role, both migrations applied) behind a PostgREST stand-in, `next start -p 3983` on a branch build with VERCEL_ENV=production. C6: `anon=false authenticated=false service_role=true acl={postgres=X/postgres,service_role=X/postgres} secdef=false config=search_path=""`; anon call -> `ERROR: permission denied for function dashboard_pin_recent_failures_all`. C2: 49 seeded distinct keys + wrong PIN from new key -> `401 Invalid PIN`; 50 seeded distinct keys + wrong PIN from 51st key -> `503 retry-after: 900 {"success":false,"error":"Login is paused. Try again later."}`; correct PIN from 52nd key -> same 503 (compare not reached); server log `dashboard PIN global failure ceiling reached 50`; afterwards rows=50 nonseed=0 (paused attempts took back their rows). Re-checked by review lane 1 2026-12-16 14:2xZ on fresh scratch db rvl1_3973 (both migrations, default EXECUTE grants): `f|f|t|false search_path=""`; anon -> `permission denied for function dashboard_pin_recent_failures_all`; 44 single keys + 20 rows one key + 30 stale -> `49`.

## Post-merge checks
- PM1: fenlon11/pmOS#3965 no longer reproduces on main.
  How: on production, `select count(*) from pg_proc where proname = 'dashboard_pin_recent_failures_all'` returns 1; one wrong-PIN POST to https://persistentmomentum.com/api/auth/pin returns 401 (not 503) while under the ceiling; then close fenlon11/pmOS#3965 with the merge link, naming fenlon11/pmOS#3972 for the session part.
  Status: pending
