// The consulting form's origin hints (fenlon11/pmOS#3803). Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ORIGIN_KEY, entryOrigin, takeFrom } from './previous-path.ts';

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
