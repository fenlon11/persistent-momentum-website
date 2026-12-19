// Signed, expiring dashboard session cookie (fenlon11/pmOS#3846).
// Token = `<expiryEpochSeconds>.<hex HMAC-SHA256(expiry)>`. The key is derived from
// SUPABASE_SERVICE_ROLE_KEY + DASHBOARD_PIN, so a leaked cookie cannot be brute-forced
// back to the short PIN, changing the PIN signs everyone out, and no new env var is needed.
// Log out records a "signed out before" cutoff (fenlon11/pmOS#3977): a token issued before
// it is rejected, so a copied cookie dies with the logout instead of living out its 24 h.
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseAdmin } from './supabase.ts';
import { limiterFailsClosed } from './pin-guard.ts';

export const SESSION_TTL_SECONDS = 86400;

function sessionKey(): Buffer | null {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const pin = process.env.DASHBOARD_PIN;
  if (!secret || !pin) return null;
  return createHmac('sha256', secret).update(pin).digest();
}

function sign(expiry: string, key: Buffer): string {
  return createHmac('sha256', key).update(expiry).digest('hex');
}

export function createSessionToken(now: number = Date.now()): string {
  const key = sessionKey();
  if (!key) throw new Error('Dashboard session key not configured');
  const expiry = String(Math.floor(now / 1000) + SESSION_TTL_SECONDS);
  return `${expiry}.${sign(expiry, key)}`;
}

// Trusted-device cookie (fenlon11/pmOS#3987): a browser that has logged in before skips the global
// PIN failure ceiling, so an attacker holding it tripped cannot lock the owner out. Same key as the
// session, so rotating DASHBOARD_PIN or SUPABASE_SERVICE_ROLE_KEY invalidates every device token too.
// Domain-separated: it signs `device:<expiry>`, so a session token never verifies as a device token
// and a device token never verifies as a session token.
export const DEVICE_TTL_SECONDS = 90 * 86400;

export function createDeviceToken(now: number = Date.now()): string {
  const key = sessionKey();
  if (!key) throw new Error('Dashboard session key not configured');
  const expiry = String(Math.floor(now / 1000) + DEVICE_TTL_SECONDS);
  return `${expiry}.${sign(`device:${expiry}`, key)}`;
}

export function verifyDeviceToken(token: string | undefined, now: number = Date.now()): boolean {
  const key = sessionKey();
  if (!key || !token) return false;
  const match = /^(\d{1,12})\.([0-9a-f]{64})$/.exec(token);
  if (!match) return false;
  const [, expiry, sig] = match;
  const expected = Buffer.from(sign(`device:${expiry}`, key), 'hex');
  if (!timingSafeEqual(Buffer.from(sig, 'hex'), expected)) return false;
  const nowSeconds = Math.floor(now / 1000);
  const exp = Number(expiry);
  return exp > nowSeconds && exp <= nowSeconds + DEVICE_TTL_SECONDS;
}

// signedOutBefore: epoch seconds of the last logout. Issue time = expiry - SESSION_TTL_SECONDS.
// Both are whole seconds, so a token issued in the logout's own second is rejected too: keeping it
// would let a copy minted just before the logout survive. A sign-in in that same second has to
// sign in once more; any later second works.
export function verifySessionToken(
  token: string | undefined,
  now: number = Date.now(),
  signedOutBefore: number | null = null,
): boolean {
  const key = sessionKey();
  if (!key || !token) return false;
  const match = /^(\d{1,12})\.([0-9a-f]{64})$/.exec(token);
  if (!match) return false;
  const [, expiry, sig] = match;
  const expected = Buffer.from(sign(expiry, key), 'hex');
  if (!timingSafeEqual(Buffer.from(sig, 'hex'), expected)) return false;
  const nowSeconds = Math.floor(now / 1000);
  const exp = Number(expiry);
  if (signedOutBefore !== null && exp - SESSION_TTL_SECONDS <= signedOutBefore) return false;
  return exp > nowSeconds && exp <= nowSeconds + SESSION_TTL_SECONDS;
}

// `next dev` without Supabase creds has no cutoff to read or write (local dev login keeps working).
// It fails closed on the PIN limiter's predicate, `limiterFailsClosed`: NODE_ENV=production (Vercel
// previews and `next start` included, since a public preview can hold a valid session key) or
// VERCEL_ENV=production (fenlon11/pmOS#4064).
function noAdminClient(): null {
  if (limiterFailsClosed(process.env)) throw new Error('Supabase admin client not configured');
  return null;
}

// The last logout in epoch seconds, or null when nobody has logged out yet. Throws when unreadable.
// `client` is injectable so tests pass `null` and never reach the live database.
export async function readSignedOutBefore(
  client: SupabaseClient | null = supabaseAdmin,
): Promise<number | null> {
  if (!client) return noAdminClient();
  const { data, error } = await client
    .from('dashboard_session_cutoff')
    .select('signed_out_before')
    .eq('id', 1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const ms = Date.parse(data.signed_out_before);
  if (Number.isNaN(ms)) throw new Error('Unreadable signed_out_before');
  return Math.floor(ms / 1000);
}

// Moves the cutoff to `at` (the database keeps the later of the stored and new times). Throws on failure.
export async function recordSignedOutBefore(
  at: Date,
  client: SupabaseClient | null = supabaseAdmin,
): Promise<void> {
  if (!client) {
    noAdminClient();
    return;
  }
  const { error } = await client.rpc('record_dashboard_logout', { p_at: at.toISOString() });
  if (error) throw error;
}

// Fails closed: if the cutoff cannot be read, the session is treated as signed out.
export async function isDashboardSessionLive(
  cookieStore: { get(name: string): { value: string } | undefined },
  readCutoff: () => Promise<number | null> = readSignedOutBefore,
): Promise<boolean> {
  const token = cookieStore.get('dashboard_session')?.value;
  if (!verifySessionToken(token)) return false;
  let cutoff: number | null;
  try {
    cutoff = await readCutoff();
  } catch (err) {
    console.error('dashboard session cutoff read failed', err);
    return false;
  }
  return verifySessionToken(token, Date.now(), cutoff);
}

// Log out everywhere. 'no-session': the token is not signed, expired or already revoked, so nothing
// moves (an anonymous POST cannot sign the operator out). 'failed': a signed token was presented but
// the cutoff could not be read or written, so other copies may still work and the caller must say so.
export async function revokeDashboardSessions(
  token: string | undefined,
  readCutoff: () => Promise<number | null> = readSignedOutBefore,
  writeCutoff: (at: Date) => Promise<void> = recordSignedOutBefore,
  now: number = Date.now(),
): Promise<'recorded' | 'no-session' | 'failed'> {
  if (!verifySessionToken(token, now)) return 'no-session';
  try {
    if (!verifySessionToken(token, now, await readCutoff())) return 'no-session';
    await writeCutoff(new Date(now));
    return 'recorded';
  } catch (err) {
    console.error('dashboard session cutoff update failed', err);
    return 'failed';
  }
}
