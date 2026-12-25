import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Footer from '@/components/Footer';
import IssueBody from '@/components/IssueBody';
import JsonLd from '@/components/JsonLd';
import NewsletterSignup from '@/components/NewsletterSignup';
import { getIssue, getIssues } from '@/content/issues';
import { issueBreadcrumbJsonLd, issueJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import { NEWSLETTER_NAME } from '@/lib/newsletter-copy';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => getIssues().map((i) => ({ slug: i.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const issue = getIssue((await params).slug);
  if (!issue) return {};
  return pageMetadata(`/newsletter/issues/${issue.slug}`, {
    title: `${issue.title} | ${NEWSLETTER_NAME}`,
    description: issue.dek,
  });
}

export default async function IssuePage({ params }: Props) {
  const issue = getIssue((await params).slug);
  if (!issue) notFound();
  return (
    <main>
      <JsonLd data={issueJsonLd(issue)} />
      <JsonLd data={issueBreadcrumbJsonLd(issue)} />
      <section className="px-6 pt-16 pb-16 md:pt-24 md:pb-24" style={{ background: 'var(--color-bg)' }}>
        <div className="max-w-3xl mx-auto">
          <p className="text-sm mb-6">
            <Link href="/newsletter" className="underline underline-offset-2" style={{ color: 'var(--color-primary)' }}>
              {NEWSLETTER_NAME}
            </Link>
          </p>
          <IssueBody issue={issue} headingLevel={1} />
          <div className="mt-12 pt-8" style={{ borderTop: '1px solid var(--color-border)' }}>
            <p className="text-lg font-semibold mb-4" style={{ color: 'var(--color-text-dark)' }}>
              One email a week, like this one.
            </p>
            <NewsletterSignup tone="light" emailOnly />
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
