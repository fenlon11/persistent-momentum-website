// Dashboard PIN guard (fenlon11/pmOS#3877): body parsing, constant-time compare, lockout and the
// hashed per-client key the failure counter is stored under. Pure — the route does the I/O.
import { createHash, timingSafeEqual } from 'node:crypto';

export const PIN_MAX_FAILURES = 5;
export const PIN_WINDOW_MINUTES = 15;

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

// Raw IPs are never stored: only the SHA-256 of the first x-forwarded-for entry.
export function clientKey(headers: Headers): string {
  const ip = headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  return sha256(ip).toString('hex');
}
