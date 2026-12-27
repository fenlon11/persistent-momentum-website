import { Metadata } from 'next';
import Link from 'next/link';
import Footer from '@/components/Footer';
import NewsletterSignup from '@/components/NewsletterSignup';
import SelfAuditLink from '@/components/SelfAuditLink';
import IssueBody from '@/components/IssueBody';
import { newestIssue, getIssues } from '@/content/issues';
import { NEWSLETTER_NAME } from '@/lib/newsletter-copy';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata('/newsletter', {
  title: `${NEWSLETTER_NAME}: AI at work, with receipts | Persistent Momentum`,
  description:
    'One email a week for owners of small businesses: one job worth handing to AI, what it took, what it cost in time and where it broke. Read a full sample issue first.',
});

const text = { color: 'var(--color-text-dark)' };
const muted = { color: 'var(--color-text-dark-muted)' };
const h2 = 'text-2xl md:text-3xl font-bold mb-4';

const arrives = [
  'The receipt: the job, the numbers behind it, who checks the work, what broke, and a stamped verdict. The stamp is Hand it off, Not yet or Keep it.',
  'One job worth handing off, with the steps and a prompt you can copy. When the verdict is Not yet, you get one thing to check this week instead.',
  'What broke: one failure in plain words, and the fix.',
  'Three that matter: three AI news items from the week, each marked Do it, Watch out or Ignore it for now, with a link to its source.',
  'Every number about us comes from our own logs, and each issue says where.',
];

export default function NewsletterPage() {
  const issue = newestIssue();
  const archive = getIssues();
  return (
    <main>
      <section className="px-6 pt-16 pb-12 md:pt-24 md:pb-16" style={{ background: 'var(--color-bg)' }}>
        <div className="max-w-3xl mx-auto">
          <p
            className="text-xs font-semibold uppercase tracking-widest mb-4"
            style={{ color: 'var(--color-primary)', letterSpacing: '0.12em' }}
          >
            {NEWSLETTER_NAME} · One email a week
          </p>
          <h1
            className="text-4xl md:text-5xl font-bold mb-5 leading-[1.1]"
            style={{ ...text, letterSpacing: '-0.02em' }}
          >
            AI at work, with receipts.
          </h1>
          <p className="text-lg mb-8" style={muted}>
            We build and run small businesses with AI agents. Each week we show you one job worth handing to AI, what it took, and where it broke.
          </p>

          <NewsletterSignup tone="light" emailOnly />
        </div>
      </section>

      <section className="px-6 py-12 md:py-16" style={{ background: 'var(--color-bg-light-secondary)', borderTop: '1px solid var(--color-border)' }}>
        <div className="max-w-3xl mx-auto grid gap-10 md:grid-cols-2">
          <div>
            <h2 className={h2} style={{ ...text, letterSpacing: '-0.02em' }}>
              Who it is for
            </h2>
            <p className="text-base leading-relaxed" style={text}>
              The owner or operator of a business with 1 to 50 people who wants AI to take work off their plate and is not an engineer. If you are building a small business with AI, you will get plenty out of it too.
            </p>
          </div>
          <div>
            <h2 className={h2} style={{ ...text, letterSpacing: '-0.02em' }}>
              Who it is not for
            </h2>
            <p className="text-base leading-relaxed" style={text}>
              If you want a daily feed of AI headlines or model benchmarks, other newsletters do that well. We do not predict, we do not cover politics or markets, and we will not tell you AI changes everything.
            </p>
          </div>
        </div>
      </section>

      <section className="px-6 py-12 md:py-16" style={{ background: 'var(--color-bg)' }}>
        <div className="max-w-3xl mx-auto">
          <h2 className={h2} style={{ ...text, letterSpacing: '-0.02em' }}>
            What arrives, and how often
          </h2>
          <p className="text-lg mb-4" style={text}>
            One email a week. Each one has:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-lg leading-relaxed" style={text}>
            {arrives.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      </section>

      <section id="sample" className="px-6 py-12 md:py-16" style={{ background: 'var(--color-bg-light-secondary)', borderTop: '1px solid var(--color-border)', borderBottom: '1px solid var(--color-border)' }}>
        <div className="max-w-3xl mx-auto">
          <h2 className={h2} style={{ ...text, letterSpacing: '-0.02em' }}>
            Read a full issue first
          </h2>
          <p className="text-base mb-8" style={muted}>
            This is what an issue looks like, start to finish.
          </p>
          <div className="px-3 py-8 sm:px-5 md:px-10 md:py-10" style={{ background: 'var(--color-bg-light-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)' }}>
            <IssueBody issue={issue} headingLevel={3} />
          </div>
          {archive.length > 0 && (
            <p className="mt-6 text-base" style={muted}>
              Also at its own address:{' '}
              <Link href={`/newsletter/issues/${issue.slug}`} className="font-semibold underline underline-offset-2" style={{ color: 'var(--color-primary)' }}>
                {issue.title}
              </Link>
            </p>
          )}
        </div>
      </section>

      <section className="px-6 py-12 md:py-16" style={{ background: 'var(--color-bg)' }}>
        <div className="max-w-3xl mx-auto">
          <h2 className={h2} style={{ ...text, letterSpacing: '-0.02em' }}>
            What we do with your address
          </h2>
          <p className="text-base leading-relaxed mb-8" style={text}>
            We use it to send you this newsletter. You may get one email first asking you to confirm. Every email has an unsubscribe link. How we handle personal data is in our{' '}
            <Link href="/privacy" className="underline underline-offset-2" style={{ color: 'var(--color-primary)' }}>
              privacy policy
            </Link>
            .
          </p>
          <NewsletterSignup tone="light" emailOnly />
          <SelfAuditLink />
          <p className="mt-8 text-base" style={muted}>
            Who writes it and how we work:{' '}
            <Link href="/about" className="underline underline-offset-2" style={{ color: 'var(--color-primary)' }}>
              About Persistent Momentum
            </Link>{' '}
            and our{' '}
            <Link href="/editorial-policy" className="underline underline-offset-2" style={{ color: 'var(--color-primary)' }}>
              editorial policy
            </Link>
            .
          </p>
        </div>
      </section>
      <Footer />
    </main>
  );
}
