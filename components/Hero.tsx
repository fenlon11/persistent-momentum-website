import Link from 'next/link';
import NewsletterSignup from '@/components/NewsletterSignup';
import Receipt from '@/components/Receipt';
import { newestIssue } from '@/content/issues';

// Premium deep-navy hero — BRAND.md "deep-space blue + electric accent".
// A single electric-blue accent, an ice-blue radial glow, generous space.
export default function Hero() {
  const issue = newestIssue();
  return (
    <section
      className="relative overflow-hidden px-6 pt-16 pb-20 md:pt-28 md:pb-32"
      style={{
        background:
          'linear-gradient(160deg, var(--color-navy) 0%, var(--color-navy-2) 100%)',
      }}
    >
      {/* Electric glow — echoes the glossy P-mark's glowing edge */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 right-[-10%] h-[420px] w-[420px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(30,91,255,0.35) 0%, rgba(30,91,255,0) 70%)',
          filter: 'blur(8px)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-[-30%] left-[-8%] h-[380px] w-[380px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(168,197,255,0.14) 0%, rgba(168,197,255,0) 70%)',
        }}
      />

      <div className="relative max-w-6xl mx-auto grid gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center">
        <div>
          <span
            className="inline-block text-xs font-semibold uppercase tracking-widest px-3.5 py-1.5 mb-6 md:mb-8"
            style={{
              color: 'var(--color-ice)',
              background: 'rgba(30,91,255,0.14)',
              border: '1px solid rgba(168,197,255,0.28)',
              borderRadius: '999px',
              letterSpacing: '0.14em',
            }}
          >
            The Momentum Update
          </span>

          <h1
            className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6 md:mb-7 leading-[1.08] md:leading-[1.03] max-w-4xl"
            style={{
              color: 'var(--color-glow-white)',
              letterSpacing: '-0.025em',
            }}
          >
            AI at work, with receipts.
          </h1>

          <p
            className="text-base md:text-xl mb-8 md:mb-10 max-w-2xl leading-relaxed"
            style={{ color: 'rgba(230,238,255,0.72)' }}
          >
            We build and run small businesses with AI agents. Each week we show you one job worth handing to AI, what it took, and where it broke. One email a week.
          </p>

          <NewsletterSignup emailOnly />
        </div>

        <div className="flex flex-col items-center lg:items-end gap-4">
          <Receipt receipt={issue.receipt} compact />
          <p className="text-sm text-center lg:text-right max-w-md" style={{ color: 'rgba(230,238,255,0.72)' }}>
            The newest receipt:{' '}
            <Link href={`/newsletter/issues/${issue.slug}`} className="font-semibold underline underline-offset-2" style={{ color: 'var(--color-ice)' }}>
              {issue.title}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
