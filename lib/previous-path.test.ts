// The consulting form's origin hints (fenlon11/pmOS#3803). Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ORIGIN_KEY, TAG_KEY, entryOrigin, entryTag, takeFrom } from './previous-path.ts';

// A browser history stack driven the way components/PreviousPath.tsx drives it: Next.js pushes or
// restores an entry (its own keys only), then the component reads and stamps it.
function browser() {
  const entries: { path: string; state: Record<string, unknown> | null }[] = [];
  let index = -1;
  let current: string | null = null;
  let currentFrom: string | null = null;
  const show = () => {
    const entry = entries[index];
    if (entry.path === current) return;
    const { from, stamp } = entryOrigin(entry.state, current);
    if (stamp) entry.state = stamp;
    currentFrom = from;
    current = entry.path;
  };
  return {
    entries,
    visit(path: string) {
      entries.splice(index + 1);
      entries.push({ path, state: { __NA: true, tree: path } });
      index = entries.length - 1;
      show();
      return currentFrom;
    },
    go(delta: number) {
      index += delta;
      show();
      return currentFrom;
    },
  };
}

test('a fresh arrival records the previous path', () => {
  const b = browser();
  assert.equal(b.visit('/'), null);
  assert.equal(b.visit('/news'), '/');
  assert.equal(b.visit('/consulting'), '/news');
});

test("Back restores that entry's own origin, even after a later visit to the same path from elsewhere", () => {
  const b = browser();
  b.visit('/news');
  assert.equal(b.visit('/consulting'), '/news');
  b.visit('/self-audit');
  assert.equal(b.visit('/consulting'), '/self-audit');
  assert.equal(b.go(-1), '/consulting'); // /self-audit, whose origin is the first /consulting
  assert.equal(b.go(-1), '/news'); // the first /consulting entry
  assert.equal(b.go(1), '/consulting');
  assert.equal(b.go(1), '/self-audit'); // Forward to the second /consulting entry
});

test('an encoded path restored by Back/Forward is not treated as a fresh arrival', () => {
  const b = browser();
  b.visit('/news');
  assert.equal(b.visit('/news/caf%C3%A9'), '/news');
  b.visit('/consulting');
  assert.equal(b.go(-1), '/news'); // not '/consulting'
  assert.equal(b.go(1), '/news/caf%C3%A9');
});

test('a reload keeps the stored origin; a stored null stays null', () => {
  assert.deepEqual(entryOrigin({ [ORIGIN_KEY]: '/news' }, null), { from: '/news', stamp: null });
  assert.deepEqual(entryOrigin({ [ORIGIN_KEY]: null }, '/elsewhere'), { from: null, stamp: null });
});

test('stamping keeps every existing history.state key', () => {
  const state = { __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: ['', {}], other: 1 };
  const { from, stamp } = entryOrigin(state, '/news');
  assert.equal(from, '/news');
  assert.deepEqual(stamp, { ...state, [ORIGIN_KEY]: '/news' });
  assert.deepEqual(entryOrigin(null, null).stamp, { [ORIGIN_KEY]: null });
});

test('takeFrom removes only from, keeping other params and the hash', () => {
  const taken = takeFrom('https://persistentmomentum.com/consulting?a=1&from=self-audit&b=2#inquiry');
  assert.deepEqual(taken, { from: 'self-audit', url: '/consulting?a=1&b=2#inquiry' });
  assert.equal(takeFrom('https://persistentmomentum.com/consulting?from=newsletter#inquiry')?.url, '/consulting#inquiry');
  assert.equal(takeFrom('https://persistentmomentum.com/consulting?from=article')?.url, '/consulting');
});

test('takeFrom does nothing without a from param', () => {
  assert.equal(takeFrom('https://persistentmomentum.com/consulting?a=1#inquiry'), null);
});

// fenlon11/pmOS#3861: the link's ?from= is kept on the consulting entry's history.state, so Back to the
// stripped URL still sends it.
test('(a) entryTag strips ?from= and stamps it on the state, keeping every existing key', () => {
  const state = { __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: ['', {}], [ORIGIN_KEY]: '/news' };
  assert.deepEqual(entryTag('https://persistentmomentum.com/consulting?a=1&from=self-audit#inquiry', state), {
    from: 'self-audit',
    url: '/consulting?a=1#inquiry',
    state: { ...state, [TAG_KEY]: 'self-audit' },
  });
});

test('(b) entryTag reads the stored tag when the URL has no ?from=', () => {
  assert.deepEqual(entryTag('https://persistentmomentum.com/consulting', { [TAG_KEY]: 'self-audit', [ORIGIN_KEY]: '/about' }), {
    from: 'self-audit',
    url: null,
    state: null,
  });
});

test('(c) entryTag returns null with no ?from= and no stored tag', () => {
  assert.deepEqual(entryTag('https://persistentmomentum.com/consulting', { [ORIGIN_KEY]: '/about' }), { from: null, url: null, state: null });
  assert.deepEqual(entryTag('https://persistentmomentum.com/consulting', null), { from: null, url: null, state: null });
  assert.equal(entryTag('https://persistentmomentum.com/consulting', { [TAG_KEY]: 7 }).from, null);
});

test('(d) land with ?from=, push /about, Back: the consulting entry still yields its tag', () => {
  const b = browser();
  b.visit('/consulting');
  const landing = b.entries[0];
  // The form's mount effect on the landing entry (address bar had ?from=self-audit).
  const first = entryTag('https://persistentmomentum.com/consulting?from=self-audit', landing.state);
  assert.equal(first.from, 'self-audit');
  if (first.state) landing.state = first.state;
  b.visit('/about');
  b.go(-1);
  // Remount on Back: the URL is the stripped one; the entry's state is what was stamped.
  const back = entryTag('https://persistentmomentum.com/consulting', b.entries[0].state);
  assert.equal(back.from, 'self-audit');
  assert.equal(b.entries[0].state?.[ORIGIN_KEY], null); // PreviousPath's stamp survives
});
