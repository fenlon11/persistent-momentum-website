// Newsletter route logic (fenlon11/pmOS#682). Run with `npm test`. fetch and the Supabase save are
// stubbed; nothing here touches HubSpot or a database.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { errorField } from './newsletter-copy.ts';
import { clientKey } from './pin-guard.ts';
import {
  COMMUNICATIONS_TEXT,
  CONFIRM_MESSAGE,
  CONSENT_TO_PROCESS_PARTS,
  CONVERSION_FORM,
  buildHubSpotPayload,
  NEWSLETTER_PERSONA,
  NEWSLETTER_SUBSCRIPTION_TYPE_ID,
  createRateLimiter,
  handleSignup,
  newsletterDestination,
  PW_SUBSCRIBE_URL,
  SUCCESS_MESSAGE,
  type SignupDeps,
  type SignupRow,
} from './newsletter.ts';
import { liveFormGuid } from './live-forms.ts';
import { COMPANY_SIZES } from './company-sizes.ts';

const GUID = '00000000-0000-0000-0000-000000000000';

type Payload = ReturnType<typeof buildHubSpotPayload>;

function harness(response: () => Response | Promise<Response>) {
  const calls: { url: string; body: Payload }[] = [];
  const saved: SignupRow[] = [];
  const deps: SignupDeps = {
    formGuid: GUID,
    fetch: (async (url: string, init: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init.body)) });
      return response();
    }) as typeof fetch,
    save: async (row) => {
      saved.push(row);
    },
    log: () => {},
  };
  return { calls, saved, deps };
}

const valid = { email: 'reader@test.example', firstname: 'Ada', pageUri: 'https://persistentmomentum.com/', pageName: 'Home' };

test('valid email: 200, one HubSpot submission with the stamp, persona, consent and context', async () => {
  const h = harness(() => new Response('{"inlineMessage":"Thanks"}', { status: 200 }));
  const res = await handleSignup(valid, 'abc123', h.deps);

  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].url, `https://api.hsforms.com/submissions/v3/integration/submit/247620603/${GUID}`);

  const p = h.calls[0].body;
  assert.deepEqual(
    p.fields.map((f) => [f.objectTypeId, f.name, f.value]),
    [
      ['0-1', 'email', 'reader@test.example'],
      ['0-1', 'firstname', 'Ada'],
      ['0-1', 'pm_conversion_form', CONVERSION_FORM],
      ['0-1', 'hs_persona', NEWSLETTER_PERSONA],
    ],
  );
  assert.equal(NEWSLETTER_PERSONA, 'persona_1');
  assert.deepEqual(p.context, { hutk: 'abc123', pageUri: valid.pageUri, pageName: 'Home' });
  assert.equal(p.legalConsentOptions.consent.consentToProcess, true);
  assert.equal(p.legalConsentOptions.consent.communications[0].subscriptionTypeId, NEWSLETTER_SUBSCRIPTION_TYPE_ID);
  assert.equal(p.legalConsentOptions.consent.communications[0].value, true);

  assert.equal(h.saved.length, 1);
  assert.equal(h.saved[0].hubspot_status, 200);
});

test('no hutk cookie and no first name: neither is sent', async () => {
  const h = harness(() => new Response('{}', { status: 200 }));
  await handleSignup({ email: 'reader@test.example' }, undefined, h.deps);
  const p = h.calls[0].body;
  assert.equal(p.context.hutk, undefined);
  assert.ok(!p.fields.some((f) => f.name === 'firstname'));
});

test('invalid email: 400 with a field error, no HubSpot call, nothing saved', async () => {
  const h = harness(() => new Response('{}', { status: 200 }));
  const res = await handleSignup({ email: 'not-an-email' }, undefined, h.deps);
  assert.equal(res.status, 400);
  assert.equal((res.body.fields as Record<string, string>).email, 'Please enter a valid email address');
  assert.equal(h.calls.length, 0);
  assert.equal(h.saved.length, 0);
});

test('honeypot filled: 200, no HubSpot call, nothing saved', async () => {
  const h = harness(() => new Response('{}', { status: 200 }));
  const res = await handleSignup({ ...valid, website: 'http://spam.example' }, undefined, h.deps);
  assert.equal(res.status, 200);
  assert.equal(h.calls.length, 0);
  assert.equal(h.saved.length, 0);
});

