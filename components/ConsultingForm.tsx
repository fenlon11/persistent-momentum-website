'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import {
  BAND_TITLES,
  COMPANY_SIZES,
  INTRO_CALL_URL,
  NEEDS,
  SUCCESS_MESSAGE,
  auditSchema,
  inquirySchema,
  type Audit,
} from '@/lib/consulting';
import { AUDIT_STORAGE_KEY } from '@/lib/self-audit';
import { previousPath } from '@/components/PreviousPath';
import { entryTag } from '@/lib/previous-path';

// Consulting inquiry form (fenlon11/pmOS#683). Posts to /api/consulting, which validates with the
// same schema.
const formSchema = inquirySchema.omit({ pageUri: true, pageName: true, audit: true, from: true, referrer: true });
type FormInput = z.input<typeof formSchema>;
type FormOutput = z.output<typeof formSchema>;

const FALLBACK_MESSAGE = 'Something went wrong. Email info@persistentmomentum.com.';

const fieldShell = 'w-full px-4 py-3 text-base transition-colors focus:outline-none';

const fieldStyle = {
  background: 'var(--color-bg)',
  border: '1px solid var(--color-border)',
  color: 'var(--color-text-dark)',
  borderRadius: 'var(--radius)',
};

const labelClass = 'mb-2 block text-sm font-medium';
const labelStyle = { color: 'var(--color-text-dark)' };

