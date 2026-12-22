// Dashboard PIN guard (fenlon11/pmOS#3877): body parsing, constant-time compare, lockout and the
// hashed per-client key the failure counter is stored under. Pure — the route does the I/O.
import { createHash, timingSafeEqual } from 'node:crypto';

export const PIN_MAX_FAILURES = 5;
export const PIN_WINDOW_MINUTES = 15;
// Failures across every client key in the window before login pauses for everyone (fenlon11/pmOS#3973).
export const PIN_GLOBAL_MAX_FAILURES = 50;
// The higher ceiling a browser with a valid device token gets instead of a full skip (fenlon11/pmOS#4034):
// a copied device token can drive at most this many failures per window across all keys. The count is
// shared, so trusted failures above PIN_GLOBAL_MAX_FAILURES still pause untrusted logins for the window
// (as before this change; a separate count would need a new RPC, out of scope).
export const PIN_TRUSTED_GLOBAL_MAX_FAILURES = 200;

const PIN_MAX_LENGTH = 32;

export function parsePinBody(raw: unknown): string | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const pin = (raw as { pin?: unknown }).pin;
  if (typeof pin !== 'string' || pin.length === 0 || pin.length > PIN_MAX_LENGTH) return null;
  return pin;
}

function sha256(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

export function pinMatches(given: string, expected: string): boolean {
  if (!given || !expected) return false;
  return timingSafeEqual(sha256(given), sha256(expected));
}

export function isLockedOut(recentFailures: number): boolean {
  return recentFailures >= PIN_MAX_FAILURES;
}

export function isGloballyLockedOut(recentFailures: number): boolean {
  return recentFailures >= PIN_GLOBAL_MAX_FAILURES;
}

export function isTrustedGloballyLockedOut(recentFailures: number): boolean {
  return recentFailures >= PIN_TRUSTED_GLOBAL_MAX_FAILURES;
}

// Which global ceiling applies: the trusted one for a valid device token, the plain one otherwise.
export function globalCeilingReached(recentFailures: number, trustedDevice: boolean): boolean {
  return trustedDevice ? isTrustedGloballyLockedOut(recentFailures) : isGloballyLockedOut(recentFailures);
}

// The route fails closed when the failure counter is unreachable under any production build: Vercel
// production, Vercel previews and `next start` (fenlon11/pmOS#4003). Only `next dev` and tests skip it.
// VERCEL_ENV=production also fails closed on its own, so Vercel production never depends on NODE_ENV alone.
export function limiterFailsClosed(env: { NODE_ENV?: string; VERCEL_ENV?: string }): boolean {
  return env.NODE_ENV === 'production' || env.VERCEL_ENV === 'production';
}

// Eight 16-bit groups of an IPv6 address (`::` expanded, a trailing dotted IPv4 folded in), or null.
function ipv6Groups(ip: string): number[] | null {
  let s = ip.split('%')[0].toLowerCase();
  const tail: number[] = [];
  const v4 = s.match(/^(.*:)(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (v4) {
    const o = v4[2].split('.').map(Number);
    if (o.some((n) => n > 255)) return null;
    tail.push((o[0] << 8) | o[1], (o[2] << 8) | o[3]);
    s = v4[1].endsWith('::') ? v4[1] : v4[1].slice(0, -1);
  }
  const halves = s.split('::');
  if (halves.length > 2) return null;
  const split = (part: string) => (part === '' ? [] : part.split(':'));
  const head = split(halves[0]);
  const rest = halves.length === 2 ? split(halves[1]) : [];
  const want = 8 - tail.length;
  const gap = want - head.length - rest.length;
  if (halves.length === 2 ? gap < 1 : gap !== 0) return null;
  const parts = [...head, ...Array(gap).fill('0'), ...rest];
  if (!parts.every((p) => /^[0-9a-f]{1,4}$/.test(p))) return null;
  return [...parts.map((p) => parseInt(p, 16)), ...tail];
}

// IPv4 as-is; IPv4-mapped IPv6 as its IPv4; other IPv6 as its /64, since one holder controls the
// whole /64. Anything unparseable is kept verbatim, so it still gets its own bucket.
function bucket(ip: string): string {
  if (!ip.includes(':')) return ip;
  const g = ipv6Groups(ip);
  if (!g) return ip;
  if (g.slice(0, 5).every((n) => n === 0) && g[5] === 0xffff) {
    return [g[6] >> 8, g[6] & 255, g[7] >> 8, g[7] & 255].join('.');
  }
  return `${g.slice(0, 4).map((n) => n.toString(16)).join(':')}::/64`;
}

// Raw IPs are never stored: only the SHA-256 of the client's bucket. Vercel's edge sets both headers;
// x-real-ip is a single value, so it is read first.
export function clientKey(headers: Headers): string {
  const ip =
    headers.get('x-real-ip')?.trim() || headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  return sha256(bucket(ip)).toString('hex');
}
