// First-party, cookie-free page-view count (fenlon11/pmOS#3665). Framework-free so
// lib/page-views.test.ts can run it under `node --test`; app/api/pv/route.ts is the thin Next wrapper.
// Nothing about the visitor is kept beyond the path and whether the page was a landing.

const COUNTABLE_HOSTS = new Set(['persistentmomentum.com', 'www.persistentmomentum.com']);
// `bot`/`bots` not followed by a letter (Googlebot, bingbot, AhrefsBot, Pingdom.com_bot_version, bot.html,
// yandex.com/bots), so it no longer fires inside a word; the CUBOT phone brand is removed first (fenlon11/pmOS#3723). No lookbehind: this
// ships to the browser through PageViewBeacon and Safari < 16.4 cannot parse one.
const BOT_RE = /bots?(?![a-z])|botify|crawl|spider|slurp|headless|lighthouse/i;
const CUBOT_RE = /\bcubot/gi;
const MAX_BODY_BYTES = 1024;
const MAX_PATH = 120;
const BUMP_TIMEOUT_MS = 1500;

export function normalizePath(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.startsWith('/')) return null;
  let p = raw.split(/[?#]/, 1)[0].toLowerCase();
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
  if (p.length > MAX_PATH || !/^[a-z0-9/_.-]+$/.test(p)) return null;
  // '/other' is the over-cap bucket bump_site_page_view keys off; a posted '/other' would end per-path counting for the day.
  if (p === '/other') return null;
  if (p === '/api' || p.startsWith('/api/') || p.startsWith('/_next/') || p.startsWith('/dashboard')) return null;
  return p;
}

export function isCountableHost(host: string | null | undefined): boolean {
  if (!host) return false;
  return COUNTABLE_HOSTS.has(host.split(':', 1)[0].toLowerCase());
}

export function isBot(userAgent: string | null | undefined): boolean {
  return !userAgent || BOT_RE.test(userAgent.replace(CUBOT_RE, ''));
}

/**
 * True unless the browser says the beacon came from another site (review round 1, fenlon11/pmOS#3665):
 * a text/plain sendBeacon needs no CORS preflight, so without this any third-party page a visitor opens
 * could spend the day's distinct-path cap through that visitor's real browser. A request carrying
 * neither header (older browsers) still counts.
 */
export function isSameOriginRequest(secFetchSite: string | null | undefined, origin: string | null | undefined): boolean {
  if (secFetchSite && secFetchSite.toLowerCase() !== 'same-origin') return false;
  if (origin) {
    try {
      if (!isCountableHost(new URL(origin).host)) return false;
    } catch {
      return false; // includes the opaque "null" origin
    }
  }
  return true;
}

/** True when the request declares a body over 1 KB (or a malformed length); the route refuses it unread. */
export function declaresOversizedBody(contentLength: string | null | undefined): boolean {
  if (contentLength == null) return false;
  const n = Number(contentLength);
  return contentLength.trim() === '' || !Number.isInteger(n) || n < 0 || n > MAX_BODY_BYTES;
}

/**
 * Reads a request body as text, giving up (null) once it passes 1 KB, so a body larger than its declared
 * Content-Length is never read in full (fenlon11/pmOS#3723).
 */
export async function readCappedBody(body: ReadableStream<Uint8Array> | null): Promise<string | null> {
  if (!body) return '';
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    bytes.set(c, at);
    at += c.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

/**
 * True when the UA claims a browser that sends `Sec-Fetch-Site` on every request (Chrome >= 76,
 * Firefox >= 90, Safari >= 16.4), so a request from it with neither that header nor `Origin` is not
 * from that browser (fenlon11/pmOS#3723: a curl loop with a browser UA).
 */
export function sendsFetchMetadata(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  const chrome = /\bChrome\/(\d+)/.exec(userAgent);
  if (chrome) return Number(chrome[1]) >= 76;
  const firefox = /\bFirefox\/(\d+)/.exec(userAgent);
  if (firefox) return Number(firefox[1]) >= 90;
  const safari = /\bVersion\/(\d+)(?:\.(\d+))?.*\bSafari\//.exec(userAgent);
  if (safari) {
    const major = Number(safari[1]);
    const minor = Number(safari[2] ?? 0);
    return major > 16 || (major === 16 && minor >= 4);
  }
  return false;
}

/** The first page of a tab's load is a landing unless it is a reload or back/forward load (both keep the old referrer) or came from our own pages. */
export function isLandingNavigation(navType: string | undefined, internalReferrer: boolean): boolean {
  return navType !== 'reload' && navType !== 'back_forward' && !internalReferrer;
}

/** True while the page is a speculative prerender the visitor has not seen; the beacon waits for `prerenderingchange` (fenlon11/pmOS#3839). */
export function shouldDeferForPrerender(prerendering: boolean | undefined): boolean {
  return prerendering === true;
}

export type Bump = (path: string, entry: boolean) => Promise<void>;

/** Counts one view when the host, UA, request origin and path allow it. Always resolves to 204; never throws. */
export async function handlePageView(
  req: {
    host: string | null;
    userAgent: string | null;
    body: unknown;
    secFetchSite?: string | null;
    origin?: string | null;
  },
  bump: Bump,
  log: (...args: unknown[]) => void = console.error,
): Promise<{ status: 204 }> {
  try {
    if (!isCountableHost(req.host) || isBot(req.userAgent)) return { status: 204 };
    if (!isSameOriginRequest(req.secFetchSite, req.origin)) return { status: 204 };
    // Header-less: only an older real browser (every one sends a `Mozilla/` UA) is counted (fenlon11/pmOS#3839).
    if (!req.secFetchSite && !req.origin && (!req.userAgent?.startsWith('Mozilla/') || sendsFetchMetadata(req.userAgent))) {
      return { status: 204 };
    }
    let body;
    try {
      body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    } catch {
      return { status: 204 }; // a malformed body is not worth an error-level log line (fenlon11/pmOS#3839)
    }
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

/**
 * The whole `/api/pv` POST (app/api/pv/route.ts is the Next wrapper). A request with no Content-Length (a
 * chunked body; sendBeacon always declares one) or a declared one over 1 KB is refused unread; any body is
 * read through the 1 KB cap. Always 204, no body (fenlon11/pmOS#3723).
 */
export async function handlePageViewRequest(
  request: Request,
  bump: Bump,
  log: (...args: unknown[]) => void = console.error,
): Promise<Response> {
  const contentLength = request.headers.get('content-length');
  if (contentLength == null || declaresOversizedBody(contentLength)) return new Response(null, { status: 204 });
  const body = await readCappedBody(request.body);
  if (body === null) return new Response(null, { status: 204 });
  await handlePageView(
    {
      host: request.headers.get('host'),
      userAgent: request.headers.get('user-agent'),
      body,
      secFetchSite: request.headers.get('sec-fetch-site'),
      origin: request.headers.get('origin'),
    },
    bump,
    log,
  );
  return new Response(null, { status: 204 });
}
