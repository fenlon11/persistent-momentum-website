# Gates — fenlon11/pmOS#4450

- [x] G1: The site builds
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-4450; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=b58bade1b1967a7c1fd890279d7ce121157226e8bfd2a2a517b0ef5df0f4fe9a; output-bytes=118
- [x] G2: The repo suite passes
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-4450; path=5159011c6eca/6 entries; EXPECT=matched; output-sha256=d516613feebfe98bdc6fcccbc309dad4815373d0b990766984373888ef3743b4; output-bytes=117

## Post-merge checks
- PM1: the account becomes a verified owner.
  How: the pmOS slice fenlon11/pmOS#4451 (DEPENDS_ON this issue) runs the verify call; read `GET https://www.googleapis.com/webmasters/v3/sites` as the account and expect `https://persistentmomentum.com/` with `permissionLevel: siteOwner`.
  Status: pending
- PM2: (spec G3, moved: observable only after deploy) The live home page serves the token.
  How: `node ~/pmOS/scripts/pmos-loop/checks/http.mjs --url=https://persistentmomentum.com/ --expect-status=200 --marker=3XA0qGn5DXkaBK7mdc8LxNCN9FbTSwy2UPI0b7GoawA` → 200 with the marker.
  Status: pending
- PM3: (spec G4, moved: observable only after deploy; verifier loop-review) One live `/news/` page and `/newsletter` each carry exactly one `google-site-verification` tag with that content, and their `<head>` is otherwise unchanged.
  How: `curl -s https://persistentmomentum.com/newsletter | grep -o '<meta name="google-site-verification"[^>]*>'` (and one `/news/` URL) → exactly one tag each; quote output in the PR body.
  Status: pending
