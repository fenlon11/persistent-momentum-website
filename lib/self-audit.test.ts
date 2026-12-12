// "Where Your Week Goes" self-audit (fenlon11/pmOS#3423): question set, scorer, and the rendered
// page's copy rules. Run with `npm test` after `npm run build` (the rendered-text check reads the
// prerendered page).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ANSWERS, MAX_ANSWER, QUESTIONS, printSummary, scoreAudit, toStoredAudit } from './self-audit.ts';
import { auditSchema } from './consulting.ts';

const fill = (value: number) => Object.fromEntries(QUESTIONS.map((q) => [q.id, value]));
const ids = (qs: { id: string }[]) => qs.map((q) => q.id);

test('exactly 20 questions with unique ids, jobs and text; one fixed 0..3 scale', () => {
  assert.equal(QUESTIONS.length, 20);
  assert.equal(new Set(ids(QUESTIONS)).size, 20);
  assert.equal(new Set(QUESTIONS.map((q) => q.job)).size, 20);
  for (const q of QUESTIONS) assert.ok(q.text.length > 0, q.id);
  assert.deepEqual(
    ANSWERS.map((a) => a.value),
    [0, 1, 2, 3],
  );
  assert.equal(MAX_ANSWER, 3);
});

test('all zero: total 0, light band, top three in question order', () => {
  const r = scoreAudit(fill(0));
  assert.equal(r.total, 0);
  assert.equal(r.max, 60);
  assert.equal(r.band.id, 'light');
  assert.deepEqual(ids(r.topThree), ids(QUESTIONS.slice(0, 3)));
});

test('all max: total 60, heavy band, top three in question order', () => {
  const r = scoreAudit(fill(3));
  assert.equal(r.total, 60);
  assert.equal(r.band.id, 'heavy');
  assert.deepEqual(ids(r.topThree), ids(QUESTIONS.slice(0, 3)));
});

test('mixed set with a tie: highest first, ties broken by question order', () => {
  const answers = { ...fill(1), collections: 3, invoicing: 2, 'data-entry': 2, renewals: 2 };
  const r = scoreAudit(answers);
  assert.equal(r.total, 25);
  assert.equal(r.band.id, 'steady');
  // invoicing, data-entry and renewals tie at 2; question order keeps invoicing and data-entry.
  assert.deepEqual(ids(r.topThree), ['collections', 'invoicing', 'data-entry']);
});

test('band edges: 15 light, 16 steady, 35 steady, 36 heavy; a missing answer counts as 0', () => {
  const total = (n: number) => {
    const a: Record<string, number> = {};
    for (const q of QUESTIONS) {
      const v = Math.min(MAX_ANSWER, n);
      if (v > 0) a[q.id] = v;
      n -= v;
    }
    return scoreAudit(a);
  };
  assert.equal(total(15).band.id, 'light');
  assert.equal(total(16).band.id, 'steady');
  assert.equal(total(35).band.id, 'steady');
  assert.equal(total(36).band.id, 'heavy');
  assert.equal(total(36).total, 36);
});

test('the stored audit round-trips from scoreAudit through JSON and the inquiry schema (fenlon11/pmOS#3656)', () => {
  const answers = { ...fill(1), collections: 3, invoicing: 2, 'data-entry': 2, renewals: 2 };
  const r = scoreAudit(answers);
  const stored = toStoredAudit(r);
  assert.deepEqual(stored, { total: 25, max: 60, band: 'steady', topThree: ['Collections', 'Invoicing', 'Data entry between tools'] });
  const parsed = auditSchema.safeParse(JSON.parse(JSON.stringify(stored)));
  assert.ok(parsed.success);
  assert.deepEqual(parsed.data, stored);
  for (const v of [0, 3]) assert.ok(auditSchema.safeParse(toStoredAudit(scoreAudit(fill(v)))).success);
});

test('printSummary: title + date, score, band, the three jobs in rank order, CTA with the URL (fenlon11/pmOS#3801)', () => {
  const answers = { ...fill(1), collections: 3, invoicing: 2, 'data-entry': 2, renewals: 2 };
  const lines = printSummary(scoreAudit(answers), '12/12/2026');
  assert.deepEqual(lines, [
    'Where Your Week Goes — Persistent Momentum · 12/12/2026',
    '25 out of 60',
    'A steady share of your week runs by hand',
    '1. Collections',
    '2. Invoicing',
    '3. Data entry between tools',
    'Bring your score to a 20-minute intro call: persistentmomentum.com/consulting',
  ]);
  assert.match(lines.at(-1)!, /persistentmomentum\.com\/consulting/);
});

// Rendered-text rules on the prerendered page.
const html = path.resolve(import.meta.dirname, '../.next/server/app/self-audit.html');

const visibleText = (raw: string) =>
  raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, ' ');

test('/self-audit renders the h1, all 20 questions and the /consulting CTA', () => {
  assert.ok(fs.existsSync(html), `no ${html}: run \`npm run build\` before \`npm test\``);
  const raw = fs.readFileSync(html, 'utf8');
  const h1 = raw.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  assert.ok(h1, 'no <h1> on /self-audit');
  assert.equal(h1[1].replace(/<[^>]+>/g, '').trim(), 'Where Your Week Goes');
  assert.match(raw, /<a[^>]*href="\/consulting\?from=self-audit"[^>]*>Bring your score to a 20-minute intro call<\/a>/);
  assert.equal((raw.match(/<fieldset/g) ?? []).length, 20);
  // No <form> in the audit itself, so nothing (HubSpot collected forms included) can submit it.
  const main = raw.slice(raw.indexOf('<main'), raw.indexOf('<footer'));
  assert.doesNotMatch(main, /<form\b/);
});

test('/self-audit has no pricing, forbidden brand term, benchmark or other product', () => {
  const raw = fs.readFileSync(html, 'utf8');
  const text = visibleText(raw);
  // Same pricing terms as lib/consulting.test.ts, over the whole page.
  for (const term of [/\$/, /\bprice/i, /\bpricing\b/i, /per hour/i, /starting at/i]) {
    assert.doesNotMatch(text, term);
  }
  // The page's own content (the site-wide footer keeps its one quiet Persistent Workforce link).
  const main = visibleText(raw.slice(raw.indexOf('<main'), raw.indexOf('<footer')));
  const forbidden = [
    /platform/i, /AI-powered/i, /synerg/i, /journey/i, /transform/i, /ecosystem/i, /holistic/i,
    /end-to-end/i, /unlock/i, /next-generation/i, /cutting-edge/i, /state-of-the-art/i,
    /revolutionary/i, /game-changing/i, /disruptive/i, /empower/i, /\benabl/i, /accelerat/i,
    /solutions?\b/i, /leverag/i,
    /benchmark/i, /other businesses/i, /average/i, /%/, /hours? saved/i, /save[sd]? (you )?\d/i,
    /Rabbit Golf/i, /Persistent Workforce/i, /testimonial/i,
  ];
  for (const term of forbidden) assert.doesNotMatch(main, term);
});
