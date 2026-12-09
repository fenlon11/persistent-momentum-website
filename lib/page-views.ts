// First-party, cookie-free page-view count (fenlon11/pmOS#3665). Framework-free so
// lib/page-views.test.ts can run it under `node --test`; app/api/pv/route.ts is the thin Next wrapper.
// Nothing about the visitor is kept beyond the path and whether the page was a landing.

const COUNTABLE_HOSTS = new Set(['persistentmomentum.com', 'www.persistentmomentum.com']);
const BOT_RE = /bot|crawl|spider|slurp|headless|lighthouse/i;
const MAX_PATH = 120;
const BUMP_TIMEOUT_MS = 1500;

export function normalizePath(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.startsWith('/')) return null;
  let p = raw.split(/[?#]/, 1)[0].toLowerCase();
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
  if (p.length > MAX_PATH || !/^[a-z0-9/_.-]+$/.test(p)) return null;
  if (p === '/api' || p.startsWith('/api/') || p.startsWith('/_next/') || p.startsWith('/dashboard')) return null;
  return p;
}

export function isCountableHost(host: string | null | undefined): boolean {
  if (!host) return false;
  return COUNTABLE_HOSTS.has(host.split(':', 1)[0].toLowerCase());
}

export function isBot(userAgent: string | null | undefined): boolean {
  return !userAgent || BOT_RE.test(userAgent);
}

export type Bump = (path: string, entry: boolean) => Promise<void>;

/** Counts one view when the host, UA and path allow it. Always resolves to 204; never throws. */
export async function handlePageView(
  req: { host: string | null; userAgent: string | null; body: unknown },
  bump: Bump,
  log: (...args: unknown[]) => void = console.error,
): Promise<{ status: 204 }> {
  try {
    if (!isCountableHost(req.host) || isBot(req.userAgent)) return { status: 204 };
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const path = normalizePath(body?.path);
    if (!path) return { status: 204 };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`page view timed out after ${BUMP_TIMEOUT_MS}ms`)), BUMP_TIMEOUT_MS);
    });
    await Promise.race([bump(path, body?.entry === true), timeout]).finally(() => clearTimeout(timer));
  } catch (err) {
    log('page view may not be counted:', err instanceof Error ? err.message : err);
  }
  return { status: 204 };
}
