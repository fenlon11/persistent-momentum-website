# Gates — fenlon11/pmOS#4034

- [x] G1: The repo suite passes, including the new ceiling tests
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-4034; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=42223578e332c8da3c70b471334e7f9bfb591f50b85b181550000c7024a31af7; output-bytes=117
- [x] G2: The site builds
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-4034; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=7f970fae6acc7200140d8c95038e4b67510ec03a645bed10a10ec5717975871e; output-bytes=118
- [ ] G3: Reviewer reads the route diff and confirms a trusted device is checked against the 200 ceiling (no remaining full skip) and the untrusted path is byte-for-byte the old behaviour (manual gate)
  EVIDENCE: pending

## Post-merge checks
- PM1: production wrong-PIN POST without a device cookie still returns 401 under the ceiling.
  How: `curl -s -o /dev/null -w "%{http_code}" -X POST https://persistentmomentum.com/api/auth/pin -H 'content-type: application/json' -d '{"pin":"000000"}'` prints 401; then close fenlon11/pmOS#4031 with the merge link.
  Status: pending
