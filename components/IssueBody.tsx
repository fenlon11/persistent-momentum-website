import Link from 'next/link';
import type { Issue } from '@/content/issues';
import Receipt from '@/components/Receipt';
import { formatDate } from '@/components/content/format';

// One newsletter issue, read in full on the page. Used by /newsletter (the sample) and the archive route.
export default function IssueBody({ issue, headingLevel = 2 }: { issue: Issue; headingLevel?: 1 | 2 | 3 }) {
  const H = `h${headingLevel}` as 'h1' | 'h2' | 'h3';
  const Sub = `h${headingLevel + 1}` as 'h2' | 'h3' | 'h4';
  const text = { color: 'var(--color-text-dark)' };
  return (
    <article>
      <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--color-primary)', letterSpacing: '0.12em' }}>
        {issue.sample ? 'Sample issue' : 'Issue'} · {issue.series} · <time dateTime={issue.publishedAt}>{formatDate(issue.publishedAt)}</time>
      </p>
      <H className="text-3xl md:text-4xl font-bold mb-3 leading-tight" style={{ ...text, letterSpacing: '-0.02em' }}>
        {issue.title}
      </H>
      <p className="text-lg mb-8" style={{ color: 'var(--color-text-dark-muted)' }}>
        {issue.dek}
      </p>
      <div className="mb-10 px-3 py-8 sm:px-5 md:px-8 flex justify-center" style={{ background: 'var(--color-navy)', borderRadius: 'var(--radius-lg)' }}>
        <Receipt receipt={issue.receipt} />
      </div>
      {issue.sections.map((s) => (
        <section key={s.heading} className="mb-8">
          <Sub className="text-xl font-bold mb-3" style={text}>
            {s.heading}
          </Sub>
          {s.paragraphs.map((p) => (
            <p key={p} className="text-lg leading-relaxed mb-4" style={text}>
              {p}
            </p>
          ))}
        </section>
      ))}
      <section className="mb-8">
        <Sub className="text-xl font-bold mb-3" style={text}>
          Three that matter
        </Sub>
        <ul className="m-0 list-none p-0 space-y-4">
          {issue.matters.map((m) => (
            <li key={m.tag} className="text-lg leading-relaxed" style={text}>
              <span className="font-bold">{m.tag}.</span> {m.text}{' '}
              <a href={m.href} rel="noopener" className="whitespace-nowrap underline underline-offset-2" style={{ color: 'var(--color-primary)' }}>
                {m.source}
              </a>
            </li>
          ))}
        </ul>
      </section>
      <p className="text-lg" style={text}>
        <Link href="/authors/elle-evate" className="font-bold underline underline-offset-2" style={{ color: 'var(--color-primary)' }}>
          Elle Evate
        </Link>
        , Head of AI Content (AI)
      </p>
      <section className="mt-10 pt-6" style={{ borderTop: '1px solid var(--color-border)' }}>
        <Sub className="text-base font-bold mb-2" style={text}>
          How we checked
        </Sub>
        <ul className="list-disc pl-6 space-y-2 text-base" style={{ color: 'var(--color-text-dark-muted)' }}>
          {issue.checked.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        {issue.sample && (
          <p className="mt-4 text-base" style={{ color: 'var(--color-text-dark-muted)' }}>
            This is a sample issue, written for this page. It was not sent to subscribers.
          </p>
        )}
      </section>
    </article>
  );
}
