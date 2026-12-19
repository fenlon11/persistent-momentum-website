// Signed dashboard session token (fenlon11/pmOS#3846). Run with `npm test`.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import {
  createDeviceToken,
  createSessionToken,
  isDashboardSessionLive,
  readSignedOutBefore,
  recordSignedOutBefore,
  revokeDashboardSessions,
  verifyDeviceToken,
  verifySessionToken,
  DEVICE_TTL_SECONDS,
  SESSION_TTL_SECONDS,
} from './dashboard-session.ts';

const NOW = 1_800_000_000_000;

beforeEach(() => {
  process.env.DASHBOARD_PIN = 'test-pin-1234';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-server-secret';
  delete process.env.VERCEL_ENV;
  delete (process.env as Record<string, string | undefined>).NODE_ENV;
});

const noCutoff = async () => null;
// Every test passes its own reader/writer: the defaults use the real service-role client, which is
// live whenever the shell exports Supabase creds, and a test logout would sign Matt out everywhere.
const readNoClient = () => readSignedOutBefore(null);
const writeNoClient = (at: Date) => recordSignedOutBefore(at, null);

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

test('a token from the logout\'s own second fails; one from the next second works', () => {
  const sameSecond = createSessionToken(NOW + 100);
  assert.equal(verifySessionToken(sameSecond, NOW + 900, NOW_S), false);
  const nextSecond = createSessionToken(NOW + 1_000);
  assert.equal(verifySessionToken(nextSecond, NOW + 1_100, NOW_S), true);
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

const setNodeEnv = (v: string) => { (process.env as Record<string, string>).NODE_ENV = v; };

test('without Supabase, production builds (previews too) deny access and next dev reads no cutoff', async () => {
  const cookie = { get: () => ({ value: createSessionToken() }) };
  setNodeEnv('production');
  process.env.VERCEL_ENV = 'production';
  assert.equal(await isDashboardSessionLive(cookie, readNoClient), false);
  process.env.VERCEL_ENV = 'preview';
  assert.equal(await isDashboardSessionLive(cookie, readNoClient), false);
  delete process.env.VERCEL_ENV;
  assert.equal(await isDashboardSessionLive(cookie, readNoClient), false);
  setNodeEnv('development');
  assert.equal(await isDashboardSessionLive(cookie, readNoClient), true);
});

// fenlon11/pmOS#4064: the cutoff guard fails closed on the same signals as the PIN limiter.
test('without Supabase, VERCEL_ENV=production alone fails closed; with neither set the cutoff reads null', async () => {
  process.env.VERCEL_ENV = 'production';
  await assert.rejects(readSignedOutBefore(null));
  await assert.rejects(recordSignedOutBefore(new Date(), null));
  delete process.env.VERCEL_ENV;
  assert.equal(await readSignedOutBefore(null), null);
});

test('logout with a live session records the cutoff at the logout time', async () => {
  const token = createSessionToken(NOW);
  const writes: Date[] = [];
  const result = await revokeDashboardSessions(token, noCutoff, async (at) => { writes.push(at); }, NOW + 5_000);
  assert.equal(result, 'recorded');
  assert.deepEqual(writes, [new Date(NOW + 5_000)]);
});

test('logout reports failure when the cutoff read fails', async () => {
  const token = createSessionToken(NOW);
  let wrote = false;
  const result = await revokeDashboardSessions(
    token,
    async () => { throw new Error('db down'); },
    async () => { wrote = true; },
    NOW,
  );
  assert.equal(result, 'failed');
  assert.equal(wrote, false);
});

test('logout reports failure when the cutoff write fails', async () => {
  const token = createSessionToken(NOW);
  const result = await revokeDashboardSessions(token, noCutoff, async () => { throw new Error('db down'); }, NOW);
  assert.equal(result, 'failed');
});

test('logout without a signed or unrevoked token moves nothing', async () => {
  let wrote = false;
  const write = async () => { wrote = true; };
  assert.equal(await revokeDashboardSessions(undefined, noCutoff, write, NOW), 'no-session');
  assert.equal(await revokeDashboardSessions('authenticated', noCutoff, write, NOW), 'no-session');
  const revoked = createSessionToken(NOW);
  assert.equal(await revokeDashboardSessions(revoked, async () => NOW_S + 30, write, NOW + 60_000), 'no-session');
  assert.equal(wrote, false);
});

test('without Supabase, a production build\'s logout fails and next dev\'s succeeds', async () => {
  const token = createSessionToken();
  setNodeEnv('production');
  process.env.VERCEL_ENV = 'preview';
  assert.equal(await revokeDashboardSessions(token, readNoClient, writeNoClient), 'failed');
  setNodeEnv('development');
  assert.equal(await revokeDashboardSessions(token, readNoClient, writeNoClient), 'recorded');
});

// fenlon11/pmOS#3987: trusted-device token, domain-separated from the session token.
test('a fresh device token verifies until it expires', () => {
  const token = createDeviceToken(NOW);
  assert.equal(DEVICE_TTL_SECONDS, 7_776_000);
  assert.equal(verifyDeviceToken(token, NOW + 1000), true);
  assert.equal(verifyDeviceToken(token, NOW + (DEVICE_TTL_SECONDS - 1) * 1000), true);
  assert.equal(verifyDeviceToken(token, NOW + DEVICE_TTL_SECONDS * 1000), false);
  assert.equal(verifyDeviceToken(undefined, NOW), false);
  assert.equal(verifyDeviceToken('', NOW), false);
});

test('a tampered device token fails', () => {
  const [expiry, sig] = createDeviceToken(NOW).split('.');
  assert.equal(verifyDeviceToken(`${Number(expiry) - 60}.${sig}`, NOW), false);
  const flipped = sig.slice(0, -1) + (sig.endsWith('0') ? '1' : '0');
  assert.equal(verifyDeviceToken(`${expiry}.${flipped}`, NOW), false);
  assert.equal(verifyDeviceToken(`${expiry}.${sig}.x`, NOW), false);
});

test('session and device tokens are not interchangeable', () => {
  assert.equal(verifyDeviceToken(createSessionToken(NOW), NOW + 1000), false);
  assert.equal(verifySessionToken(createDeviceToken(NOW), NOW + 1000), false);
  // Same expiry, so only the domain separation can tell them apart.
  const deviceAtSessionExpiry = createDeviceToken(NOW - (DEVICE_TTL_SECONDS - SESSION_TTL_SECONDS) * 1000);
  assert.equal(deviceAtSessionExpiry.split('.')[0], createSessionToken(NOW).split('.')[0]);
  assert.equal(verifySessionToken(deviceAtSessionExpiry, NOW), false);
  assert.notEqual(deviceAtSessionExpiry, createSessionToken(NOW));
});

test('changing the PIN invalidates device tokens', () => {
  const token = createDeviceToken(NOW);
  process.env.DASHBOARD_PIN = 'another-pin';
  assert.equal(verifyDeviceToken(token, NOW), false);
});
