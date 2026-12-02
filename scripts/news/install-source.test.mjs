// The pm-news-drafts LaunchAgent is installed from pmOS infra/launchd, not from a copy in this repo
// (fenlon11/pmOS#3332): a stale copy here carried the old schedule to anyone following run.sh.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const dir = new URL('./', import.meta.url);

test('no tracked plist copy in scripts/news', () => {
  assert.equal(existsSync(new URL('com.pmos.pm-news-drafts.plist', dir)), false);
});

test('run.sh installs from pmOS infra/launchd, never the website copy', () => {
  const runSh = readFileSync(new URL('run.sh', dir), 'utf8');
  assert.doesNotMatch(runSh, /scripts\/news\/com\.pmos\.pm-news-drafts\.plist/);
  assert.match(runSh, /~\/pmOS\/infra\/launchd\/com\.pmos\.pm-news-drafts\.plist/);
});
