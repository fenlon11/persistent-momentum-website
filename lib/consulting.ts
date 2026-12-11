// Consulting inquiry core (fenlon11/pmOS#683). Framework-free so lib/consulting.test.ts can run it
// under `node --test`; app/api/consulting/route.ts is the thin Next wrapper and
// components/ConsultingForm.tsx reuses the schema and options.
// Every inquiry is saved to Supabase `contact_submissions` first (the backup system of record),
// then posted to HubSpot portal 247620603's form "PM – Consulting inquiry" and emailed to
// NOTIFICATION_EMAIL. HubSpot or email failing never drops the lead.
import { z } from 'zod';
import { AUDIT_MAX, BANDS, QUESTIONS } from './self-audit.ts';

export const HUBSPOT_PORTAL_ID = '247620603';
export const CONVERSION_FORM = 'consulting_inquiry';
export const SUCCESS_MESSAGE = "Thanks. We'll be in touch soon.";
// HubSpot Meetings link "Consulting intro call" (portal 247620603, calendar persistentmomentum@gmail.com).
export const INTRO_CALL_URL = 'https://meetings-na2.hubspot.com/persistent';
export const CONSENT_TO_PROCESS_TEXT =
  'Persistent Momentum will use the information you provide to respond to your inquiry, as described in our privacy policy.';

// HubSpot's default `numemployees` stored values (read 2026-10-10). Sent exactly as HubSpot stores them.
export const COMPANY_SIZES = ['1-5', '5-25', '25-50', '50-100', '100-500', '500-1000', '1000+'] as const;

// Where a visitor came from before /consulting (fenlon11/pmOS#3655). Saved in contact_submissions.referrer;
// `source` stays 'consulting' because the acquisition ingest counts inquiries by it.
export const REFERRERS = ['self-audit', 'article', 'newsletter', 'case-study', 'home', 'other-page', 'external', 'direct'] as const;
export type Referrer = (typeof REFERRERS)[number];

const isReferrer = (value: unknown): value is Referrer => REFERRERS.includes(value as Referrer);
const siteHost = (host: string) => host.toLowerCase().replace(/^www\./, '');