test('HubSpot 4xx: clear error, address still saved with the failure', async () => {
  const h = harness(() => new Response('{"errors":[{"errorType":"REQUIRED_FIELD","message":"x"}]}', { status: 400 }));
  const res = await handleSignup(valid, undefined, h.deps);
  assert.equal(res.status, 502);
  assert.match(String(res.body.error), /try again/);
  assert.equal(h.saved.length, 1);
  assert.equal(h.saved[0].hubspot_status, 400);
  assert.match(String(h.saved[0].hubspot_error), /REQUIRED_FIELD/);
});

test('HubSpot INVALID_EMAIL: 400 field error', async () => {
  const h = harness(() => new Response('{"errors":[{"errorType":"INVALID_EMAIL","message":"x"}]}', { status: 400 }));
  const res = await handleSignup(valid, undefined, h.deps);
  assert.equal(res.status, 400);
  assert.ok((res.body.fields as Record<string, string>).email);
});

test('HubSpot 5xx and network failure: 502, address saved', async () => {
  for (const response of [
    () => new Response('oops', { status: 503 }),
    () => Promise.reject(new Error('ECONNRESET')),
  ]) {
    const h = harness(response);
    const res = await handleSignup(valid, undefined, h.deps);
    assert.equal(res.status, 502);
    assert.equal(h.saved.length, 1);
    assert.ok(h.saved[0].hubspot_error);
  }
});

test('missing form GUID: 503, address saved, no HubSpot call', async () => {
  const h = harness(() => new Response('{}', { status: 200 }));
  const res = await handleSignup(valid, undefined, { ...h.deps, formGuid: undefined });
  assert.equal(res.status, 503);
  assert.equal(h.calls.length, 0);
  assert.equal(h.saved.length, 1);
});

test('Supabase down: HubSpot success still returns 200; both down returns 500', async () => {
  const ok = harness(() => new Response('{}', { status: 200 }));
  const down = async () => {
    throw new Error('db down');
  };
  assert.equal((await handleSignup(valid, undefined, { ...ok.deps, save: down })).status, 200);

  const bad = harness(() => new Response('oops', { status: 500 }));
  assert.equal((await handleSignup(valid, undefined, { ...bad.deps, save: down })).status, 500);
});

test('rate limiter: allows the limit per window, then blocks, then recovers', () => {
  const allow = createRateLimiter(2, 1000);
  assert.equal(allow('1.2.3.4', 0), true);
  assert.equal(allow('1.2.3.4', 10), true);
  assert.equal(allow('1.2.3.4', 20), false);
  assert.equal(allow('5.6.7.8', 20), true);
  assert.equal(allow('1.2.3.4', 1500), true);
});

test('consent: HubSpot records exactly the words the form shows', () => {
  const consent = buildHubSpotPayload({ email: 'reader@test.example', firstname: '' }, undefined).legalConsentOptions.consent;
  assert.equal(consent.text, CONSENT_TO_PROCESS_PARTS.join(''));
  assert.equal(consent.communications[0].text, COMMUNICATIONS_TEXT);
  // The form must render those same constants, not its own copy of the wording.
  const form = readFileSync(new URL('../components/NewsletterSignup.tsx', import.meta.url), 'utf8');
  assert.match(form, /\{COMMUNICATIONS_TEXT\}/);
  for (const i of [0, 1, 2]) assert.match(form, new RegExp(`\\{CONSENT_TO_PROCESS_PARTS\\[${i}\\]\\}`));
  assert.doesNotMatch(form, /\bagree\b/i);
});

// --- Persistent Workforce destination (fenlon11/pmOS#2706) ---

const SLUG = 'pm-momentum-update';

function dual(hubspot: () => Response | Promise<Response>, pw: () => Response | Promise<Response>) {
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  const saved: SignupRow[] = [];
  const deps: SignupDeps = {
    formGuid: GUID,
    pwListSlug: SLUG,
    destination: 'both',
    fetch: (async (url: string, init: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init.body)) });
      return url === PW_SUBSCRIBE_URL ? pw() : hubspot();
    }) as typeof fetch,
    save: async (row) => {
      saved.push(row);
    },
    log: () => {},
  };
  const to = (host: 'pw' | 'hubspot') =>
    calls.filter((c) => (c.url === PW_SUBSCRIBE_URL) === (host === 'pw'));
  return { calls, saved, deps, to };
}
const ok = () => new Response('{"ok":true,"status":"pending"}', { status: 200 });
const down = () => new Response('oops', { status: 503 });

