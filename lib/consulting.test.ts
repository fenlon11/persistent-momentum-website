// Consulting inquiry logic + the /consulting no-pricing rule (fenlon11/pmOS#683). Run with
// `npm test`, after `npm run build` (the rendered-text check reads the prerendered page). fetch, the
// Supabase save and the email are stubbed; nothing here touches HubSpot, a database or Resend.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { inspect } from 'node:util';
import {
  CONVERSION_FORM,
  auditSchema,
  buildHubSpotPayload,
  handleInquiry,
  inquirySchema,
  resolveReferrer,
  withTimeout,
  type Inquiry,
  type InquiryDeps,
  type InquiryRow,
} from './consulting.ts';

const GUID = '00000000-0000-0000-0000-000000000000';

type Payload = ReturnType<typeof buildHubSpotPayload>;

function harness(
  opts: { hubspot?: () => Response; save?: (row: InquiryRow) => void; notify?: () => void; allow?: () => boolean } = {},
) {
  const calls: { url: string; body: Payload }[] = [];
  const saved: InquiryRow[] = [];
  const notified: Inquiry[] = [];
  const notifiedReferrers: string[] = [];
  const logged: unknown[][] = [];
  const warned: unknown[][] = [];
  const limiter = { calls: 0 };
  const deps: InquiryDeps = {
    formGuid: GUID,
    fetch: (async (url: string, init: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init.body)) });
      return (opts.hubspot ?? (() => new Response('{"inlineMessage":""}', { status: 200 })))();
    }) as typeof fetch,
    save: async (row) => {
      opts.save?.(row);
      saved.push(row);
    },
    notify: async (inquiry, referrer) => {
      opts.notify?.();
      notified.push(inquiry);
      notifiedReferrers.push(referrer);
    },
    siteOrigin: 'https://persistentmomentum.com',
    allow: () => {
      limiter.calls++;
      return opts.allow?.() ?? true;
    },
    log: (...args) => logged.push(args),
    warn: (...args) => warned.push(args),
  };
  return { calls, saved, notified, notifiedReferrers, logged, warned, limiter, deps };
}

const valid = {
  firstname: 'Ada',
  lastname: 'Lovelace',
  email: 'ada@test.example',
  company: 'Analytical Engines',
  role: 'COO',
  companySize: '25-50',
  need: 'both',
  message: 'Our CRM and our reporting do not agree with each other.',
  pageUri: 'https://persistentmomentum.com/consulting',
  pageName: 'Consulting',
};

test('valid inquiry: 200, Supabase row, one stamped HubSpot submission, one notification', async () => {
  const h = harness();
  const res = await handleInquiry(valid, 'hutk123', h.deps);

  assert.equal(res.status, 200);
  assert.equal(res.body.message, "Thanks. We'll be in touch soon.");
  assert.deepEqual(h.saved, [
    {
      name: 'Ada Lovelace',
      email: 'ada@test.example',
      message: valid.message,
      company: 'Analytical Engines',
      role: 'COO',
      company_size: '25-50',
      need: 'both',
      source: 'consulting',
      referrer: 'direct',
    },
  ]);
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].url, `https://api.hsforms.com/submissions/v3/integration/submit/247620603/${GUID}`);
  const p = h.calls[0].body;
  assert.deepEqual(
    p.fields.map((f) => [f.objectTypeId, f.name, f.value]),
    [
      ['0-1', 'firstname', 'Ada'],
      ['0-1', 'lastname', 'Lovelace'],
      ['0-1', 'email', 'ada@test.example'],
      ['0-1', 'company', 'Analytical Engines'],
      ['0-1', 'jobtitle', 'COO'],
      ['0-1', 'numemployees', '25-50'],
      ['0-1', 'message', `Need: Both\n\n${valid.message}`],
      ['0-1', 'pm_conversion_form', CONVERSION_FORM],
    ],
  );
  assert.equal(CONVERSION_FORM, 'consulting_inquiry');
  assert.deepEqual(p.context, { hutk: 'hutk123', pageUri: valid.pageUri, pageName: 'Consulting' });
  assert.equal(p.legalConsentOptions.consent.consentToProcess, true);
  assert.equal(h.notified.length, 1);
});

// Referrer (fenlon11/pmOS#3655): which page sent the visitor; `source` stays 'consulting'.
const SITE = 'https://persistentmomentum.com';

