// Signed dashboard session token (fenlon11/pmOS#3846). Run with `npm test`.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createSessionToken, isDashboardSession, verifySessionToken, SESSION_TTL_SECONDS } from './dashboard-session.ts';

const NOW = 1_800_000_000_000;

beforeEach(() => {
  process.env.DASHBOARD_PIN = 'test-pin-1234';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-server-secret';
});

test('a fresh token verifies', () => {
  const token = createSessionToken(NOW);
  assert.equal(verifySessionToken(token, NOW), true);
  assert.equal(verifySessionToken(token, NOW + (SESSION_TTL_SECONDS - 1) * 1000), true);
  assert.equal(isDashboardSession({ get: () => ({ value: createSessionToken() }) }), true);
});

test('the literal "authenticated" fails', () => {
  assert.equal(verifySessionToken('authenticated', NOW), false);
  assert.equal(isDashboardSession({ get: () => ({ value: 'authenticated' }) }), false);
  assert.equal(isDashboardSession({ get: () => undefined }), false);
  assert.equal(verifySessionToken('', NOW), false);
});

test('a token with a changed expiry or signature fails', () => {
  const token = createSessionToken(NOW);
  const [expiry, sig] = token.split('.');
  assert.equal(verifySessionToken(`${Number(expiry) + 3600}.${sig}`, NOW), false);
  const flipped = sig.slice(0, -1) + (sig.endsWith('0') ? '1' : '0');
  assert.equal(verifySessionToken(`${expiry}.${flipped}`, NOW), false);
  assert.equal(verifySessionToken(`${expiry}.${sig.toUpperCase()}`, NOW), false);
  assert.equal(verifySessionToken(`${expiry}.${sig}.x`, NOW), false);
});

test('a token signed with a different PIN fails', () => {
  const token = createSessionToken(NOW);
  process.env.DASHBOARD_PIN = 'another-pin';
  assert.equal(verifySessionToken(token, NOW), false);
});

test('an expired token fails', () => {
  const token = createSessionToken(NOW);
  assert.equal(verifySessionToken(token, NOW + SESSION_TTL_SECONDS * 1000), false);
  assert.equal(verifySessionToken(token, NOW + (SESSION_TTL_SECONDS + 60) * 1000), false);
});

test('any token fails when DASHBOARD_PIN is unset', () => {
  const token = createSessionToken(NOW);
  delete process.env.DASHBOARD_PIN;
  assert.equal(verifySessionToken(token, NOW), false);
  assert.throws(() => createSessionToken(NOW));
});

test('any token fails when the server secret is unset', () => {
  const token = createSessionToken(NOW);
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  assert.equal(verifySessionToken(token, NOW), false);
  assert.throws(() => createSessionToken(NOW));
});

test('a signature computed with the PIN alone fails', () => {
  const expiry = String(Math.floor(NOW / 1000) + 3600);
  const sig = createHmac('sha256', process.env.DASHBOARD_PIN!).update(expiry).digest('hex');
  assert.equal(verifySessionToken(`${expiry}.${sig}`, NOW), false);
});

test('a validly signed token with an expiry beyond the 24h limit fails', () => {
  const future = NOW + 30 * SESSION_TTL_SECONDS * 1000;
  const token = createSessionToken(future);
  assert.equal(verifySessionToken(token, future), true);
  assert.equal(verifySessionToken(token, NOW), false);
});
