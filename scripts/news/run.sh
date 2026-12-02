#!/usr/bin/env bash
# Weekly AI news pipeline (fenlon11/pmOS#686), fired by LaunchAgent com.pmos.pm-news-drafts Mon–Thu
# 07:00 (the mini's local time, America/New_York). The first run of the week to open a draft PR wins;
# later runs exit 0 at the guard below, so a failed Monday is retried Tuesday (fenlon11/pmOS#1625).
# The schedule may also include late-week (Fri–Sun) runs: those only fact-check and merge this week's
# PR and never open or redraft one, since a late draft cannot finish its stages inside the week
# (fenlon11/pmOS#3258).
# launchd runs this file straight from origin/$PM_NEWS_REF (see ~/pmOS/infra/launchd/com.pmos.pm-news-drafts.plist), so the
# code is always the merged version and the repo's main checkout is never touched.
#
# Steps: IndexNow ping for last week's merged articles -> scripts/seo/gsc-report.mjs (read-only Search
# Console index report; skipped without GSC_SERVICE_ACCOUNT_FILE) -> collect.py -> draft.mjs (opens a
# draft PR, never merges); a later run that week -> factcheck.mjs (readies the PR, files the merge decision).
# When the fact-check keeps no article it closes the PR with a pm-news-redraft comment, writes the dropped
# titles to $PM_NEWS_STATE/avoid-<monday>.txt and exits 3; this run then drafts again (IndexNow, gsc-report,
# collect, draft.mjs --avoid) instead of stopping, so the week still gets an article (fenlon11/pmOS#2622).
# A human approves the article by merging its PR or by answering its merge decision "merge"; a later
# run that week then executes that answer -> merge-approved.mjs (merges only on "merge", then reads the
# article back from the live site; fenlon11/pmOS#2210) -> IndexNow ping for the just-merged articles, so
# they reach the IndexNow engines at merge time, not at next week's draft run (fenlon11/pmOS#2985). A
# merge check that does not merge finds nothing new to ping; a URL not live (merge-approved.mjs exit 1)
# stops the run before the ping, and the next run retries it.
# Runs in a throwaway worktree. State (seen.json, items, IndexNow baseline, gsc-report-*.json) lives in $PM_NEWS_STATE.
# Exits non-zero when the collector loses 3+ tier-1 sources or no draft passes.
#
# Install:  cp ~/pmOS/infra/launchd/com.pmos.pm-news-drafts.plist ~/Library/LaunchAgents/
#           launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.pmos.pm-news-drafts.plist
# Run now:  launchctl kickstart gui/$(id -u)/com.pmos.pm-news-drafts
set -euo pipefail

REPO="${PM_NEWS_REPO:-$HOME/pmOS/projects/persistent-momentum/persistent-momentum-website}"
REF="${PM_NEWS_REF:-main}"
STATE="${PM_NEWS_STATE:-$HOME/.pmos/pm-news}"

# Headless Claude runs on the Max OAuth token, never an API key (pmOS auth pin).
unset ANTHROPIC_API_KEY
if [[ -z "${CLAUDE_CODE_OAUTH_TOKEN:-}" && -f "$HOME/.pmos/claude-oauth-token" ]]; then
  CLAUDE_CODE_OAUTH_TOKEN="$(tr -d '[:space:]' < "$HOME/.pmos/claude-oauth-token")"
  export CLAUDE_CODE_OAUTH_TOKEN
fi

echo "[pm-news-drafts] $(date '+%Y-%m-%d %H:%M:%S %Z') start, ref origin/$REF"

