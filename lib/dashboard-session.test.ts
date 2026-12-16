// Signed dashboard session token (fenlon11/pmOS#3846). Run with `npm test`.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createSessionToken, isDashboardSessionLive, verifySessionToken, SESSION_TTL_SECONDS } from './dashboard-session.ts';

const NOW = 1_800_000_000_000;

beforeEach(() => {
  process.env.DASHBOARD_PIN = 'test-pin-1234';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-server-secret';
});

const noCutoff = async () => null;

test('a fresh token verifies', async () => {
  const token = createSessionToken(NOW);
  assert.equal(verifySessionToken(token, NOW), true);
  assert.equal(verifySessionToken(token, NOW + (SESSION_TTL_SECONDS - 1) * 1000), true);
  assert.equal(await isDashboardSessionLive({ get: () => ({ value: createSessionToken() }) }, noCutoff), true);
});

test('the literal "authenticated" fails', async () => {
  assert.equal(verifySessionToken('authenticated', NOW), false);
  assert.equal(await isDashboardSessionLive({ get: () => ({ value: 'authenticated' }) }, noCutoff), false);
  assert.equal(await isDashboardSessionLive({ get: () => undefined }, noCutoff), false);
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

// fenlon11/pmOS#3977: logout records a cutoff; tokens issued before it stop working.
const NOW_S = Math.floor(NOW / 1000);

test('a token issued before the logout cutoff fails', () => {
  const token = createSessionToken(NOW);
  assert.equal(verifySessionToken(token, NOW + 60_000, NOW_S + 30), false);
  assert.equal(verifySessionToken(token, NOW + 60_000, NOW_S + 1), false);
});

test('a sign-in in the same second as the logout still works', () => {
  const token = createSessionToken(NOW + 800);
  assert.equal(verifySessionToken(token, NOW + 900, NOW_S), true);
});

test('a token issued after the logout cutoff verifies', () => {
  const token = createSessionToken(NOW);
  assert.equal(verifySessionToken(token, NOW, NOW_S - 1), true);
  assert.equal(verifySessionToken(token, NOW, null), true);
});

test('a copied cookie is rejected after logout, and a new sign-in works', async () => {
  const copied = { get: () => ({ value: createSessionToken(Date.now() - 5_000) }) };
  const loggedOutAt = async () => Math.floor(Date.now() / 1000) - 2;
  assert.equal(await isDashboardSessionLive(copied, noCutoff), true);
  assert.equal(await isDashboardSessionLive(copied, loggedOutAt), false);
  const fresh = { get: () => ({ value: createSessionToken() }) };
  assert.equal(await isDashboardSessionLive(fresh, loggedOutAt), true);
});

test('a failed cutoff read denies access', async () => {
  const cookie = { get: () => ({ value: createSessionToken() }) };
  const failing = async () => { throw new Error('db down'); };
  assert.equal(await isDashboardSessionLive(cookie, failing), false);
});

test('the default cutoff reader denies access when Supabase is not configured', async () => {
  const cookie = { get: () => ({ value: createSessionToken() }) };
  assert.equal(await isDashboardSessionLive(cookie), false);
});
