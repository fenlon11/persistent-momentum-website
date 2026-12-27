// Public corrections log, newest first, rendered at /corrections (fenlon11/pmOS#685). Add an entry
// in the same PR that fixes the article: date (YYYY-MM-DD), the article's path and title, and what
// was wrong and what it says now.
export type Correction = { date: string; href: string; title: string; summary: string };

export const corrections: Correction[] = [
  {
    date: '2026-12-24',
    href: '/editorial-policy',
    title: 'How our articles are checked',
    summary:
      'Our editorial policy, About page, article footers and one guide said a human editor reviewed and approved every article before it was published. That was not true. A second AI review checks each article against its sources, and no person approves each one. Every page that said otherwise now says this.',
  },
];
