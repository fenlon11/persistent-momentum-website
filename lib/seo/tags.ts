// A tag page lists only its articles, so one with fewer than three is a thin page: it stays reachable
// (noindex, follow) but is not offered to search engines in the sitemap. 84 of 125 sitemap URLs were
// such pages on 2026-12-24.
export const MIN_INDEXABLE_TAG_ARTICLES = 3;

export const isIndexableTag = (articleCount: number) => articleCount >= MIN_INDEXABLE_TAG_ARTICLES;