# One draft PR per week: skip when a content/ai-news-* PR (any state) was opened since this week's
# Monday 00:00 local, which on Mon–Thu is always inside the last 6 days. A rolling 6-day window would
# instead let a Thursday success skip the next Mon–Wed and pin the week to Thursday, with no retry left.
# A gh failure stops the run (set -e) rather than risk a second PR; the next weekday retries.
# When that PR is open, still a draft and has no fact-check marker comment, the run fact-checks it
# instead (factcheck.mjs, fenlon11/pmOS#2017); the Mon–Thu schedule gives that stage its retries.
# When it is open, ready and carries the marker, the run checks its merge decision (merge-approved.mjs).
# When it is CLOSED (not merged) and carries a pm-news-redraft comment from fenlon11, the fact-check closed it
# for a redraft that did not finish (e.g. the draft step failed), so the run drafts again. A closed PR
# without that marker was closed by a human on purpose: skip.
# PM_NEWS_DECIDE_ONLY=1 prints the decision and exits before any write (tests use it).
SINCE="$(date -u -r "$(date -v-mon -v0H -v0M -v0S +%s)" '+%Y-%m-%dT%H:%M:%SZ')"
RECENT="$(gh pr list --repo fenlon11/persistent-momentum-website --state all --limit 100 --json number,headRefName,createdAt,state,isDraft \
  --jq "[.[] | select((.headRefName | startswith(\"content/ai-news-\")) and .createdAt >= \"$SINCE\")] | .[0] // empty | \"\\(.headRefName) \\(.number) \\(.state) \\(.isDraft)\"")"
FACTCHECK_PR=""
MERGE_PR=""
REDRAFT_PR=""
if [[ -n "$RECENT" ]]; then
  read -r RECENT_REF RECENT_PR RECENT_STATE RECENT_DRAFT <<< "$RECENT"
  MARKERS=0
  REDRAFT_MARKERS=0
  if [[ "$RECENT_STATE" == "OPEN" ]]; then
    MARKERS="$(gh pr view "$RECENT_PR" --repo fenlon11/persistent-momentum-website --json comments \
      --jq '[.comments[] | select(.author.login == "fenlon11") | .body | select(contains("<!-- pm-news-factcheck "))] | length')"
  elif [[ "$RECENT_STATE" == "CLOSED" ]]; then
    REDRAFT_MARKERS="$(gh pr view "$RECENT_PR" --repo fenlon11/persistent-momentum-website --json comments \
      --jq '[.comments[] | select(.author.login == "fenlon11") | .body | select(contains("<!-- pm-news-redraft "))] | length')"
  fi
  if [[ "$RECENT_STATE" == "CLOSED" && "$REDRAFT_MARKERS" != "0" ]]; then
    REDRAFT_PR="$RECENT_PR"
    echo "[pm-news-drafts] this week's PR #$RECENT_PR ($RECENT_REF) was closed for a redraft; drafting again"
  elif [[ "$RECENT_STATE" == "OPEN" && "$RECENT_DRAFT" == "true" && "$MARKERS" == "0" ]]; then
    FACTCHECK_PR="$RECENT_PR"
    echo "[pm-news-drafts] already drafted this week ($RECENT_REF, PR #$RECENT_PR, draft, not fact-checked); fact-checking it"
  elif [[ "$RECENT_STATE" == "OPEN" && "$RECENT_DRAFT" == "false" && "$MARKERS" != "0" ]]; then
    MERGE_PR="$RECENT_PR"
    echo "[pm-news-drafts] already drafted this week ($RECENT_REF, PR #$RECENT_PR, fact-checked and ready); checking its merge decision"
  else
    echo "[pm-news-drafts] already drafted this week ($RECENT_REF, PR #$RECENT_PR opened since $SINCE); nothing to do"
    [[ -n "${PM_NEWS_DECIDE_ONLY:-}" ]] && echo "decision: skip"
    exit 0
  fi
fi
# No new draft after Thursday (fenlon11/pmOS#3258): on Fri–Sun a draft or redraft decision is a skip;
# fact-check and merge-check run on any day. PM_NEWS_WEEKDAY (1=Mon..7=Sun) lets tests set the day.
WEEKDAY="${PM_NEWS_WEEKDAY:-$(date +%u)}"
day_name() { local d=(_ Monday Tuesday Wednesday Thursday Friday Saturday Sunday); echo "${d[$WEEKDAY]}"; }
if [[ "$WEEKDAY" -ge 5 && -z "$FACTCHECK_PR" && -z "$MERGE_PR" ]]; then
  echo "[pm-news-drafts] $(day_name): no new draft after Thursday; nothing to do"
  [[ -n "${PM_NEWS_DECIDE_ONLY:-}" ]] && echo "decision: skip"
  exit 0
fi
if [[ -n "${PM_NEWS_DECIDE_ONLY:-}" ]]; then
  if [[ -n "$FACTCHECK_PR" ]]; then echo "decision: factcheck #$FACTCHECK_PR"
  elif [[ -n "$MERGE_PR" ]]; then echo "decision: merge-check #$MERGE_PR"
  elif [[ -n "$REDRAFT_PR" ]]; then echo "decision: redraft #$REDRAFT_PR"
  else echo "decision: draft"; fi
  exit 0
fi

mkdir -p "$STATE"
git -C "$REPO" fetch -q origin
WT="$(mktemp -d "${TMPDIR:-/tmp}/pm-news-code.XXXXXX")"
cleanup() { git -C "$REPO" worktree remove --force "$WT" 2>/dev/null || rm -rf "$WT"; git -C "$REPO" worktree prune; }
trap cleanup EXIT
git -C "$REPO" worktree add -q --detach "$WT" "origin/$REF"
cd "$WT"
npm ci --no-audit --no-fund --ignore-scripts --loglevel=error

if [[ -n "$FACTCHECK_PR" ]]; then
  FC_STATUS=0
  node scripts/news/factcheck.mjs --pr "$FACTCHECK_PR" --state "$STATE" || FC_STATUS=$?
  if [[ "$FC_STATUS" != "3" ]]; then
    [[ "$FC_STATUS" == "0" ]] || exit "$FC_STATUS"
    echo "[pm-news-drafts] $(date '+%Y-%m-%d %H:%M:%S %Z') done"
    exit 0
  fi
  if [[ "$WEEKDAY" -ge 5 ]]; then
    echo "[pm-news-drafts] fact-check kept nothing on PR #$FACTCHECK_PR; $(day_name): no new draft after Thursday; nothing to do"
    exit 0
  fi
  echo "[pm-news-drafts] fact-check kept nothing on PR #$FACTCHECK_PR; redrafting this week"
fi
if [[ -n "$MERGE_PR" ]]; then
  node scripts/news/merge-approved.mjs --pr "$MERGE_PR"
  node scripts/news/indexnow-since.mjs --state "$STATE" || echo "[pm-news-drafts] WARN: IndexNow ping failed; it retries next run"
  echo "[pm-news-drafts] $(date '+%Y-%m-%d %H:%M:%S %Z') done"
  exit 0
fi
node scripts/news/indexnow-since.mjs --state "$STATE" || echo "[pm-news-drafts] WARN: IndexNow ping failed; it retries next run"
node scripts/seo/gsc-report.mjs --state "$STATE" || echo "[pm-news-drafts] WARN: gsc-report failed; it retries next run"
python3 scripts/news/collect.py --out "$STATE/items"
AVOID="$STATE/avoid-$(date -v-mon '+%Y-%m-%d').txt"
if [[ -f "$AVOID" ]]; then
  node scripts/news/draft.mjs --items "$STATE/items" --avoid "$AVOID"
else
  node scripts/news/draft.mjs --items "$STATE/items"
fi
echo "[pm-news-drafts] $(date '+%Y-%m-%d %H:%M:%S %Z') done"
