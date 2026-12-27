// Allowlist of who may sign off an article (`reviewedBy`). Since 2026-12-24 the public label says what
// actually happens: a second AI review (scripts/news/factcheck.mjs) checks the article against its
// sources, and an automated pass merges it. No person approves each article, so the site never says
// one does (set 2026-12-24). The slug stays `pm-editor` so existing articles keep validating.
// Elle Evate (AI) can never appear here. fenlon11/pmOS#680, pmOS#681.
export type Reviewer = { slug: string; name: string; kind: 'role' };

export const reviewers: Reviewer[] = [
  { slug: 'pm-editor', name: 'a second AI review', kind: 'role' },
];

export const defaultReviewer = reviewers[0];