test('resolveReferrer: a valid from wins over any referrer', () => {
  for (const from of ['self-audit', 'article', 'newsletter', 'case-study', 'home', 'other-page', 'external', 'direct']) {
    assert.equal(resolveReferrer({ from, referrer: 'https://google.com/', siteOrigin: SITE }), from);
  }
});

test('resolveReferrer: same-site paths map to their page kind', () => {
  const cases: [string, string][] = [
    [`${SITE}/self-audit`, 'self-audit'],
    [`${SITE}/news/2026-11-09-mistral-studio-managed-agents`, 'article'],
    [`${SITE}/guides/how-persistent-momentum-publishes-ai-news-weekly`, 'article'],
    [`${SITE}/newsletter`, 'newsletter'],
    [`${SITE}/`, 'home'],
    [SITE, 'home'],
    [`${SITE}/about`, 'other-page'],
    [`${SITE}/news`, 'other-page'],
    ['https://www.persistentmomentum.com/self-audit?x=1', 'self-audit'],
  ];
  for (const [referrer, want] of cases) assert.equal(resolveReferrer({ referrer, siteOrigin: SITE }), want, referrer);
});

test('resolveReferrer: unknown from is ignored; external, empty and junk referrers', () => {
  assert.equal(resolveReferrer({ from: 'evil<script>', siteOrigin: SITE }), 'direct');
  assert.equal(resolveReferrer({ from: 'evil', referrer: `${SITE}/newsletter`, siteOrigin: SITE }), 'newsletter');
  assert.equal(resolveReferrer({ referrer: 'https://news.ycombinator.com/item?id=1', siteOrigin: SITE }), 'external');
  assert.equal(resolveReferrer({ referrer: '', siteOrigin: SITE }), 'direct');
  assert.equal(resolveReferrer({ siteOrigin: SITE }), 'direct');
  assert.equal(resolveReferrer({ referrer: 'not a url', siteOrigin: SITE }), 'direct');
});

test('handleInquiry saves the resolved referrer with source consulting, and the email gets it', async () => {
  const h = harness();
  const res = await handleInquiry({ ...valid, from: 'self-audit' }, undefined, h.deps);
  assert.equal(res.status, 200);
  assert.equal(h.saved[0].source, 'consulting');
  assert.equal(h.saved[0].referrer, 'self-audit');
  assert.deepEqual(h.notifiedReferrers, ['self-audit']);

  const article = harness();
  await handleInquiry({ ...valid, referrer: `${SITE}/news/some-story` }, undefined, article.deps);
  assert.equal(article.saved[0].referrer, 'article');
  assert.equal(article.saved[0].source, 'consulting');
});

test('an unknown, oversized or wrong-typed from/referrer never reaches the row or fails the lead', async () => {
  for (const hint of [{ from: 'promo-2026' }, { from: 'x'.repeat(500) }, { from: 42 }, { referrer: 'y'.repeat(5000) }]) {
    const h = harness();
    const res = await handleInquiry({ ...valid, ...hint }, undefined, h.deps);
    assert.equal(res.status, 200, JSON.stringify(hint).slice(0, 40));
    assert.equal(h.saved[0].referrer, 'direct');
    assert.ok(!Object.values(h.saved[0]).includes('promo-2026'));
  }
});

test('HubSpot payload is unchanged by from/referrer (fields and context snapshot)', () => {
  const plain = buildHubSpotPayload(inquirySchema.parse(valid), 'hutk123');
  const hinted = buildHubSpotPayload(
    inquirySchema.parse({ ...valid, from: 'self-audit', referrer: `${SITE}/self-audit` }),
    'hutk123',
  );
  const snapshot = {
    fields: [
      { objectTypeId: '0-1', name: 'firstname', value: 'Ada' },
      { objectTypeId: '0-1', name: 'lastname', value: 'Lovelace' },
      { objectTypeId: '0-1', name: 'email', value: 'ada@test.example' },
      { objectTypeId: '0-1', name: 'company', value: 'Analytical Engines' },
      { objectTypeId: '0-1', name: 'jobtitle', value: 'COO' },
      { objectTypeId: '0-1', name: 'numemployees', value: '25-50' },
      { objectTypeId: '0-1', name: 'message', value: `Need: Both\n\n${valid.message}` },
      { objectTypeId: '0-1', name: 'pm_conversion_form', value: 'consulting_inquiry' },
    ],
    context: { hutk: 'hutk123', pageUri: valid.pageUri, pageName: 'Consulting' },
  };
  for (const p of [plain, hinted]) {
    assert.equal(JSON.stringify({ fields: p.fields, context: p.context }), JSON.stringify(snapshot));
  }
  assert.equal(JSON.stringify({ ...hinted, submittedAt: '' }), JSON.stringify({ ...plain, submittedAt: '' }));
});

