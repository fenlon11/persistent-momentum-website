// Dashboard PIN guard (fenlon11/pmOS#3877). Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  clientKey,
  globalCeilingReached,
  isGloballyLockedOut,
  isLockedOut,
  isTrustedGloballyLockedOut,
  limiterFailsClosed,
  parsePinBody,
  pinMatches,
  PIN_GLOBAL_MAX_FAILURES,
  PIN_MAX_FAILURES,
  PIN_TRUSTED_GLOBAL_MAX_FAILURES,
  PIN_WINDOW_MINUTES,
} from './pin-guard.ts';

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

// fenlon11/pmOS#3973
const real = (ip: string) => clientKey(new Headers({ 'x-real-ip': ip }));

test('isGloballyLockedOut trips at PIN_GLOBAL_MAX_FAILURES', () => {
  assert.equal(PIN_GLOBAL_MAX_FAILURES, 50);
  assert.equal(isGloballyLockedOut(49), false);
  assert.equal(isGloballyLockedOut(50), true);
  assert.equal(isGloballyLockedOut(51), true);
});

test('isTrustedGloballyLockedOut trips at PIN_TRUSTED_GLOBAL_MAX_FAILURES (fenlon11/pmOS#4034)', () => {
  assert.equal(PIN_TRUSTED_GLOBAL_MAX_FAILURES, 200);
  assert.equal(isTrustedGloballyLockedOut(199), false);
  assert.equal(isTrustedGloballyLockedOut(200), true);
  assert.equal(isTrustedGloballyLockedOut(201), true);
});

test('globalCeilingReached holds a trusted device to 200 and everyone else to 50 (fenlon11/pmOS#4034)', () => {
  // A trusted device with 60 shared failures still reaches the PIN compare; at 200 it is paused.
  assert.equal(globalCeilingReached(60, true), false);
  assert.equal(globalCeilingReached(199, true), false);
  assert.equal(globalCeilingReached(200, true), true);
  // Without a device token the ceiling is 50, exactly as before.
  assert.equal(globalCeilingReached(49, false), false);
  assert.equal(globalCeilingReached(50, false), true);
  assert.equal(globalCeilingReached(60, false), true);
});

test('clientKey buckets IPv6 on its /64', () => {
  assert.equal(real('2001:db8:1:2::1'), real('2001:db8:1:2:ffff:ffff:ffff:ffff'));
  assert.equal(real('2001:db8:1:2::1'), real('2001:0DB8:0001:0002:0:0:0:1'));
  assert.notEqual(real('2001:db8:1:2::1'), real('2001:db8:1:3::1'));
  assert.equal(real('2001:db8:1:2::1'), hex('2001:db8:1:2::/64'));
  assert.equal(real('::1'), hex('0:0:0:0::/64'));
  assert.equal(real('fe80::1%eth0'), real('fe80::2'));
});

test('clientKey keys IPv4-mapped IPv6 on the IPv4 and leaves IPv4 keys unchanged', () => {
  assert.equal(real('::ffff:203.0.113.7'), real('203.0.113.7'));
  assert.equal(real('::FFFF:cb00:7107'), real('203.0.113.7'));
  assert.equal(real('203.0.113.7'), hex('203.0.113.7'));
  assert.equal(clientKey(new Headers({ 'x-forwarded-for': '::ffff:203.0.113.7' })), hex('203.0.113.7'));
});

test('clientKey keeps an unparseable address verbatim in its own bucket', () => {
  assert.equal(real('2001:db8::1::2'), hex('2001:db8::1::2'));
  assert.equal(real('1:2:3:4:5:6:7'), hex('1:2:3:4:5:6:7'));
  assert.equal(real('::ffff:999.0.0.1'), hex('::ffff:999.0.0.1'));
});

test('clientKey prefers x-real-ip over x-forwarded-for and never returns a raw IP', () => {
  const both = new Headers({ 'x-real-ip': '198.51.100.9', 'x-forwarded-for': '203.0.113.7, 10.0.0.1' });
  assert.equal(clientKey(both), hex('198.51.100.9'));
  assert.equal(clientKey(new Headers({ 'x-real-ip': ' ', 'x-forwarded-for': '203.0.113.7' })), hex('203.0.113.7'));
  for (const ip of ['198.51.100.9', '2001:db8:1:2::1']) {
    const key = real(ip);
    assert.match(key, /^[0-9a-f]{64}$/);
    assert.ok(!key.includes(ip));
  }
});

test('limiterFailsClosed is true under any production build, previews included (fenlon11/pmOS#4003)', () => {
  assert.equal(limiterFailsClosed({ NODE_ENV: 'production' }), true);
  // The old predicate (VERCEL_ENV === 'production') let a preview fail open.
  assert.equal(limiterFailsClosed({ NODE_ENV: 'production', VERCEL_ENV: 'preview' }), true);
  // Vercel production fails closed even if NODE_ENV is missing or non-standard.
  assert.equal(limiterFailsClosed({ VERCEL_ENV: 'production' }), true);
  assert.equal(limiterFailsClosed({ NODE_ENV: 'development', VERCEL_ENV: 'production' }), true);
  assert.equal(limiterFailsClosed({ VERCEL_ENV: 'preview' }), false);
  assert.equal(limiterFailsClosed({ NODE_ENV: 'development' }), false);
  assert.equal(limiterFailsClosed({}), false);
});