// A valid `from` wins; else a same-site referrer path is mapped; another origin is `external` (never
// stored itself); nothing is `direct`. An unknown `from` is ignored.
export function resolveReferrer({ from, referrer, siteOrigin }: { from?: string; referrer?: string; siteOrigin: string }): Referrer {
  if (isReferrer(from)) return from;
  if (!referrer) return 'direct';
  let url: URL;
  let site: URL;
  try {
    url = new URL(referrer);
    // A malformed site origin must never turn into a lost lead: it only costs the origin hint.
    site = new URL(siteOrigin);
  } catch {
    return 'direct';
  }
  if (siteHost(url.host) !== siteHost(site.host)) return 'external';
  const p = url.pathname.replace(/\/+$/, '') || '/';
  if (p === '/') return 'home';
  if (p === '/self-audit') return 'self-audit';
  if (p === '/newsletter') return 'newsletter';
  if (/^\/(news|guides)\//.test(p)) return 'article';
  return 'other-page';
}

export const NEEDS = {
  business: 'Business systems',
  ai: 'AI systems',
  both: 'Both',
  unsure: 'Not sure yet',
} as const;

// The self-audit result a visitor chose to send with the inquiry (fenlon11/pmOS#3656). Saved to
// contact_submissions and listed in the notification email; never sent to HubSpot.
const BAND_IDS = BANDS.map((b) => b.band.id) as [string, ...string[]];
const JOBS = QUESTIONS.map((q) => q.job) as [string, ...string[]];

export const auditSchema = z
  .object({
    total: z.number().int().min(0).max(AUDIT_MAX),
    max: z.literal(AUDIT_MAX),
    band: z.enum(BAND_IDS),
    topThree: z.array(z.enum(JOBS)).max(3),
  })
  .refine((a) => BANDS.find((b) => a.total >= b.min)?.band.id === a.band, 'Band does not match the total')
  .refine((a) => new Set(a.topThree).size === a.topThree.length, 'Repeated job');

export type Audit = z.infer<typeof auditSchema>;

export const BAND_TITLES: Record<string, string> = Object.fromEntries(BANDS.map((b) => [b.band.id, b.band.title]));

// A missing field gets the same message as an empty one.
const required = (message: string, max: number) => z.string({ error: message }).trim().min(1, message).max(max);

export const inquirySchema = z.object({
  firstname: required('Please enter your first name', 80),
  lastname: required('Please enter your last name', 80),
  email: z.string({ error: 'Please enter a valid work email' }).trim().email('Please enter a valid work email'),
  company: required('Please enter your company', 200),
  role: z.string().trim().max(120).optional().default(''),
  companySize: z.enum(COMPANY_SIZES, { message: 'Please choose a company size' }),
  need: z.enum(Object.keys(NEEDS) as [keyof typeof NEEDS, ...(keyof typeof NEEDS)[]], {
    message: 'Please choose what you need',
  }),
  message: z
    .string({ error: 'Please tell us a bit more (at least 20 characters)' })
    .trim()
    .min(20, 'Please tell us a bit more (at least 20 characters)')
    .max(5000),
  // Honeypot: hidden from people, filled by bots.
  website: z.string().optional().default(''),
  // http(s) only: `javascript:` and `data:` URIs are valid URLs but not pages.
  pageUri: z.url({ protocol: /^https?$/ }).max(2000).optional(),
  pageName: z.string().max(300).optional(),
  // An invalid audit is dropped, never a reason to lose the lead.
  audit: auditSchema.optional().catch(undefined),
  // Origin hints for `referrer`; checked by resolveReferrer, never stored as sent.
  // `.catch` so a bad hint drops to undefined instead of failing a real lead's submission.
  from: z.string().max(100).optional().catch(undefined),
  referrer: z.string().max(2000).optional().catch(undefined),
});

export type Inquiry = z.infer<typeof inquirySchema>;

export type InquiryRow = {
  name: string;
  email: string;
  message: string;
  company: string;
  role: string | null;
  company_size: string;
  need: string;
  source: 'consulting';
  referrer: Referrer;
  audit_score?: number;
  audit_band?: string;
  audit_top_three?: string[];
};

export type InquiryDeps = {
  formGuid: string | undefined;
  fetch: typeof fetch;
  save: (row: InquiryRow) => Promise<void>;
  notify: (inquiry: Inquiry, referrer: Referrer) => Promise<void>;
  // This site's origin, to tell a same-site referrer from an external one.
  siteOrigin: string;
  // Rate limiter, consulted only for valid, non-honeypot submissions.
  allow: () => boolean;
  log?: (...args: unknown[]) => void;
  warn?: (...args: unknown[]) => void;
  timeoutMs?: number;
};

// Only the audit columns: a missing unrelated column is a real failure, not a release-order gap.
const MISSING_COLUMN =
  /Could not find the 'audit_(?:score|band|top_three)' column|column "?(?:\w+\.)?audit_(?:score|band|top_three)"? .*does not exist/i;

export type InquiryResult = { status: number; body: Record<string, unknown> };

export const TIMEOUT_MS = 8000;

const RETRY_MESSAGE =
  "We couldn't send your message just now. Please try again, or email info@persistentmomentum.com.";

export function buildHubSpotPayload(input: Inquiry, hutk?: string) {
  const contact = (name: string, value: string) => ({ objectTypeId: '0-1', name, value });
  const fields = [
    contact('firstname', input.firstname),
    contact('lastname', input.lastname),
    contact('email', input.email),
    contact('company', input.company),
    ...(input.role ? [contact('jobtitle', input.role)] : []),
    contact('numemployees', input.companySize),
    contact('message', `Need: ${NEEDS[input.need]}\n\n${input.message}`),
    contact('pm_conversion_form', CONVERSION_FORM),
  ];
  const context: Record<string, string> = {};
  if (hutk) context.hutk = hutk;
  if (input.pageUri) context.pageUri = input.pageUri;
  if (input.pageName) context.pageName = input.pageName;

  return {
    submittedAt: String(Date.now()),
    fields,
    context,
    legalConsentOptions: { consent: { consentToProcess: true, text: CONSENT_TO_PROCESS_TEXT } },
  };
}

export async function handleInquiry(body: unknown, hutk: string | undefined, deps: InquiryDeps): Promise<InquiryResult> {
  const log = deps.log ?? console.error;
  const warn = deps.warn ?? console.warn;
  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      fields[key] ??= issue.message;
    }
    return { status: 400, body: { error: 'Validation failed', fields } };
  }
  const input = parsed.data;

  // Bots get the same success a person gets, and nothing is sent or stored.
  if (input.website) return { status: 200, body: { success: true, message: SUCCESS_MESSAGE } };

  if (!deps.allow()) {
    return { status: 429, body: { error: 'Too many attempts. Please try again in a few minutes.' } };
  }

  const row: InquiryRow = {
    name: `${input.firstname} ${input.lastname}`,
    email: input.email,
    message: input.message,
    company: input.company,
    role: input.role || null,
    company_size: input.companySize,
    need: input.need,
    source: 'consulting',
    referrer: resolveReferrer({ from: input.from, referrer: input.referrer, siteOrigin: deps.siteOrigin }),
  };
  let saved = true;
  try {
    await deps.save(
      input.audit
        ? {
            ...row,
            audit_score: input.audit.total,
            audit_band: input.audit.band,
            audit_top_three: input.audit.topThree,
          }
        : row,
    );
  } catch (err) {
    // The audit columns not existing yet (PostgREST PGRST204 / Postgres 42703) is the one failure
    // retried without them, so the lead row is kept whatever order the release runs in. Any other
    // error may have committed, and a retry would write a duplicate.
    if (input.audit && MISSING_COLUMN.test(err instanceof Error ? err.message : String(err))) {
      try {
        await deps.save(row);
        warn('[consulting] saved without audit columns', err);
      } catch (retryErr) {
        saved = false;
        log('[consulting] Supabase save failed', err);
        log('[consulting] Supabase save without audit failed', retryErr);
      }
    } else {
      saved = false;
      log('[consulting] Supabase save failed', err);
    }
  }

  const [hubspot, notified] = await Promise.allSettled([submitToHubSpot(deps, input, hutk), deps.notify(input, row.referrer)]);
  if (hubspot.status === 'rejected') log('[consulting] HubSpot submission failed', hubspot.reason);
  if (notified.status === 'rejected') log('[consulting] notification email failed', notified.reason);

  // Success as long as the lead landed somewhere we keep it.
  if (saved || hubspot.status === 'fulfilled') {
    return { status: 200, body: { success: true, message: SUCCESS_MESSAGE } };
  }
  return { status: 500, body: { error: RETRY_MESSAGE } };
}

async function submitToHubSpot(deps: InquiryDeps, input: Inquiry, hutk: string | undefined) {
  if (!deps.formGuid) throw new Error('HUBSPOT_PM_CONSULTING_FORM_GUID not set');
  const url = `https://api.hsforms.com/submissions/v3/integration/submit/${HUBSPOT_PORTAL_ID}/${deps.formGuid}`;
  const res = await deps.fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(buildHubSpotPayload(input, hutk)),
    signal: AbortSignal.timeout(deps.timeoutMs ?? TIMEOUT_MS),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    // Status and error codes only: HubSpot's rejection body can echo the submitted address.
    throw new Error(`HubSpot ${res.status} ${text.match(/[A-Z][A-Z_]{3,}/g)?.join(',') ?? ''}`.trim());
  }
}

// Rejects after `ms` so a hung call becomes a failed leg instead of holding the request open.
export function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
