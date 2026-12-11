import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { supabaseAdmin } from '@/lib/supabase';
import { BAND_TITLES, handleInquiry, NEEDS, TIMEOUT_MS, withTimeout, type Inquiry, type InquiryRow, type Referrer } from '@/lib/consulting';
import { createRateLimiter } from '@/lib/newsletter';
import { liveFormGuid } from '@/lib/live-forms';

// Consulting inquiry → Supabase + HubSpot form + email notification (fenlon11/pmOS#683). Logic
// lives in lib/consulting.ts so it can be unit-tested without Next.
const allow = createRateLimiter();

async function save(row: InquiryRow) {
  if (!supabaseAdmin) throw new Error('Supabase not configured');
  const { error } = await supabaseAdmin.from('contact_submissions').insert([row]);
  if (error) throw new Error(error.message);
}

async function notify(inquiry: Inquiry, referrer: Referrer) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFICATION_EMAIL;
  if (!key || !to) throw new Error('RESEND_API_KEY or NOTIFICATION_EMAIL not set');
  const send = new Resend(key).emails.send({
    from: 'Persistent Momentum <noreply@persistentmomentum.com>',
    to,
    replyTo: inquiry.email,
    subject: `Consulting inquiry: ${inquiry.firstname} ${inquiry.lastname}, ${inquiry.company}`,
    text: [
      `Name: ${inquiry.firstname} ${inquiry.lastname}`,
      `Email: ${inquiry.email}`,
      `Company: ${inquiry.company}`,
      `Role: ${inquiry.role || '-'}`,
      `Company size: ${inquiry.companySize}`,
      `Need: ${NEEDS[inquiry.need]}`,
      ...(inquiry.audit
        ? [`Self-audit: ${inquiry.audit.total} / ${inquiry.audit.max}, ${BAND_TITLES[inquiry.audit.band]}`]
        : []),
      ...(inquiry.audit?.topThree.length ? [`Top three jobs: ${inquiry.audit.topThree.join(', ')}`] : []),
      `Came from: ${referrer}`,
      '',
      inquiry.message,
    ].join('\n'),
  });
  const { error } = await withTimeout(send, TIMEOUT_MS, 'Resend');
  if (error) throw new Error(error.message);
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Validation failed', fields: { form: 'Invalid request' } }, { status: 400 });
  }

  const result = await handleInquiry(body, request.cookies.get('hubspotutk')?.value, {
    formGuid: liveFormGuid(process.env.HUBSPOT_PM_CONSULTING_FORM_GUID),
    fetch,
    save,
    notify,
    allow: () => allow(ip),
    // The host the browser asked for: behind a proxy or `next start` on another address, nextUrl.origin can
    // read localhost while the page (and its referrer) is on the real host. A proxy chain lists hosts; the
    // first is the client's.
    siteOrigin: `https://${(request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? request.nextUrl.host).split(',')[0].trim()}`,
  });
  return NextResponse.json(result.body, { status: result.status });
}