test('no role: jobtitle is not sent and the row stores null', async () => {
  const h = harness();
  const res = await handleInquiry({ ...valid, role: '' }, undefined, h.deps);
  assert.equal(res.status, 200);
  assert.equal(h.saved[0].role, null);
  assert.ok(!h.calls[0].body.fields.some((f) => f.name === 'jobtitle'));
  assert.deepEqual(h.calls[0].body.context, { pageUri: valid.pageUri, pageName: 'Consulting' });
});

test('invalid input: 400 with field errors, no side effects', async () => {
  const h = harness();
  const res = await handleInquiry(
    { ...valid, email: 'nope', message: 'too short', companySize: '10-20', need: 'pricing', firstname: '' },
    undefined,
    h.deps,
  );
  assert.equal(res.status, 400);
  const fields = res.body.fields as Record<string, string>;
  assert.deepEqual(Object.keys(fields).sort(), ['companySize', 'email', 'firstname', 'message', 'need']);
  assert.equal(h.saved.length + h.calls.length + h.notified.length, 0);
});

test('missing fields get the same message as empty ones', async () => {
  const h = harness();
  const res = await handleInquiry({}, undefined, h.deps);
  const fields = res.body.fields as Record<string, string>;
  assert.equal(fields.firstname, 'Please enter your first name');
  assert.equal(fields.email, 'Please enter a valid work email');
  assert.equal(fields.message, 'Please tell us a bit more (at least 20 characters)');
});

test('non-object body: 400', async () => {
  const h = harness();
  const res = await handleInquiry(null, undefined, h.deps);
  assert.equal(res.status, 400);
});

test('honeypot filled: 200 with no side effects', async () => {
  const h = harness();
  const res = await handleInquiry({ ...valid, website: 'http://spam.example' }, undefined, h.deps);
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(h.saved.length + h.calls.length + h.notified.length, 0);
});

test('HubSpot failure keeps the Supabase insert and still returns 200', async () => {
  const h = harness({ hubspot: () => new Response('{"status":"error"}', { status: 500 }) });
  const res = await handleInquiry(valid, undefined, h.deps);
  assert.equal(res.status, 200);
  assert.equal(h.saved.length, 1);
  assert.equal(h.notified.length, 1);
  assert.ok(h.logged.some((l) => String(l[0]).includes('HubSpot')));
});

test('missing form GUID keeps the Supabase insert and still returns 200', async () => {
  const h = harness();
  h.deps.formGuid = undefined;
  const res = await handleInquiry(valid, undefined, h.deps);
  assert.equal(res.status, 200);
  assert.equal(h.saved.length, 1);
  assert.equal(h.calls.length, 0);
});

test('notification failure still returns 200', async () => {
  const h = harness({
    notify: () => {
      throw new Error('resend down');
    },
  });
  const res = await handleInquiry(valid, undefined, h.deps);
  assert.equal(res.status, 200);
  assert.equal(h.saved.length, 1);
  assert.equal(h.calls.length, 1);
});

test('Supabase failure with HubSpot success: 200, the lead is in HubSpot', async () => {
  const h = harness({
    save: () => {
      throw new Error('db down');
    },
  });
  const res = await handleInquiry(valid, undefined, h.deps);
  assert.equal(res.status, 200);
  assert.equal(h.calls.length, 1);
});

test('Supabase and HubSpot both failing: 500', async () => {
  const h = harness({
    save: () => {
      throw new Error('db down');
    },
    hubspot: () => new Response('', { status: 503 }),
  });
  const res = await handleInquiry(valid, undefined, h.deps);
  assert.equal(res.status, 500);
});

