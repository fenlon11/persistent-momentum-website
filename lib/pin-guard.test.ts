// Dashboard PIN guard (fenlon11/pmOS#3877). Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { clientKey, isLockedOut, parsePinBody, pinMatches, PIN_MAX_FAILURES, PIN_WINDOW_MINUTES } from './pin-guard.ts';

const hex = (s: string) => createHash('sha256').update(s).digest('hex');

test('parsePinBody returns the pin only for an object with a short non-empty string pin', () => {
  assert.equal(parsePinBody({ pin: '123456' }), '123456');
  assert.equal(parsePinBody({ pin: 'x'.repeat(32) }), 'x'.repeat(32));
  assert.equal(parsePinBody(null), null);
  assert.equal(parsePinBody(undefined), null);
  assert.equal(parsePinBody('123456'), null);
  assert.equal(parsePinBody(['123456']), null);
  assert.equal(parsePinBody({}), null);
  assert.equal(parsePinBody({ pin: 123 }), null);
  assert.equal(parsePinBody({ pin: '' }), null);
  assert.equal(parsePinBody({ pin: 'x'.repeat(33) }), null);
});

test('pinMatches compares in constant time and rejects anything else', () => {
  assert.equal(pinMatches('123456', '123456'), true);
  assert.equal(pinMatches('123457', '123456'), false);
  assert.equal(pinMatches('1234567', '123456'), false);
  assert.equal(pinMatches('', '123456'), false);
  assert.equal(pinMatches('123456', ''), false);
});

test('isLockedOut trips at PIN_MAX_FAILURES', () => {
  assert.equal(PIN_MAX_FAILURES, 5);
  assert.equal(PIN_WINDOW_MINUTES, 15);
  assert.equal(isLockedOut(4), false);
  assert.equal(isLockedOut(5), true);
  assert.equal(isLockedOut(6), true);
});

test('clientKey hashes the first x-forwarded-for entry and never returns the raw IP', () => {
  const key = clientKey(new Headers({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' }));
  assert.equal(key, hex('203.0.113.7'));
  assert.ok(!key.includes('203.0.113.7'));
  assert.match(key, /^[0-9a-f]{64}$/);
  assert.equal(clientKey(new Headers()), hex('unknown'));
});
