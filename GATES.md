# Gates — fenlon11/pmOS#3510

- [x] G1: The site builds (theme audit included) with the new guide
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=build
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3510; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=14141572c06b6956124d7cac484312cafef1bb05270ab58d9776b6f1ebb8dde7; output-bytes=118
- [x] G2: The repo suite passes, including the case-study assertions (frontmatter valid, `reviewedBy: pm-editor`, one body link to `/consulting`, no must-not-appear term)
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3510; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=3c6ea9758beb5a35f249084d59d3ebaacba818ad431137415ce88261ef435a2b; output-bytes=117
- [x] G3: (manual; verifier: loop-review, local `npm run start` + Playwright on the mini) every number and date in the body matches the live sitemap or a listed public source on the review day, the page reads as PM's own story with no PW, Rabbit Golf, client, HubSpot, internal system name, price or result claim, and the CTA lands on `/consulting` at 375×812 and 1440×900. Evidence: the sitemap command and output plus the screenshot paths in the PR body
  EVIDENCE: reviewer 2026-12-08 ~13:50 ET: `curl -s https://persistentmomentum.com/sitemap.xml` → 17 /news/+/guides/ URLs; lastmod ISO weeks W45 1 (11-02), W46 1 (11-09), W47 4 (11-17), W48 4 (11-25), W49 4 (12-04) = body's 17 / five consecutive weeks from Nov 2 / three 4-page weeks on Nov 17, 25, Dec 4; /editorial-policy text matches the six steps, agent/person split, Elle (AI) byline and closing line; /corrections reads "No corrections yet."; rendered <article> has no PW/RG/HubSpot/pmOS/GitHub/$/price/forbidden term; `next start -p 3511` + Playwright: guide 200, body CTA count 1, click → /consulting at 375 and 1440, /guides card 1, local sitemap lists it 1; screenshots scripts/verify/screenshots/pmOS-3510-{guide-top,guide-cta,guides-index}-{375,1440}.png

## Post-merge checks
- PM1: the case study is live and listed.
  How: `curl -s -o /dev/null -w "%{http_code}" https://persistentmomentum.com/guides/<slug>` → `200`; `curl -s https://persistentmomentum.com/sitemap.xml | grep -c "/guides/<slug>"` → `1`; `curl -s https://persistentmomentum.com/guides/<slug> | grep -o 'href="/consulting"' | wc -l` → at least `1`.
  Status: pending
- PM2: search engines are told.
  How: the IndexNow ping line for `/guides/<slug>` in the site's post-merge ping log, or a manual IndexNow submit of that one URL if no ping ran within 24 h of the merge.
  Status: pending
