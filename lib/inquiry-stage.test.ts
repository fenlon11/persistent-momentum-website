// Inquiry stage helpers (fenlon11/pmOS#3817). Run with `npm test`; no database.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, dedupeById, effectiveStage, formatListLine, matchPrefix, needsUpdate, parseStageArgs } from './inquiry-stage.ts';

const ID = '3f2a9c1e-0b7d-4e55-9a10-6c2d8e4f1a77';

test('STAGES are the five values in order', () => {
  assert.deepEqual([...STAGES], ['new', 'call_booked', 'scope_sent', 'won', 'lost']);
});

test('parseStageArgs: --list, and every stage parses with an id prefix', () => {
  assert.deepEqual(parseStageArgs(['--list']), { list: true });
  for (const stage of STAGES) assert.deepEqual(parseStageArgs(['3F2A9C1E', stage]), { id: '3f2a9c1e', stage });
});

test('parseStageArgs throws on an unknown stage, a missing stage or id, and extra args', () => {
  assert.throws(() => parseStageArgs(['3f2a', 'maybe']), /unknown stage: maybe/);
  assert.throws(() => parseStageArgs(['3f2a', 'NEW']), /unknown stage/);
  assert.throws(() => parseStageArgs(['3f2a']), /unknown stage/);
  assert.throws(() => parseStageArgs(['3f2a', 'won', 'x']), /unknown stage/);
  assert.throws(() => parseStageArgs([]), /missing or invalid id/);
  assert.throws(() => parseStageArgs(['', 'won']), /missing or invalid id/);
  assert.throws(() => parseStageArgs(['--list', 'won']), /missing or invalid id/);
  assert.throws(() => parseStageArgs(['3f2a,id.neq.x', 'won']), /missing or invalid id/);
});

test('effectiveStage maps null, undefined and an unknown value to new', () => {
  assert.equal(effectiveStage({ stage: null }), 'new');
  assert.equal(effectiveStage({}), 'new');
  assert.equal(effectiveStage({ stage: 'bogus' }), 'new');
  assert.equal(effectiveStage({ stage: 'scope_sent' }), 'scope_sent');
});

test('matchPrefix returns every id starting with the prefix, case-insensitive', () => {
  const ids = [ID, '3f00aaaa-0000-0000-0000-000000000000', 'abcdef00-0000-0000-0000-000000000000'];
  assert.deepEqual(matchPrefix(ids, '3F2A'), [ID]);
  assert.equal(matchPrefix(ids, '3').length, 2);
  assert.deepEqual(matchPrefix(ids, '9'), []);
});

test('formatListLine carries id prefix, date, company, referrer, stage, changed-at and never name, email or message', () => {
  const row = {
    id: ID, created_at: '2026-12-12T20:01:02.000Z', company: 'Acme Plumbing', referrer: 'self-audit', stage: null,
    stage_changed_at: null, name: 'Pat Example', email: 'pat@example.test', message: 'Secret project details here',
  };
  const line = formatListLine(row);
  assert.equal(line, '3f2a9c1e  2026-12-12  Acme Plumbing  self-audit  new  -');
  for (const field of [row.name, row.email, row.message, 'pat', 'Secret']) assert.ok(!line.includes(field), field);
  const moved = formatListLine({ ...row, stage: 'call_booked', stage_changed_at: '2026-12-13T09:00:00+00:00' });
  assert.equal(moved, '3f2a9c1e  2026-12-12  Acme Plumbing  self-audit  call_booked  2026-12-13T09:00:00+00:00');
});

test('formatListLine drops control characters from company and referrer', () => {
  const line = formatListLine({ id: ID, created_at: '2026-12-12T00:00:00Z', company: 'Acme\x1b[2K\r\nX', referrer: '\x07' });
  assert.equal(line, '3f2a9c1e  2026-12-12  Acme[2KX  -  new  -');
});

test('formatListLine drops C1 controls, bidi overrides/isolates and line separators (pmOS#3870)', () => {
  const line = formatListLine({ id: ID, created_at: '2026-12-12T00:00:00Z', company: 'A\u009b2Kc‮me⁦X Y', referrer: null });
  assert.equal(line, '3f2a9c1e  2026-12-12  A2KcmeXY  -  new  -');
  for (const ch of ['\u009b', '‮', '⁦', ' ']) assert.ok(!line.includes(ch), ch.codePointAt(0)!.toString(16));
});

test('dedupeById keeps one copy of an id repeated across pages, first wins', () => {
  const page1 = [{ id: 'a', n: 1 }, { id: 'b', n: 2 }];
  const page2 = [{ id: 'b', n: 3 }, { id: 'c', n: 4 }];
  assert.deepEqual(dedupeById([...page1, ...page2]), [{ id: 'a', n: 1 }, { id: 'b', n: 2 }, { id: 'c', n: 4 }]);
});

test('matchPrefix ignores hyphens in the prefix and the id', () => {
  const ids = [ID, '3f2a9c1e-1000-0000-0000-000000000000'];
  assert.deepEqual(matchPrefix(ids, '3f2a9c1e0b'), [ID]);
  assert.deepEqual(matchPrefix(ids, '3f2a9c1e-0b'), [ID]);
  assert.equal(matchPrefix(ids, '3f2a9c1e').length, 2);
});

test('formatListLine prints - for a null created_at instead of throwing', () => {
  const line = formatListLine({ id: ID, created_at: null, company: 'Acme', referrer: null });
  assert.equal(line, '3f2a9c1e  -  Acme  -  new  -');
});

test('needsUpdate is false when the row already has the requested stage', () => {
  assert.equal(needsUpdate({ stage: 'won' }, 'won'), false);
  assert.equal(needsUpdate({ stage: 'call_booked' }, 'won'), true);
  assert.equal(needsUpdate({ stage: null }, 'call_booked'), true);
});
