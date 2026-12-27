import type { Metadata } from 'next';
import Link from 'next/link';
import PageShell from '@/components/content/PageShell';
import { pageMetadata } from '@/lib/seo/metadata';
import { SITE_EMAIL } from '@/lib/site';

export const metadata: Metadata = pageMetadata('/editorial-policy', {
  title: 'Editorial policy — Persistent Momentum',
  description:
    'How Persistent Momentum sources, writes, checks and corrects its AI news: written with AI, checked against the source by a second AI review, published by us.',
});

const text = { color: 'var(--color-text-dark)' };
const muted = { color: 'var(--color-text-dark-muted)' };
const heading = { color: 'var(--color-text-dark)', letterSpacing: '-0.02em' };
const link = { color: 'var(--color-primary)' };

const sourcing = [
  'Every article links to at least one primary source: the company announcement, the docs, the changelog, the paper or the filing. If we cannot find a primary source, the item does not run.',
  'Each news item says whether a release is announced, rolling out or available now, so you know whether you can use it today.',
  'No rumors, leaks or unnamed sources. A company claim is labelled as the company’s claim, and our analysis is labelled as analysis.',
  'We summarise in our own words and quote sparingly, with attribution and a link. We never republish a press release.',
];

const automated = [
  'Watching AI company announcements, docs and changelogs for new releases.',
  'Drafting the article, the summary and the metadata from the primary sources.',
  'Checking the article against its sources with a second AI review: it fetches every source page, tests each claim against it, rewords a claim to what the source says where it can, and drops the article if a claim cannot be supported or a source cannot be read.',
  'Publishing the article once that check passes.',
  'Building the site, the RSS feed and the sitemaps, and notifying search engines when a page changes.',
];

const human = [
  'Setting the sourcing rules on this page and changing them when they fall short.',
  'Owning the site: Persistent Momentum, LLC is responsible for every page on it.',
  'Handling corrections that people send us.',
];

function List({ items }: { items: string[] }) {
  return (
    <ul className="list-disc pl-6 space-y-2 text-lg leading-relaxed" style={text}>
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="text-2xl font-bold mb-4" style={heading}>
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function EditorialPolicyPage() {
  return (
    <PageShell
      eyebrow="Editorial policy"
      title="How we make Persistent Momentum"
      intro={
        <p>
          Every article on this site is written with AI, checked against the source by a second AI
          review, and published by Persistent Momentum. No person approves each article before it
          goes out. This page says who does what, and how to flag a mistake.
        </p>
      }
    >
      <div className="max-w-3xl">
        <Section title="Who drafts">
          <p className="text-lg leading-relaxed mb-4" style={text}>
            <Link href="/authors/elle-evate" className="font-semibold underline underline-offset-2" style={link}>
              Elle Evate
            </Link>{' '}
            is Persistent Momentum&apos;s Head of AI Content. Elle is an AI system, not a person. Elle
            researches and drafts articles from primary sources. Every byline Elle drafts reads
            &ldquo;Elle Evate · Head of AI Content (AI)&rdquo;.
          </p>
        </Section>

        <Section title="Who checks">
          <p className="text-lg leading-relaxed" style={text}>
            A second AI review, separate from the one that drafted the article, checks it against its
            sources before it is published. It can miss things, and it is not a person. Each article
            ends with a line saying how it was made: written with AI by Elle Evate, checked against
            its sources by a second AI review, published by Persistent Momentum. Tell us if we got
            something wrong and we will fix it in public.
          </p>
        </Section>

        <Section title="Sourcing rules">
          <List items={sourcing} />
        </Section>

        <Section title="What is automated">
          <List items={automated} />
        </Section>

        <Section title="What a person does">
          <List items={human} />
        </Section>

        <Section title="Dates and updates">
          <p className="text-lg leading-relaxed" style={text}>
            Each article shows the date it was published and the date it was last updated. The
            updated date changes only when the content changes in substance, not for typo fixes.
          </p>
        </Section>

        <Section title="Corrections">
          <p className="text-lg leading-relaxed" style={text}>
            When we get something wrong, we fix the article, change its updated date and add an
            entry to the{' '}
            <Link href="/corrections" className="font-semibold underline underline-offset-2" style={link}>
              corrections log
            </Link>
            . To report an error, email{' '}
            <a href={`mailto:${SITE_EMAIL}`} className="font-semibold underline underline-offset-2" style={link}>
              {SITE_EMAIL}
            </a>
            .
          </p>
        </Section>

        <Section title="Independence">
          <p className="text-lg leading-relaxed" style={muted}>
            We do not run sponsored content or paid placements. Persistent Momentum also sells
            business and AI systems{' '}
            <Link href="/consulting" className="font-semibold underline underline-offset-2" style={link}>
              consulting
            </Link>
            ; that is our own service, it is labelled as ours, and it never decides what we cover.
          </p>
        </Section>
      </div>
    </PageShell>
  );
}