test('both: one PW and one HubSpot call, one backup row with both statuses, confirm message', async () => {
  const h = dual(ok, ok);
  const res = await handleSignup(valid, undefined, h.deps);
  assert.equal(res.status, 200);
  assert.equal(res.body.message, CONFIRM_MESSAGE);
  assert.equal(h.to('pw').length, 1);
  assert.equal(h.to('hubspot').length, 1);
  assert.deepEqual(h.to('pw')[0].body, { slug: SLUG, email: 'reader@test.example', name: 'Ada' });
  assert.equal(h.saved.length, 1);
  assert.equal(h.saved[0].hubspot_status, 200);
  assert.equal(h.saved[0].pw_status, 200);
  assert.equal(h.saved[0].pw_error, null);
});

test('hubspot or unset: PW never called, row carries no pw_* keys', async () => {
  for (const destination of ['hubspot', undefined] as const) {
    const h = dual(ok, ok);
    const res = await handleSignup(valid, undefined, { ...h.deps, destination });
    assert.equal(res.status, 200);
    assert.equal(res.body.message, SUCCESS_MESSAGE);
    assert.equal(h.to('pw').length, 0);
    assert.equal(h.to('hubspot').length, 1);
    assert.ok(!('pw_status' in h.saved[0]));
  }
});

test('pw: HubSpot never called', async () => {
  const h = dual(ok, ok);
  const res = await handleSignup(valid, undefined, { ...h.deps, destination: 'pw' });
  assert.equal(res.status, 200);
  assert.equal(res.body.message, CONFIRM_MESSAGE);
  assert.equal(h.to('hubspot').length, 0);
  assert.equal(h.to('pw').length, 1);
  assert.equal(h.saved[0].hubspot_status, null);
});

test('PW down, HubSpot up: success, pw_error recorded', async () => {
  for (const pw of [down, () => Promise.reject(new Error('ECONNRESET'))]) {
    const h = dual(ok, pw);
    const res = await handleSignup(valid, undefined, h.deps);
    assert.equal(res.status, 200);
    assert.equal(res.body.message, SUCCESS_MESSAGE);
    assert.ok(h.saved[0].pw_error);
    assert.equal(h.saved[0].hubspot_error, null);
  }
});

test('HubSpot down, PW up: success, hubspot_error recorded', async () => {
  const h = dual(down, ok);
  const res = await handleSignup(valid, undefined, h.deps);
  assert.equal(res.status, 200);
  assert.equal(res.body.message, CONFIRM_MESSAGE);
  assert.ok(h.saved[0].hubspot_error);
  assert.equal(h.saved[0].pw_error, null);
});

test('both down: the existing error', async () => {
  const h = dual(down, down);
  const res = await handleSignup(valid, undefined, h.deps);
  assert.equal(res.status, 502);
  assert.match(String(res.body.error), /try again/);
  assert.ok(h.saved[0].hubspot_error);
  assert.ok(h.saved[0].pw_error);
});

test('no PW list slug (outside production): no request leaves for PW', async () => {
  const h = dual(ok, ok);
  const res = await handleSignup(valid, undefined, { ...h.deps, pwListSlug: undefined });
  assert.equal(res.status, 200);
  assert.equal(h.to('pw').length, 0);
  assert.equal(h.saved[0].pw_error, 'PM_NEWSLETTER_PW_LIST_SLUG not set');

  const pwOnly = dual(ok, ok);
  const r2 = await handleSignup(valid, undefined, { ...pwOnly.deps, destination: 'pw', pwListSlug: undefined });
  assert.equal(r2.status, 503);
  assert.equal(pwOnly.calls.length, 0);
});

