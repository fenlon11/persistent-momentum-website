import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ArticleList from '@/components/content/ArticleList';
import PageShell from '@/components/content/PageShell';
import { getArticles, getTags, tagArticleCount } from '@/lib/content';
import { pageMetadata } from '@/lib/seo/metadata';
import { isIndexableTag } from '@/lib/seo/tags';

type Props = { params: Promise<{ tag: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => getTags().map((tag) => ({ tag }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tag } = await params;
  const meta = pageMetadata(`/tags/${tag}`, { title: `#${tag} — Persistent Momentum` });
  // A thin tag page stays reachable and passes links on, but is not offered to search (lib/seo/tags.ts).
  return isIndexableTag(tagArticleCount(tag)) ? meta : { ...meta, robots: { index: false, follow: true } };
}

export default async function Page({ params }: Props) {
  const { tag } = await params;
  const articles = getArticles().filter((a) => a.tags.includes(tag));
  if (articles.length === 0) notFound();
  return (
    <PageShell eyebrow="Tag" title={`#${tag}`}>
      <ArticleList articles={articles} empty="" />
    </PageShell>
  );
}