// The self-audit score handed over by /self-audit (fenlon11/pmOS#3656). Anything that does not
// pass auditSchema is ignored.
function readStoredAudit(): Audit | null {
  try {
    const parsed = auditSchema.safeParse(JSON.parse(sessionStorage.getItem(AUDIT_STORAGE_KEY) ?? 'null'));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function clearStoredAudit() {
  try {
    sessionStorage.removeItem(AUDIT_STORAGE_KEY);
  } catch {
    // Storage blocked: nothing was stored.
  }
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-red-600">{message}</p> : null;
}

export default function ConsultingForm() {
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info' | null; message: string }>({
    type: null,
    message: '',
  });
  const [audit, setAudit] = useState<Audit | null>(null);
  const [from, setFrom] = useState<string>();

  useEffect(() => {
    // The link's ?from= is read once, then dropped from the address bar so a bookmark or share of this
    // page does not carry it (fenlon11/pmOS#3803). The entry's whole state is passed back: on a first load
    // this runs before Next.js patches replaceState, so a bare null would drop its keys. The tag is kept on
    // the entry's state, so Back to the stripped URL still sends it (fenlon11/pmOS#3861).
    const tag = entryTag(window.location.href, window.history.state);
    if (tag.url) window.history.replaceState(tag.state, '', tag.url);
    if (tag.from !== null) setFrom(tag.from);
  }, []);

  useEffect(() => {
    // Re-read on a back/forward-cache restore too: the audit page clears the key when an answer changes.
    const load = () => setAudit(readStoredAudit());
    load();
    window.addEventListener('pageshow', load);
    return () => window.removeEventListener('pageshow', load);
  }, []);

  const removeAudit = () => {
    setAudit(null);
    clearStoredAudit();
  };

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormOutput>({ resolver: zodResolver(formSchema) });

  // A field and, once it fails, the link from the field to its message for screen readers.
  const field = (name: keyof typeof errors & Parameters<typeof register>[0]) => ({
    ...register(name),
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });

  const onSubmit = async (data: FormOutput) => {
    setStatus({ type: null, message: '' });
    // Send only the score shown in the box. If it was cleared or replaced in another view, show what
    // would go now and stop, so nothing is sent (or dropped) that the visitor did not see.
    const stored = readStoredAudit();
    if (JSON.stringify(stored) !== JSON.stringify(audit)) {
      setAudit(stored);
      setStatus({
        type: 'info',
        message: stored
          ? 'Your self-audit score changed. Check the updated score above, then send again.'
          : 'Your self-audit score was removed. Send again to send your inquiry without it.',
      });
      return;
    }
    const current = audit;
    // Origin hints for the saved referrer (fenlon11/pmOS#3655): the link's ?from= (read on mount), else the
    // page before this one (in-app navigation leaves document.referrer at the landing page's referrer).
    const before = previousPath();
    // Origin + path only: the server needs nothing more, and a long query string must not drop the hint.
    let referrer = before ? window.location.origin + before : undefined;
    if (!referrer && document.referrer) {
      try {
        const landed = new URL(document.referrer);
        referrer = landed.origin + landed.pathname;
      } catch {}
    }
    try {
      const response = await fetch('/api/consulting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          pageUri: window.location.href,
          pageName: document.title,
          from,
          referrer,
          ...(current && { audit: current }),
        }),
      });
      // Parse only our own JSON errors: a proxy 502 or a crash page is HTML, and gets the fallback.
      const isJson = response.headers.get('content-type')?.includes('application/json') ?? false;
      if (!response.ok || !isJson) {
        const result = isJson ? await response.json().catch(() => ({})) : {};
        for (const [name, message] of Object.entries((result.fields ?? {}) as Record<string, string>)) {
          if (name in formSchema.shape) setError(name as keyof FormInput, { message });
        }
        throw new Error(result.error || FALLBACK_MESSAGE);
      }
      setStatus({ type: 'success', message: SUCCESS_MESSAGE });
      reset();
      // Clear the stored score only if it is the one just sent; a newer one stays and is shown.
      if (current && JSON.stringify(readStoredAudit()) === JSON.stringify(current)) clearStoredAudit();
      setAudit(readStoredAudit());
    } catch (error) {
      setStatus({
        type: 'error',
        message: error instanceof Error ? error.message : FALLBACK_MESSAGE,
      });
    }
  };

  // HubSpot's collected-forms script skips forms marked data-hs-do-not-collect. This form already posts to
  // HubSpot's forms API, so capturing it too counted each signup twice and set the contact to lead (2026-10-22).
  return (
    <form
      id="inquiry"
      data-hs-do-not-collect="true"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="p-6 sm:p-8"
      style={{
        background: 'var(--color-bg-light-card)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-lg)',
      }}
    >
      <div className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="firstname" className={labelClass} style={labelStyle}>
              First name
            </label>
            <input id="firstname" autoComplete="given-name" {...field('firstname')} className={fieldShell} style={fieldStyle} />
            <FieldError id="firstname" message={errors.firstname?.message} />
          </div>
          <div>
            <label htmlFor="lastname" className={labelClass} style={labelStyle}>
              Last name
            </label>
            <input id="lastname" autoComplete="family-name" {...field('lastname')} className={fieldShell} style={fieldStyle} />
            <FieldError id="lastname" message={errors.lastname?.message} />
          </div>
        </div>

        <div>
          <label htmlFor="email" className={labelClass} style={labelStyle}>
            Work email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            {...field('email')}
            className={fieldShell}
            style={fieldStyle}
            placeholder="you@company.com"
          />
          <FieldError id="email" message={errors.email?.message} />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="company" className={labelClass} style={labelStyle}>
              Company
            </label>
            <input id="company" autoComplete="organization" {...field('company')} className={fieldShell} style={fieldStyle} />
            <FieldError id="company" message={errors.company?.message} />
          </div>
          <div>
            <label htmlFor="role" className={labelClass} style={labelStyle}>
              Role <span style={{ color: 'var(--color-text-dark-muted)' }}>(optional)</span>
            </label>
            <input id="role" autoComplete="organization-title" {...field('role')} className={fieldShell} style={fieldStyle} />
            <FieldError id="role" message={errors.role?.message} />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="companySize" className={labelClass} style={labelStyle}>
              Company size
            </label>
            <select id="companySize" defaultValue="" {...field('companySize')} className={fieldShell} style={fieldStyle}>
              <option value="" disabled>
                Employees
              </option>
              {COMPANY_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            <FieldError id="companySize" message={errors.companySize?.message} />
          </div>
          <div>
            <label htmlFor="need" className={labelClass} style={labelStyle}>
              What you need
            </label>
            <select id="need" defaultValue="" {...field('need')} className={fieldShell} style={fieldStyle}>
              <option value="" disabled>
                Choose one
              </option>
              {Object.entries(NEEDS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <FieldError id="need" message={errors.need?.message} />
          </div>
        </div>

        {audit && (
          <div
            aria-label="Your self-audit"
            role="group"
            className="p-4 text-sm"
            style={fieldStyle}
          >
            <div className="mb-2 flex items-start justify-between gap-4">
              <p className="font-semibold" style={labelStyle}>
                Your self-audit
              </p>
              <button
                type="button"
                onClick={removeAudit}
                className="underline underline-offset-4"
                style={{ color: 'var(--color-primary)' }}
              >
                Remove
              </button>
            </div>
            <p style={labelStyle}>
              {audit.total} out of {audit.max}: {BAND_TITLES[audit.band]}
            </p>
            {audit.topThree.length > 0 && (
              <p className="mt-1" style={{ color: 'var(--color-text-dark-muted)' }}>
                Top three jobs: {audit.topThree.join(', ')}
              </p>
            )}
            <p className="mt-2" style={{ color: 'var(--color-text-dark-muted)' }}>
              Sent with your inquiry.
            </p>
          </div>
        )}

        <div>
          <label htmlFor="message" className={labelClass} style={labelStyle}>
            Message
          </label>
          <textarea
            id="message"
            rows={5}
            {...field('message')}
            className={`${fieldShell} resize-none`}
            style={fieldStyle}
            placeholder="What do you want to fix or build?"
          />
          <FieldError id="message" message={errors.message?.message} />
        </div>

        {/* Honeypot: hidden from people and screen readers. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label htmlFor="website">Website</label>
          <input id="website" tabIndex={-1} autoComplete="off" {...register('website')} />
        </div>

        <p className="text-sm" style={{ color: 'var(--color-text-dark-muted)' }}>
          We use what you send only to reply to your inquiry. See our{' '}
          <Link href="/privacy" className="underline underline-offset-4" style={{ color: 'var(--color-primary)' }}>
            privacy policy
          </Link>
          .
        </p>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-2 text-base font-semibold py-3.5 text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          style={{ background: 'var(--color-primary)', borderRadius: 'var(--radius)' }}
        >
          {isSubmitting ? 'Sending…' : 'Send inquiry'}
          {!isSubmitting && <span aria-hidden>→</span>}
        </button>

        {status.type && (
          <div
            role="status"
            className="p-4 text-sm"
            style={
              status.type === 'info'
                ? fieldStyle
                : {
                    background: status.type === 'success' ? 'rgba(16, 185, 129, 0.08)' : 'rgba(220, 38, 38, 0.08)',
                    border:
                      status.type === 'success' ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(220, 38, 38, 0.3)',
                    color: status.type === 'success' ? 'rgb(6, 95, 70)' : 'rgb(153, 27, 27)',
                    borderRadius: 'var(--radius)',
                  }
            }
          >
            {status.message}
            {status.type === 'success' && (
              <>
                {' '}
                Want to talk sooner?{' '}
                <a href={INTRO_CALL_URL} className="underline underline-offset-4">
                  Book a 30-minute intro call
                </a>
                .
              </>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