test('route: PW slug goes through the live-form guard, so preview and local send nothing to PW', () => {
  const route = readFileSync(new URL('../app/api/newsletter/route.ts', import.meta.url), 'utf8');
  assert.match(route, /pwListSlug:\s*liveFormGuid\(process\.env\.PM_NEWSLETTER_PW_LIST_SLUG\)/);
  assert.equal(liveFormGuid(SLUG, { VERCEL_ENV: 'preview' }), undefined);
  assert.equal(liveFormGuid(SLUG, {}), undefined);
});

test('destination parsing: unset or unknown goes to the live list, never to the retired one', () => {
  assert.equal(newsletterDestination(undefined), 'pw');
  assert.equal(newsletterDestination('hubspot'), 'hubspot');
  assert.equal(newsletterDestination('both'), 'both');
  assert.equal(newsletterDestination('pw'), 'pw');
  assert.equal(newsletterDestination('PW'), 'pw');
});

test('privacy page names Persistent Workforce', () => {
  const page = readFileSync(new URL('../app/privacy/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /stored in Persistent Workforce/);
});

// --- Company size (fenlon11/pmOS#3984) ---

// An absent key inserts as null (the column has no default), and keeps saving if the code deploys
// before the migration.
test('company size absent: no company_size key on the row (stored null), 200', async () => {
  const h = dual(ok, ok);
  const res = await handleSignup(valid, undefined, h.deps);
  assert.equal(res.status, 200);
  assert.equal(h.saved.length, 1);
  assert.ok(!('company_size' in h.saved[0]));
});

test('company size: each of the seven sizes is saved as sent', async () => {
  assert.deepEqual([...COMPANY_SIZES], ['1-5', '5-25', '25-50', '50-100', '100-500', '500-1000', '1000+']);
  for (const size of COMPANY_SIZES) {
    const h = dual(ok, ok);
    const res = await handleSignup({ ...valid, companySize: size }, undefined, h.deps);
    assert.equal(res.status, 200, size);
    assert.equal(h.saved[0].company_size, size);
  }
});

test('company size unknown: 400 with fields.companySize, nothing sent or saved', async () => {
  for (const size of ['7', '10-20', 'small', 5]) {
    const h = dual(ok, ok);
    const res = await handleSignup({ ...valid, companySize: size }, undefined, h.deps);
    assert.equal(res.status, 400);
    assert.equal(typeof (res.body.fields as Record<string, string>).companySize, 'string');
    assert.equal(h.calls.length, 0);
    assert.equal(h.saved.length, 0);
  }
});

test('company size "" (Prefer not to say): treated as absent, no key', async () => {
  const h = dual(ok, ok);
  const res = await handleSignup({ ...valid, companySize: '' }, undefined, h.deps);
  assert.equal(res.status, 200);
  assert.ok(!('company_size' in h.saved[0]));
});

test('company size never leaves the site: PW and HubSpot bodies are unchanged', async () => {
  const h = dual(ok, ok);
  await handleSignup({ ...valid, companySize: '5-25' }, 'abc123', h.deps);
  assert.deepEqual(h.to('pw')[0].body, { slug: SLUG, email: 'reader@test.example', name: 'Ada' });
  const hs = h.to('hubspot')[0].body as Payload;
  assert.deepEqual(
    hs.fields.map((f) => f.name),
    ['email', 'firstname', 'pm_conversion_form', 'hs_persona'],
  );
  assert.ok(!JSON.stringify(h.calls).includes('5-25'));
  assert.equal(h.saved[0].company_size, '5-25');
});

test('migration allows exactly the seven sizes or null', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261217060000_newsletter_signups_company_size.sql', import.meta.url), 'utf8');
  const listed = [...sql.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(listed, [...COMPANY_SIZES]);
  assert.match(sql, /company_size IS NULL OR company_size IN/);
  // No default, so a row that omits the key stores null.
  assert.doesNotMatch(sql.replace(/--.*$/gm, ''), /\bDEFAULT\b/i);
});

// --- Review round 1 (fenlon11/pmOS#3984): size select before Subscribe; errors on the failing field ---

test('company size: the select comes before Subscribe in the form source (DOM and tab order)', () => {
  const form = readFileSync(new URL('../components/NewsletterSignup.tsx', import.meta.url), 'utf8');
  const select = form.indexOf('name="companySize"');
  const submit = form.indexOf('type="submit"');
  assert.ok(select > 0 && submit > 0, 'both the select and the submit button are rendered');
  assert.ok(select < submit, 'the size select precedes the Subscribe button');
});

test('company size: a size error marks the select, an email or other error marks the email input', () => {
  assert.equal(errorField({ companySize: 'Please choose a company size' }), 'companySize');
  assert.equal(errorField({ email: 'Enter a valid email' }), 'email');
  assert.equal(errorField({ email: 'x', companySize: 'y' }), 'email');
  assert.equal(errorField(undefined), 'email');
  assert.equal(errorField({}), 'email');
  const form = readFileSync(new URL('../components/NewsletterSignup.tsx', import.meta.url), 'utf8');
  assert.match(form, /aria-invalid=\{error && failed === 'companySize'/);
  assert.match(form, /aria-invalid=\{error && failed === 'email'/);
});

test('company size: before the migration, a refused size still saves the row without it', async () => {
  const preMigration = (h: ReturnType<typeof harness>, message: string) => {
    h.deps.save = async (row) => {
      if ('company_size' in row) throw new Error(message);
      h.saved.push(row);
    };
  };
  // Every destination down: the backup row is the only copy, so it must land.
  const h = harness(() => new Response('oops', { status: 503 }));
  preMigration(h, "Could not find the 'company_size' column of 'newsletter_signups' in the schema cache");
  const res = await handleSignup({ ...valid, companySize: '5-25' }, undefined, h.deps);
  assert.equal(h.saved.length, 1);
  assert.equal(h.saved[0].email, valid.email);
  assert.equal('company_size' in h.saved[0], false);
  assert.notEqual(res.status, 500, 'the row landed, so the reader is not told the address was lost');
  // Any other save error is not swallowed: no retry, and with no destination the reader gets 500.
  const other = harness(() => new Response('oops', { status: 503 }));
  other.deps.save = async () => {
    throw new Error('connection reset');
  };
  const res2 = await handleSignup({ ...valid, companySize: '5-25' }, undefined, other.deps);
  assert.equal(other.saved.length, 0);
  assert.equal(res2.status, 500);
});

// fenlon11/pmOS#3994: the newsletter and consulting routes key this limiter on clientKey, so a client
// rotating addresses inside one IPv6 /64, or spoofing the leading x-forwarded-for entry under a
// constant x-real-ip, still hits the 5-per-window limit.
const rawForwardedKey = (h: Headers) => h.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';

function sixthAllowed(key: (h: Headers) => string, headers: Headers[]): boolean {
  const allow = createRateLimiter();
  return headers.map((h) => allow(key(h), 0)).at(-1)!;
}

const rotatingSlash64 = [1, 2, 3, 4, 5, 6].map((n) => new Headers({ 'x-forwarded-for': `2001:db8:1:2::${n}` }));
const spoofedForwardedFor = [1, 2, 3, 4, 5, 6].map(
  (n) => new Headers({ 'x-real-ip': '198.51.100.7', 'x-forwarded-for': `203.0.113.${n}, 198.51.100.7` }),
);

test('rate limit: rotating addresses inside one IPv6 /64 share one bucket', () => {
  assert.equal(sixthAllowed(clientKey, rotatingSlash64), false);
  assert.equal(sixthAllowed(rawForwardedKey, rotatingSlash64), true); // the pre-#3994 route key
});

test('rate limit: a constant x-real-ip wins over a spoofed leading x-forwarded-for', () => {
  assert.equal(sixthAllowed(clientKey, spoofedForwardedFor), false);
  assert.equal(sixthAllowed(rawForwardedKey, spoofedForwardedFor), true); // the pre-#3994 route key
});

// Self-audit next step after sign-up (fenlon11/pmOS#4029): plain copy, no PW mention, no price, and
// the success and confirm messages it sits under stay word-for-word.
test('self-audit next-step copy is plain and the success messages are unchanged', async () => {
  const { SELF_AUDIT_NEXT_TEXT, SELF_AUDIT_NEXT_LINK } = await import('./newsletter-copy.ts');
  for (const copy of [SELF_AUDIT_NEXT_TEXT, SELF_AUDIT_NEXT_LINK]) {
    assert.ok(copy.trim().length > 0);
    assert.ok(!copy.includes('Persistent Workforce'), copy);
    assert.ok(!copy.includes('!'), copy);
    assert.ok(!copy.includes('$'), copy);
  }
  assert.equal(SUCCESS_MESSAGE, "You're in. The next issue lands in your inbox.");
  assert.equal(CONFIRM_MESSAGE, 'Almost done. Check your inbox to confirm your subscription.');
});

test('the sign-up success state links to /self-audit outside the status element', () => {
  const src = readFileSync(new URL('../components/NewsletterSignup.tsx', import.meta.url), 'utf8');
  const done = src.slice(src.indexOf("if (state === 'done')"), src.indexOf('const inputStyle'));
  const status = done.slice(done.indexOf('role="status"'), done.indexOf('</p>'));
  assert.match(status, /\{message\}/);
  assert.doesNotMatch(status, /self-audit|SELF_AUDIT/);
  assert.equal(done.match(/href="\/self-audit"/g)?.length, 1);
});

// Funnel plumbing (campaign tags). Tracking is best effort: it rides to PW when accepted and never fails the sign-up.
const tagged = {
  ...valid,
  attribution: { utm_source: 'instagram', utm_medium: 'social', utm_campaign: 'tmu-daily', utm_content: 'reel', landing_path: '/' },
};
const pwBodies = (h: ReturnType<typeof dual>) => h.to('pw').map((c) => c.body as unknown as Record<string, string>);

// PW keeps utm_* and `landing_page`, and `landing_page` only as a web address (its docs/integrations/email.md).
test('PW gets the campaign tags and the landing page as a web address next to slug, email and name', async () => {
  const h = dual(ok, ok);
  const res = await handleSignup(tagged, undefined, { ...h.deps, destination: 'pw' });
  assert.equal(res.status, 200);
  assert.deepEqual(pwBodies(h), [
    {
      slug: SLUG, email: 'reader@test.example', name: 'Ada',
      utm_source: 'instagram', utm_medium: 'social', utm_campaign: 'tmu-daily', utm_content: 'reel',
      landing_page: 'https://persistentmomentum.com/',
    },
  ]);
});

test('PW that rejects the extra fields: one retry without them, and the sign-up still succeeds', async () => {
  let n = 0;
  const h = dual(ok, () => (n++ === 0 ? new Response('{"error":"Unknown field"}', { status: 400 }) : ok()));
  const res = await handleSignup(tagged, undefined, { ...h.deps, destination: 'pw' });
  assert.equal(res.status, 200);
  assert.equal(res.body.message, CONFIRM_MESSAGE);
  const bodies = pwBodies(h);
  assert.equal(bodies.length, 2);
  assert.equal(bodies[0].utm_source, 'instagram');
  assert.deepEqual(bodies[1], { slug: SLUG, email: 'reader@test.example', name: 'Ada' });
  assert.equal(h.saved[0].pw_status, 200);
});

test('a bad address with tags still gets its field error after the retry', async () => {
  const h = dual(ok, () => new Response('{"error":"Invalid email"}', { status: 400 }));
  const res = await handleSignup(tagged, undefined, { ...h.deps, destination: 'pw' });
  assert.equal(res.status, 400);
  assert.ok((res.body.fields as Record<string, string>).email);
  assert.equal(h.to('pw').length, 2);
});

test('no tags: no retry on a 400', async () => {
  const h = dual(ok, () => new Response('{}', { status: 400 }));
  await handleSignup(valid, undefined, { ...h.deps, destination: 'pw' });
  assert.equal(h.to('pw').length, 1);
});

test('malformed or hostile attribution never fails validation and never reaches PW', async () => {
  for (const attribution of ['x', 42, null, [], { utm_source: { a: 1 }, extra: 'drop me', utm_medium: 'm'.repeat(500) }]) {
    const h = dual(ok, ok);
    const res = await handleSignup({ ...valid, attribution }, undefined, { ...h.deps, destination: 'pw' });
    assert.equal(res.status, 200);
    const sent = pwBodies(h)[0];
    assert.equal('extra' in sent, false);
    assert.equal(typeof sent.utm_source === 'string' || sent.utm_source === undefined, true);
    if (sent.utm_medium) assert.equal(sent.utm_medium.length, 200);
  }
});
