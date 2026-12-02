# Gates — fenlon11/pmOS#3332

- [x] G1: The repo suite passes, including the new regression test
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/repo.mjs --dir=. --task=test
  EXPECT: REPO CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3332; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=af37ba63d2d78020219d8a61fb840e5cd81883b9f4382add6968792897b31df5; output-bytes=117
- [x] G2: The live news LaunchAgent is still loaded
  CHECK: node ~/pmOS/scripts/pmos-loop/checks/launchagent.mjs --label=com.pmos.pm-news-drafts --expect=loaded
  EXPECT: LAUNCHAGENT CHECK PASS
  EVIDENCE: exit=0; shell=/bin/sh; cwd=/Users/macminipro/pmOS/.claude/worktrees/pmOS-3332; path=1d6c009ae5f2/5 entries; EXPECT=matched; output-sha256=159c02765aaea49788cb36fe34ab74491f942e12baf41596ee477b84679462e0; output-bytes=84

## Post-merge checks
- PM1: fenlon11/pmOS#3330 no longer reproduces on main.
  How: `git -C ~/pmOS/projects/persistent-momentum/persistent-momentum-website ls-tree origin/main scripts/news/com.pmos.pm-news-drafts.plist` prints nothing and `git show origin/main:scripts/news/run.sh | grep -n infra/launchd` prints the install line; then close fenlon11/pmOS#3330 with the merge link.
  Status: pending
