'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import {
  COMMUNICATIONS_TEXT,
  CONSENT_TO_PROCESS_PARTS,
  errorField,
  NEWSLETTER_NAME,
  SELF_AUDIT_NEXT_LINK,
  SELF_AUDIT_NEXT_TEXT,
  SUCCESS_MESSAGE,
} from '@/lib/newsletter-copy';
import { COMPANY_SIZES } from '@/lib/company-sizes';
import { currentAttribution } from '@/lib/attribution';

// Newsletter signup (fenlon11/pmOS#682). Posts to /api/newsletter, which submits to the PM
// HubSpot form and keeps a Supabase backup. `tone` follows the section background: dark for the
// home hero and footer, light for article and /newsletter slots. `compact` drops the first-name
// field (footer). `emailOnly` drops the optional first name and company size too: one field and a button,
// for the pages that promise a short form (/newsletter, home).
export default function NewsletterSignup({
  tone = 'dark',
  compact = false,
  emailOnly = false,
}: {
  tone?: 'dark' | 'light';
  compact?: boolean;
  emailOnly?: boolean;
}) {
  const dark = tone === 'dark';
  const id = useId();
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState<'email' | 'companySize'>('email');
  const [message, setMessage] = useState<string>(SUCCESS_MESSAGE);
  const statusRef = useRef<HTMLParagraphElement>(null);

  // The form unmounts on success, so keyboard and screen-reader users would be left on nothing: move focus
  // to the message that says what happens next.
  useEffect(() => {
    if (state === 'done') statusRef.current?.focus();
  }, [state]);

  function focusField(field: 'email' | 'companySize') {
    document.getElementById(`${id}-${field === 'email' ? 'email' : 'company-size'}`)?.focus();
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const companySize = data.get('companySize');
    // A plain mistake is caught before the round trip (the form is noValidate so the message is ours).
    if (!/^\S+@\S+\.\S+$/.test(String(data.get('email') ?? '').trim())) {
      setFailed('email');
      setError('Please enter a valid email address');
      focusField('email');
      return;
    }
    setState('sending');
    setError(null);
    setFailed('email');
    try {
      // Campaign tags kept for this tab (components/AttributionCapture.tsx); a load straight onto this page
      // that has not been stored yet falls back to its own URL.
      const attribution = currentAttribution(window);
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.get('email'),
          firstname: data.get('firstname') ?? '',
          website: data.get('website') ?? '',
          pageUri: window.location.href,
          pageName: document.title,
          attribution,
          // Optional (fenlon11/pmOS#3984): sent only when the reader picked a size.
          ...(companySize ? { companySize } : {}),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        if (typeof json.message === 'string') setMessage(json.message);
        setState('done');
        return;
      }
      const field = errorField(json.fields);
      setFailed(field);
      setError(json.fields?.email ?? Object.values(json.fields ?? {})[0] ?? json.error ?? 'Something went wrong. Please try again.');
      focusField(field);
    } catch {
      setError('Something went wrong. Please try again.');
    }
    setState('idle');
  }

  const muted = dark ? 'rgba(168,197,255,0.7)' : 'var(--color-text-dark-muted)';
  const linkColor = dark ? 'var(--color-ice)' : 'var(--color-primary)';

  if (state === 'done') {
    // The next step sits outside the status element, so screen readers announce only the message
    // (fenlon11/pmOS#4029).
    return (
      <div className="w-full max-w-xl">
        <p
          ref={statusRef}
          tabIndex={-1}
          role="status"
          className="text-lg font-semibold outline-none"
          style={{ color: dark ? 'var(--color-glow-white)' : 'var(--color-text-dark)' }}
        >
          {message}
        </p>
        <p className="mt-3 text-base" style={{ color: muted }}>
          {SELF_AUDIT_NEXT_TEXT}{' '}
          <Link href="/self-audit" className="font-semibold underline underline-offset-2" style={{ color: linkColor }}>
            {SELF_AUDIT_NEXT_LINK}
          </Link>
        </p>
      </div>
    );
  }

  const labelClass = 'mb-1.5 block text-sm font-medium';
  // A visible focus ring on every control, light on the dark tone and electric on the light one.
  const fieldClass = `w-full min-w-0 px-4 py-3.5 text-base placeholder:text-current/70 focus-visible:outline-2 focus-visible:outline-offset-2 ${
    dark ? 'focus-visible:outline-[var(--color-ice)]' : 'focus-visible:outline-[var(--color-electric)]'
  }`;
  const inputStyle = {
    background: dark ? 'rgba(230,238,255,0.08)' : 'var(--color-bg-light-card)',
    border: dark ? '1px solid rgba(168,197,255,0.28)' : '1px solid var(--color-border)',
    borderRadius: 'var(--radius)',
    color: dark ? 'var(--color-glow-white)' : 'var(--color-text-dark)',
  };

  // HubSpot's collected-forms script skips forms marked data-hs-do-not-collect. This form already posts to
  // HubSpot's forms API, so capturing it too counted each signup twice and set the contact to lead (2026-10-22).
  return (
    <form onSubmit={onSubmit} aria-label={`Subscribe to ${NEWSLETTER_NAME}`} className="w-full max-w-xl" noValidate data-hs-do-not-collect="true">
      {/* Honeypot: off-screen, skipped by keyboard and screen readers. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {/* Compact forms sit in narrow columns (footer, article summary): stay stacked until lg, or the
          email field collapses to ~80px at 640px beside the fixed-width button. */}
      <div className={`flex flex-col gap-3 ${compact ? 'lg:flex-row' : 'sm:flex-row'}`}>
        {!compact && !emailOnly && (
          <div className="sm:w-36">
            <label htmlFor={`${id}-firstname`} className={labelClass} style={{ color: muted }}>
              First name (optional)
            </label>
            <input
              id={`${id}-firstname`}
              name="firstname"
              type="text"
              autoComplete="given-name"
              className={`${fieldClass} sm:w-36`}
              style={inputStyle}
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <label htmlFor={`${id}-email`} className={labelClass} style={{ color: muted }}>
            Email address
          </label>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@company.com"
            aria-invalid={error && failed === 'email' ? true : undefined}
            aria-describedby={error && failed === 'email' ? `${id}-error` : undefined}
            className={fieldClass}
            style={inputStyle}
          />
        </div>
      </div>

      {/* The optional size sits before Subscribe, on screen and in tab order, so a reader passes it
          before submitting (fenlon11/pmOS#3984). */}
      <div className={`mt-3 flex flex-col gap-3 ${compact || emailOnly ? 'lg:flex-row lg:items-end' : 'sm:flex-row sm:items-end'}`}>
        {!emailOnly && (
        <div className="min-w-0 flex-1">
          <label htmlFor={`${id}-company-size`} className={labelClass} style={{ color: muted }}>
            Company size (optional)
          </label>
          <select
            id={`${id}-company-size`}
            name="companySize"
            defaultValue=""
            aria-invalid={error && failed === 'companySize' ? true : undefined}
            aria-describedby={error && failed === 'companySize' ? `${id}-error` : undefined}
            className={fieldClass}
            style={{ ...inputStyle, colorScheme: dark ? 'dark' : 'light' }}
          >
            <option value="">Prefer not to say</option>
            {COMPANY_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
        )}
        <button
          type="submit"
          disabled={state === 'sending'}
          className={`inline-flex items-center justify-center text-base font-semibold px-7 py-3.5 text-white disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 ${
            dark ? 'focus-visible:outline-[var(--color-ice)]' : 'focus-visible:outline-[var(--color-electric)]'
          }`}
          style={{ background: 'var(--color-electric)', borderRadius: 'var(--radius)' }}
        >
          {state === 'sending' ? 'Subscribing…' : 'Subscribe'}
        </button>
      </div>

      {error && (
        <p id={`${id}-error`} role="alert" className="mt-3 text-sm font-semibold" style={{ color: dark ? 'var(--color-error-on-dark)' : 'var(--color-error)' }}>
          {error}
        </p>
      )}
      <p className="mt-3 text-sm" style={{ color: muted }}>
        Free. {COMMUNICATIONS_TEXT} {CONSENT_TO_PROCESS_PARTS[0]}
        <Link href="/privacy" className="underline underline-offset-2" style={{ color: linkColor }}>
          {CONSENT_TO_PROCESS_PARTS[1]}
        </Link>
        {CONSENT_TO_PROCESS_PARTS[2]}
      </p>
    </form>
  );
}
