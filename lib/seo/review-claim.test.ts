// The site must never say a person reviews or approves each article: a second AI review checks it and
// Persistent Momentum publishes it. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { corrections } from '../../content/corrections.ts';

const root = path.resolve(import.meta.dirname, '../..');
const read = (f: string) => fs.readFileSync(path.join(root, f), 'utf8');

function walk(dir: string): string[] {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) return walk(rel);
    return /\.(tsx?|mdx?|txt|xml)$/.test(e.name) && !/\.test\.ts$/.test(e.name) ? [rel] : [];
  });
}

// Articles about other companies' products may discuss human review; only our own pages are in scope.
test('no public file claims a human editor reviews or approves each article', () => {
  const claims = /human editor|reviewed (and approved )?by a (human|persistent momentum editor)|a persistent momentum editor|approved by a persistent momentum|only a person can do|human review\b|human-review|one human approval|Reviewed and approved/i;
  const files = [
    ...walk('app'),
    ...walk('components'),
    ...walk('content/authors'),
    ...walk('lib'),
    'content/reviewers.ts',
    'public/llms.txt',
    'scripts/news/STYLE.md',
    'content/guides/how-persistent-momentum-publishes-ai-news-weekly.mdx',
  ];
  assert.deepEqual(files.filter((f) => claims.test(read(f))), []);
});

test('editorial policy, guide, llms.txt and the writer prompt say what actually happens', () => {
  const policy = read('app/editorial-policy/page.tsx');
  const guide = read('content/guides/how-persistent-momentum-publishes-ai-news-weekly.mdx');
  for (const text of [policy, guide, read('public/llms.txt')]) assert.match(text, /second AI review/);
  assert.match(policy.replace(/\s+/g, ' '), /Tell us if we got something wrong/);
  assert.doesNotMatch(read('scripts/news/draft.mjs'), /human editor reviews every draft/);
});

test('the article footer names the second AI review', () => {
  assert.match(read('components/content/ArticlePage.tsx'), /Checked against its sources by/);
});

// The site promises every correction is logged; the human-editor claim ran on every article page.
test('the human-editor claim is in the public corrections log, dated', () => {
  const entry = corrections.find((c) => /human editor/i.test(c.summary));
  assert.ok(entry);
  assert.match(entry.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(entry.summary, /not true/);
  assert.match(entry.summary, /no person approves each/i);
});

// This repo is public, so the text the weekly run posts on its PRs is public too, and the fact-checker must
// not be told that a person looks after it.
test('the weekly run does not tell the checker or its public PR that a person approves', () => {
  for (const f of ['draft.mjs', 'factcheck.mjs', 'merge-approved.mjs']) {
    assert.doesNotMatch(
      read(`scripts/news/${f}`),
      /A human merges the result|Merge = publish = |Merged on \w+'s answer|Needs human review|a human reviewer from/,
      f,
    );
  }
});
