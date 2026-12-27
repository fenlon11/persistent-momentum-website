// Truth and hygiene for the "AI at work, with receipts" copy: the receipt, the sample issue and /newsletter.
// Run with `npm test`. The built-page checks read .next, so run `npm run build` first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { issues, getIssue, getIssues, type Stamp } from '../content/issues.ts';
import { issueBreadcrumbJsonLd, issueJsonLd } from './seo/jsonld.ts';

const root = path.resolve(import.meta.dirname, '..');
const stamps: Stamp[] = ['HAND IT OFF', 'NOT YET', 'KEEP IT'];

// The links are data; everything else is copy and is held to the disclosure rules.
const copyOf = (list = issues) => JSON.stringify(list.map((i) => ({ ...i, matters: i.matters.map((m) => ({ tag: m.tag, text: m.text, source: m.source })) })));

test('issues: unique slugs, one sample, receipt complete, dates ISO', () => {
  assert.equal(new Set(issues.map((i) => i.slug)).size, issues.length);
  assert.equal(issues.filter((i) => i.sample).length, 1, 'keep one sample, not two');
  for (const i of issues) {
    assert.match(i.publishedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(i.receipt.date, /^\d{4}-\d{2}-\d{2}$/);
    for (const v of [i.receipt.title, i.receipt.for, i.receipt.humanChecks, i.receipt.broke, i.receipt.verdict, i.receipt.source]) assert.ok(v.length > 0);
    assert.ok(i.receipt.lines.length >= 3 && i.receipt.lines.every((l) => l.label && l.value));
    assert.ok(stamps.includes(i.receipt.stamp), `stamp ${i.receipt.stamp}`);
    assert.equal(i.matters.length, 3);
    assert.ok(i.checked.length > 0);
    assert.equal(getIssue(i.slug), i);
  }
  assert.ok(getIssues().length >= 1);
});

// The sample is the same story as the social cards that point at /newsletter: same numbers, date and verdict.
test('the sample receipt matches the social card: 85, 0, 15 h, Aug 31, 2026, NOT YET', () => {
  const r = issues.find((i) => i.sample)!.receipt;
  assert.deepEqual(r.lines.map((l) => [l.label, l.value]), [
    ['Failed runs in a row', '85'],
    ['Failures that saved a reason', '0'],
    ['Time until it worked again', '15 h'],
  ]);
  assert.equal(r.date, '2026-08-31');
  assert.equal(r.stamp, 'NOT YET');
  assert.equal(r.humanChecks, 'Now a person is told after 5 failures.');
});

// Disclosure rules: no money, no names, no internal tooling, no hype words, no em dashes, no placeholders.
test('issue copy follows the disclosure and voice rules', () => {
  const text = copyOf();
  assert.doesNotMatch(text, /\u2014|\u2013/, 'em or en dash');
  assert.doesNotMatch(text, /\$|dollar|revenue|subscriber|follower/i);
  assert.doesNotMatch(text, /@|https?:/);
  assert.doesNotMatch(text, /\[NEEDS|TODO|lorem|\{\{/i, 'placeholder text');
  // This repo is public, so only names already in it are listed here; never add a person or an unannounced business.
  assert.doesNotMatch(text, /fenlon11|pmos|rabbit golf|persistent workforce|hubspot|launchagent|github/i);
  const banned = ['platform', 'ai-powered', 'synergy', 'journey', 'transformation', 'ecosystem', 'holistic', 'end-to-end', 'unlock', 'next-generation', 'revolutionary', 'empower', 'accelerate', 'solutions', 'leverage'];
  const lower = text.toLowerCase();
  assert.deepEqual(banned.filter((b) => lower.includes(b)), []);
  // US dates only: "Aug 31", never "31 August".
  assert.doesNotMatch(text, /\b\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December)\b/);
});

test('issue JSON-LD: headline and date equal the issue, publisher is the Organization, no Person', () => {
  const issue = issues[0];
  const ld = issueJsonLd(issue);
  assert.equal(ld.headline, issue.title);
  assert.equal(ld.datePublished, issue.publishedAt);
  assert.equal(ld.url, `https://persistentmomentum.com/newsletter/issues/${issue.slug}`);
  assert.equal(ld.publisher['@type'], 'Organization');
  assert.doesNotMatch(JSON.stringify([ld, issueBreadcrumbJsonLd(issue)]), /"Person"/);
  assert.equal(issueBreadcrumbJsonLd(issue).itemListElement.length, 3);
});

test('/newsletter promises nothing we cannot show: no answered replies, no em dash', () => {
  const page = fs.readFileSync(path.join(root, 'app/newsletter/page.tsx'), 'utf8');
  assert.doesNotMatch(page, /if you reply|reply to/i);
  for (const f of ['app/newsletter/page.tsx', 'app/newsletter/issues/[slug]/page.tsx', 'components/Receipt.tsx', 'components/IssueBody.tsx']) {
    assert.doesNotMatch(fs.readFileSync(path.join(root, f), 'utf8'), /\u2014/, f);
  }
  assert.match(page, /Hand it off, Not yet or Keep it/);
});

// Six alerts fired that day, but by the run log one came just before the first failure and five after the job
// was working again. Leaving them out, or implying one fired for the failures, would both mislead.
test('the sample issue says when the alerts fired, and that none was about the failures', () => {
  const issue = issues.find((i) => i.sample)!;
  const sample = JSON.stringify(issue);
  assert.match(sample, /six alerts/);
  assert.match(sample, /None came during the 15 hours of failures/);
  assert.doesNotMatch(sample, /looked fine|named the wrong problem/);
  assert.doesNotMatch(issue.slug, /wrong-problem/);
});

// "Time until it worked again" is first failure to next success (00:12 to 15:27 UTC), not to the last failure.
test('the sample issue explains the 15 h by the next run that worked', () => {
  const sample = JSON.stringify(issues.find((i) => i.sample));
  assert.match(sample, /15:27 UTC, 15 hours and 15 minutes after the first failure/);
  assert.doesNotMatch(sample, /Each attempt died in about 37 seconds/, 'the first attempt ran about eight minutes; 37 is the average');
});

// The receipt is real HTML text in reading order, on white paper, with no image and no cyan.
test('the Receipt component: row order, white paper, no image', () => {
  const src = fs.readFileSync(path.join(root, 'components/Receipt.tsx'), 'utf8');
  const order = ['The receipt', 'receipt.title', 'receipt.for', 'receipt.lines', 'Human checks', 'What broke', 'Verdict', 'receipt.stamp', 'receipt.source'];
  const at = order.map((s) => src.indexOf(s));
  assert.ok(at.every((n) => n >= 0), `missing: ${order.filter((_, i) => at[i] < 0)}`);
  assert.deepEqual(at, [...at].sort((a, b) => a - b), 'row order');
  assert.doesNotMatch(src, /glow-white|<img|next\/image|background-image/);
  assert.match(src, /var\(--color-bg\)/);
  assert.match(src, /tabular-nums/);
  assert.match(src, /flex flex-wrap items-center/, 'the stamp must wrap, not cover the verdict, on a phone');
});

const built = path.join(root, '.next/server/app/newsletter.html');
test('built /newsletter: the receipt reads in order as text and the format is described', { skip: !fs.existsSync(built) && 'no build' }, () => {
  const text = fs.readFileSync(built, 'utf8').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/\s+/g, ' ');
  const order = ['The receipt', 'Aug 31, 2026', 'Leaving an AI job to run alone', 'Failed runs in a row', '85', 'Human checks', 'What broke', 'Verdict', 'NOT YET', 'Source: our own run log'];
  let from = text.indexOf('Sample issue');
  for (const piece of order) {
    const i = text.indexOf(piece, from);
    assert.ok(i >= 0, `"${piece}" after "${text.slice(from, from + 30)}"`);
    from = i;
  }
  for (const piece of ['Three that matter', 'Do it', 'Watch out', 'Ignore it for now']) assert.ok(text.includes(piece), piece);
  assert.doesNotMatch(text, /\[NEEDS|\{\{/);
});
