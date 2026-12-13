// Signed, expiring dashboard session cookie (fenlon11/pmOS#3846).
// Token = `<expiryEpochSeconds>.<hex HMAC-SHA256(expiry)>`. The key is derived from
// SUPABASE_SERVICE_ROLE_KEY + DASHBOARD_PIN, so a leaked cookie cannot be brute-forced
// back to the short PIN, changing the PIN signs everyone out, and no new env var is needed.
import { createHmac, timingSafeEqual } from 'node:crypto';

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

export function verifySessionToken(token: string | undefined, now: number = Date.now()): boolean {
  const key = sessionKey();
  if (!key || !token) return false;
  const match = /^(\d{1,12})\.([0-9a-f]{64})$/.exec(token);
  if (!match) return false;
  const [, expiry, sig] = match;
  const expected = Buffer.from(sign(expiry, key), 'hex');
  if (!timingSafeEqual(Buffer.from(sig, 'hex'), expected)) return false;
  const nowSeconds = Math.floor(now / 1000);
  const exp = Number(expiry);
  return exp > nowSeconds && exp <= nowSeconds + SESSION_TTL_SECONDS;
}

export function isDashboardSession(cookieStore: { get(name: string): { value: string } | undefined }): boolean {
  return verifySessionToken(cookieStore.get('dashboard_session')?.value);
}
