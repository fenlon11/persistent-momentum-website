# Gates — fenlon11/pmOS#3817

- [x] G1: The site builds (theme audit included)
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3817; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=53ed887d4b48dd8a009038d422fe03886eb4e6b1e419e5a23bd8d619296ea759; output-bytes=118
- [x] G2: The repo suite passes, including stage parsing, null → `new`, and a list line with no email, name or message
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3817; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=af72341a4c66d52878ee5416a1ab4bb07d83022f3f8bb4abf2f8df0ee7e1ee70; output-bytes=117
- [x] G3: (manual; verifier: loop-review, read-write SQL through the pmOS Supabase MCP) the migration is applied, an out-of-set stage is rejected, the CLI sets `call_booked` on a single test row and refuses an ambiguous prefix, and a production `/consulting` submit still saves a row; all test rows are deleted. Evidence: the SQL reads and CLI output in the PR body
  EVIDENCE: loop-review lane 2, 2026-12-12 ~20:14Z. Migration landed alone (site PR #91, squash 1405ecd) → `apply-migrations.mjs --files 20261212200000_contact_submissions_stage.sql` → `APPLIED klrrjnzpkvdlfucjrasy` / `OK … 1 migration(s) applied and verified.` information_schema: `stage` + `stage_changed_at`, both nullable, no default. Two test rows (aaaa3817-…01/…02): `--list` → both `new`; `aaaa won` → `2 inquiries start with aaaa; … nothing changed` exit 1; `ffff9 won` → `no inquiry id starts with ffff9; nothing changed` exit 1; `<…01> call_booked` → `call_booked  2026-12-12T20:14:19.891+00:00` exit 0, read back …01=call_booked, …02 still null; `update … set stage='maybe'` → `23514 violates check constraint "contact_submissions_stage_check"`. Production POST https://persistentmomentum.com/api/consulting → HTTP 200, row 25d1af1b source=consulting referrer=direct stage=null. All 3 test rows deleted by id.

## Post-merge checks
- PM1: the first real inquiry gets a stage.
  How: when N26's `PM inquiries` slot first reads ≥ 1, run `node scripts/inquiry-stage.mjs --list` and confirm the row shows `new`.
  Status: pending