test('HubSpot 400 echoing the email: the logged error carries status and codes, never the email', async () => {
  const body = JSON.stringify({
    status: 'error',
    message: 'The request is not valid',
    errors: [{ message: `Email address ${valid.email} is invalid`, errorType: 'INVALID_EMAIL' }],
  });
  const h = harness({ hubspot: () => new Response(body, { status: 400 }) });
  const res = await handleInquiry(valid, undefined, h.deps);
  assert.equal(res.status, 200);
  const logged = inspect(h.logged, { depth: 10 });
  assert.match(logged, /HubSpot 400/);
  assert.match(logged, /INVALID_EMAIL/);
  assert.ok(!logged.includes(valid.email), `email leaked into log: ${logged}`);
});

test('HubSpot fetch that never resolves is abandoned at the timeout; the inquiry is still saved', async () => {
  const h = harness();
  // Like the real fetch: hangs until its signal aborts.
  h.deps.fetch = ((_url: string, init: RequestInit) =>
    new Promise((_, reject) => init.signal?.addEventListener('abort', () => reject(init.signal?.reason)))) as typeof fetch;
  h.deps.timeoutMs = 50;
  const started = Date.now();
  const res = await handleInquiry(valid, undefined, h.deps);
  assert.ok(Date.now() - started < 2000);
  assert.equal(res.status, 200);
  assert.equal(h.saved.length, 1);
  assert.ok(h.logged.some((l) => String(l[0]).includes('HubSpot')));
});

test('withTimeout rejects a call that never settles, and passes through one that does', async () => {
  await assert.rejects(withTimeout(new Promise(() => {}), 20, 'Resend'), /Resend timed out after 20ms/);
  assert.equal(await withTimeout(Promise.resolve('ok'), 20, 'Resend'), 'ok');
});

test('pageUri accepts http(s) only', async () => {
  for (const pageUri of ['javascript:alert(1)', 'data:text/html,hi']) {
    const h = harness();
    const res = await handleInquiry({ ...valid, pageUri }, undefined, h.deps);
    assert.equal(res.status, 400, pageUri);
    assert.ok((res.body.fields as Record<string, string>).pageUri, pageUri);
    assert.equal(h.saved.length + h.calls.length, 0);
  }
  for (const pageUri of ['https://persistentmomentum.com/consulting', 'http://localhost:3000/consulting']) {
    const res = await handleInquiry({ ...valid, pageUri }, undefined, harness().deps);
    assert.equal(res.status, 200, pageUri);
  }
});

test('rate limit: validation failures and honeypot hits never consume a slot', async () => {
  const h = harness();
  await handleInquiry({ ...valid, email: 'nope' }, undefined, h.deps);
  await handleInquiry({ ...valid, website: 'http://spam.example' }, undefined, h.deps);
  assert.equal(h.limiter.calls, 0);
  await handleInquiry(valid, undefined, h.deps);
  assert.equal(h.limiter.calls, 1);
});

test('rate limit exceeded: 429 with no side effects', async () => {
  const h = harness({ allow: () => false });
  const res = await handleInquiry(valid, undefined, h.deps);
  assert.equal(res.status, 429);
  assert.deepEqual(res.body, { error: 'Too many attempts. Please try again in a few minutes.' });
  assert.equal(h.saved.length + h.calls.length + h.notified.length, 0);
});

// Self-audit carried into the inquiry (fenlon11/pmOS#3656): saved to Supabase, never sent to HubSpot.
const audit = { total: 41, max: 60, band: 'heavy', topThree: ['Lead follow-up', 'Collections', 'Invoicing'] };

test('audit schema accepts a valid audit and rejects an unknown job, an unknown band and a total above max', () => {
  assert.ok(auditSchema.safeParse(audit).success);
  assert.ok(auditSchema.safeParse({ ...audit, topThree: [] }).success);
  for (const bad of [
    { ...audit, topThree: ['Lead follow-up', 'Mow the lawn'] },
    { ...audit, band: 'extreme' },
    { ...audit, total: 61 },
    { ...audit, total: -1 },
    { ...audit, total: 4.5 },
    { ...audit, max: 100 },
    { ...audit, topThree: ['Lead follow-up', 'Collections', 'Invoicing', 'Quoting'] },
    { ...audit, band: 'light' },
    { ...audit, topThree: ['Invoicing', 'Invoicing'] },
  ]) {
    assert.equal(auditSchema.safeParse(bad).success, false, JSON.stringify(bad));
  }
});

