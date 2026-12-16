// Signed, expiring dashboard session cookie (fenlon11/pmOS#3846).
// Token = `<expiryEpochSeconds>.<hex HMAC-SHA256(expiry)>`. The key is derived from
// SUPABASE_SERVICE_ROLE_KEY + DASHBOARD_PIN, so a leaked cookie cannot be brute-forced
// back to the short PIN, changing the PIN signs everyone out, and no new env var is needed.
// Log out records a "signed out before" cutoff (fenlon11/pmOS#3977): a token issued before
// it is rejected, so a copied cookie dies with the logout instead of living out its 24 h.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { supabaseAdmin } from './supabase.ts';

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

// signedOutBefore: epoch seconds of the last logout. Issue time = expiry - SESSION_TTL_SECONDS.
// Both are whole seconds, so a token issued in the logout's own second is kept: otherwise a
// sign-in in that second would mint a cookie that never works. A copy taken earlier is rejected.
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
  if (signedOutBefore !== null && exp - SESSION_TTL_SECONDS < signedOutBefore) return false;
  return exp > nowSeconds && exp <= nowSeconds + SESSION_TTL_SECONDS;
}

// The last logout in epoch seconds, or null when nobody has logged out yet. Throws when unreadable.
export async function readSignedOutBefore(): Promise<number | null> {
  if (!supabaseAdmin) throw new Error('Supabase admin client not configured');
  const { data, error } = await supabaseAdmin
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
