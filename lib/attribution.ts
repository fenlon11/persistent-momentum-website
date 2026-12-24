// Where a sign-up came from: the campaign tags on the visitor's first landing and the page they landed on.
// Framework-free so `node --test` can run it; components/AttributionCapture.tsx stores it for the tab and
// components/NewsletterSignup.tsx sends it with the sign-up. Tracking is best effort: nothing here may
// ever block a sign-up.
export const ATTRIBUTION_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'landing_path'] as const;
export type Attribution = Partial<Record<(typeof ATTRIBUTION_KEYS)[number], string>>;

export const ATTRIBUTION_STORAGE_KEY = 'pm_attribution';
const MAX_LENGTH = 200;

const clean = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, MAX_LENGTH) : '');

// Keeps only the known keys with non-empty text, so stored or posted junk cannot reach a request.
export function sanitizeAttribution(value: unknown): Attribution {
  const out: Attribution = {};
  if (!value || typeof value !== 'object') return out;
  for (const key of ATTRIBUTION_KEYS) {
    const text = clean((value as Record<string, unknown>)[key]);
    if (text) out[key] = text;
  }
  return out;
}

// What to remember after a page load. A load that carries campaign tags replaces what was stored (the
// newest campaign wins); a load without tags keeps the stored landing, so browsing from the landing page
// to /newsletter does not lose the campaign. The first landing path of the tab is always kept.
export function nextAttribution(stored: Attribution, search: string, pathname: string): Attribution {
  const params = new URLSearchParams(search);
  const tagged: Attribution = {};
  for (const key of ATTRIBUTION_KEYS) {
    if (key === 'landing_path') continue;
    const text = clean(params.get(key));
    if (text) tagged[key] = text;
  }
  if (Object.keys(tagged).length > 0) return { ...tagged, landing_path: clean(pathname) };
  if (stored.landing_path) return stored;
  return sanitizeAttribution({ landing_path: pathname });
}

export function readStoredAttribution(storage: Pick<Storage, 'getItem'> | undefined): Attribution {
  try {
    return sanitizeAttribution(JSON.parse(storage?.getItem(ATTRIBUTION_STORAGE_KEY) ?? '{}'));
  } catch {
    return {};
  }
}

// What a sign-up posts: the tab's stored attribution, or the current URL when nothing is stored yet.
// Never throws (blocked storage is common); an empty result just means "unknown".
export function currentAttribution(win: { sessionStorage?: Pick<Storage, 'getItem'>; location: { search: string; pathname: string } }): Attribution {
  try {
    return nextAttribution(readStoredAttribution(win.sessionStorage), win.location.search, win.location.pathname);
  } catch {
    return {};
  }
}