test('an invalid audit is dropped: the lead is still saved, without audit columns', async () => {
  for (const bad of [{ ...audit, band: 'extreme' }, { ...audit, total: 99 }, 'junk']) {
    const h = harness();
    const res = await handleInquiry({ ...valid, audit: bad }, undefined, h.deps);
    assert.equal(res.status, 200, JSON.stringify(bad));
    assert.equal(h.saved.length, 1);
    assert.ok(!('audit_score' in h.saved[0]));
    assert.equal(h.notified[0].audit, undefined);
  }
});

test('with an audit: the row stores score, band and top three; HubSpot gets the same payload as without', async () => {
  const withAudit = harness();
  const without = harness();
  assert.equal((await handleInquiry({ ...valid, audit }, 'hutk123', withAudit.deps)).status, 200);
  assert.equal((await handleInquiry(valid, 'hutk123', without.deps)).status, 200);

  assert.equal(withAudit.saved[0].audit_score, 41);
  assert.equal(withAudit.saved[0].audit_band, 'heavy');
  assert.deepEqual(withAudit.saved[0].audit_top_three, ['Lead follow-up', 'Collections', 'Invoicing']);
  assert.ok(!('audit_score' in without.saved[0]));
  assert.ok(!('audit_band' in without.saved[0]));
  assert.ok(!('audit_top_three' in without.saved[0]));

  const strip = (p: Payload) => ({ ...p, submittedAt: '' });
  assert.deepEqual(strip(withAudit.calls[0].body), strip(without.calls[0].body));
  assert.doesNotMatch(JSON.stringify(strip(withAudit.calls[0].body)), /audit|Lead follow-up|heavy|\b41\b/i);
  assert.deepEqual(withAudit.notified[0].audit, audit);
});

test('audit columns missing: the save is retried once without them, so the lead row is kept', async () => {
  let attempts = 0;
  const h = harness({
    save: (row) => {
      attempts++;
      if ('audit_score' in row) throw new Error("Could not find the 'audit_band' column of 'contact_submissions' in the schema cache");
    },
  });
  const res = await handleInquiry({ ...valid, audit }, undefined, h.deps);
  assert.equal(res.status, 200);
  assert.equal(attempts, 2);
  assert.equal(h.saved.length, 1);
  assert.ok(!('audit_score' in h.saved[0]));
  assert.equal(h.saved[0].email, valid.email);
  assert.deepEqual(h.notified[0].audit, audit);
});

test('audit columns missing: the retried row still carries the referrer and source consulting', async () => {
  const h = harness({
    save: (row) => {
      if ('audit_score' in row) throw new Error("Could not find the 'audit_band' column of 'contact_submissions' in the schema cache");
    },
  });
  const res = await handleInquiry({ ...valid, audit, from: 'self-audit' }, undefined, h.deps);
  assert.equal(res.status, 200);
  assert.equal(h.saved.length, 1);
  assert.ok(!('audit_score' in h.saved[0]));
  assert.equal(h.saved[0].referrer, 'self-audit');
  assert.equal(h.saved[0].source, 'consulting');
});

test('a malformed site origin costs only the hint, never the lead', async () => {
  assert.equal(resolveReferrer({ referrer: 'https://persistentmomentum.com/news/x', siteOrigin: '' }), 'direct');
  assert.equal(resolveReferrer({ from: 'article', referrer: 'https://persistentmomentum.com/', siteOrigin: '' }), 'article');
  const h = harness();
  h.deps.siteOrigin = '';
  const res = await handleInquiry({ ...valid, referrer: 'https://persistentmomentum.com/news/x' }, undefined, h.deps);
  assert.equal(res.status, 200);
  assert.equal(h.saved[0].referrer, 'direct');
  assert.equal(h.saved[0].source, 'consulting');
});

test('same-site is judged by host and port, so a non-localhost address still maps articles', () => {
  const site = 'https://100.64.0.1:3000';
  assert.equal(resolveReferrer({ referrer: 'http://100.64.0.1:3000/news/a-story', siteOrigin: site }), 'article');
  assert.equal(resolveReferrer({ referrer: 'http://localhost:3000/news/a-story', siteOrigin: site }), 'external');
});

