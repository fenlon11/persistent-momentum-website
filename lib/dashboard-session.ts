// Signed, expiring dashboard session cookie (fenlon11/pmOS#3846).
// Token = `<expiryEpochSeconds>.<hex HMAC-SHA256(expiry)>`, keyed by DASHBOARD_PIN,
// so changing the PIN signs everyone out and no new secret is needed.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_TTL_SECONDS = 86400;

function sign(expiry: string, key: string): string {
  return createHmac('sha256', key).update(expiry).digest('hex');
}

export function createSessionToken(now: number = Date.now()): string {
  const key = process.env.DASHBOARD_PIN;
  if (!key) throw new Error('DASHBOARD_PIN not configured');
  const expiry = String(Math.floor(now / 1000) + SESSION_TTL_SECONDS);
  return `${expiry}.${sign(expiry, key)}`;
}

export function verifySessionToken(token: string | undefined, now: number = Date.now()): boolean {
  const key = process.env.DASHBOARD_PIN;
  if (!key || !token) return false;
  const match = /^(\d{1,12})\.([0-9a-f]{64})$/.exec(token);
  if (!match) return false;
  const [, expiry, sig] = match;
  const expected = Buffer.from(sign(expiry, key), 'hex');
  if (!timingSafeEqual(Buffer.from(sig, 'hex'), expected)) return false;
  return Number(expiry) > Math.floor(now / 1000);
}

export function isDashboardSession(cookieStore: { get(name: string): { value: string } | undefined }): boolean {
  return verifySessionToken(cookieStore.get('dashboard_session')?.value);
}