test('with an audit, a save error that is not a missing column is not retried (it may have committed)', async () => {
  let attempts = 0;
  const h = harness({
    save: () => {
      attempts++;
      throw new Error('fetch failed');
    },
  });
  assert.equal((await handleInquiry({ ...valid, audit }, undefined, h.deps)).status, 200);
  assert.equal(attempts, 1);
  assert.equal(h.saved.length, 0);
});

test('a save failure without an audit is not retried; both saves failing with an audit counts as unsaved', async () => {
  let attempts = 0;
  const plain = harness({
    save: () => {
      attempts++;
      throw new Error('down');
    },
  });
  await handleInquiry(valid, undefined, plain.deps);
  assert.equal(attempts, 1);

  let downAttempts = 0;
  const down = harness({
    hubspot: () => new Response('err', { status: 500 }),
    save: (row) => {
      downAttempts++;
      throw new Error('audit_score' in row ? 'column "audit_score" of relation "contact_submissions" does not exist' : 'down');
    },
  });
  assert.equal((await handleInquiry({ ...valid, audit }, undefined, down.deps)).status, 500);
  assert.equal(downAttempts, 2);
});

test('audit columns missing on both attempts: unsaved, and with HubSpot down the request is 500', async () => {
  let attempts = 0;
  const h = harness({
    hubspot: () => new Response('err', { status: 500 }),
    save: () => {
      attempts++;
      throw new Error("Could not find the 'audit_score' column of 'contact_submissions' in the schema cache");
    },
  });
  assert.equal((await handleInquiry({ ...valid, audit }, undefined, h.deps)).status, 500);
  assert.equal(attempts, 2);
  assert.equal(h.saved.length, 0);
  assert.ok(h.logged.some((args) => args[0] === '[consulting] Supabase save without audit failed'));
  assert.equal(h.warned.length, 0);
});

test('a missing column that is not an audit column is not retried and logs as an error', async () => {
  for (const message of [
    "Could not find the 'utm_source' column of 'contact_submissions' in the schema cache",
    'column "utm_source" of relation "contact_submissions" does not exist',
  ]) {
    let attempts = 0;
    const h = harness({
      hubspot: () => new Response('err', { status: 500 }),
      save: () => {
        attempts++;
        throw new Error(message);
      },
    });
    assert.equal((await handleInquiry({ ...valid, audit }, undefined, h.deps)).status, 500);
    assert.equal(attempts, 1, message);
    assert.ok(h.logged.some((args) => args[0] === '[consulting] Supabase save failed'));
    assert.equal(h.warned.length, 0);
  }
});

test('a save recovered without the audit columns logs a warning, not a save failure', async () => {
  const h = harness({
    save: (row) => {
      if ('audit_score' in row) throw new Error('column "audit_top_three" of relation "contact_submissions" does not exist');
    },
  });
  assert.equal((await handleInquiry({ ...valid, audit }, undefined, h.deps)).status, 200);
  assert.equal(h.saved.length, 1);
  assert.equal(h.warned.length, 1);
  assert.equal(h.warned[0][0], '[consulting] saved without audit columns');
  assert.ok(!h.logged.some((args) => String(args[0]).includes('Supabase save')));
});

// Rendered-text rules: no pricing anywhere on /consulting, and the hero leads with the outcome.
const html = path.resolve(import.meta.dirname, '../.next/server/app/consulting.html');

test('/consulting renders both practice areas and no pricing terms', () => {
  assert.ok(fs.existsSync(html), `no ${html}: run \`npm run build\` before \`npm test\``);
  const raw = fs.readFileSync(html, 'utf8');
  // The hero leads with the owner's outcome (fenlon11/pmOS#3368): the first <h1> names follow-up,
  // pipeline and reporting, and comes before the practice cards.
  const h1 = raw.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  assert.ok(h1, 'no <h1> on /consulting');
  const h1Text = h1[1].replace(/<[^>]+>/g, ' ');
  for (const word of [/follow-up/i, /pipeline/i, /reporting/i]) assert.match(h1Text, word);
  assert.ok(h1.index! < raw.indexOf('Business systems'), '<h1> must come before "Business systems"');
  const text = raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, ' ');
  assert.match(text, /Business systems/);
  assert.match(text, /AI systems/);
  for (const term of [/\$/, /\bprice/i, /\bpricing\b/i, /per hour/i, /starting at/i]) {
    assert.doesNotMatch(text, term);
  }
});
