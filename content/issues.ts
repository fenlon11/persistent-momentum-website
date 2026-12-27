// Newsletter issues shown on the site (the archive at /newsletter/issues/[slug] and the sample on /newsletter).
// One file, typed, no CMS. Every number about us in an issue is read from a run log or a repo on a stated date
// and says so under "How we checked". An issue marked `sample` was written for the site, not sent to subscribers.
// Rules: no subscriber, revenue or dollar figures, no names of customers, people or the other businesses.
// US dates (Aug 31, 2026). No em dashes.
// The receipt has the same rows, in the same order, as the social cards, and only three stamps.
export type Stamp = 'HAND IT OFF' | 'NOT YET' | 'KEEP IT';

export type Receipt = {
  title: string;
  for: string;
  date: string; // ISO date of the job the receipt covers
  lines: { label: string; value: string }[];
  humanChecks: string;
  broke: string;
  verdict: string;
  stamp: Stamp;
  source: string;
};

export type IssueSection = { heading: string; paragraphs: string[] };

export type Matter = { tag: 'Do it' | 'Watch out' | 'Ignore it for now'; text: string; source: string; href: string };

export type Issue = {
  slug: string;
  series: string;
  title: string;
  dek: string;
  publishedAt: string; // ISO date
  sample: boolean;
  receipt: Receipt;
  sections: IssueSection[];
  matters: Matter[];
  checked: string[];
};

export const issues: Issue[] = [
  {
    slug: 'agent-failed-85-times-no-alert-said-so',
    series: 'What Broke',
    title: 'Our agent failed 85 times in a row. No alert said so.',
    dek: 'A check that only asks whether a job ran cannot tell you that it failed.',
    publishedAt: '2026-12-24',
    sample: true,
    receipt: {
      title: 'Leaving an AI job to run alone',
      for: 'For a business we run',
      date: '2026-08-31',
      lines: [
        { label: 'Failed runs in a row', value: '85' },
        { label: 'Failures that saved a reason', value: '0' },
        { label: 'Time until it worked again', value: '15 h' },
      ],
      humanChecks: 'Now a person is told after 5 failures.',
      broke: 'It failed right on schedule. Our alarm only checked that it ran.',
      verdict: 'Not ready to run on its own.',
      stamp: 'NOT YET',
      source: 'Source: our own run log',
    },
    sections: [
      {
        heading: 'What happened',
        paragraphs: [
          'On Aug 31, 2026 at 00:12 UTC, an agent that builds software for us started failing. It tried again about every ten minutes. An attempt lasted about 37 seconds on average. A successful run averages about two minutes, so the work never got going.',
          'The last failure was at 14:57 UTC. The next run that worked was logged at 15:27 UTC, 15 hours and 15 minutes after the first failure, which the receipt rounds to 15 hours. That is 85 attempts with no success in between. None of the 85 recorded why it failed.',
        ],
      },
      {
        heading: 'Check one job this week',
        paragraphs: [
          'Pick one job you rely on that runs by itself: the invoice reminder, the weekly backup, the review request. Find the last time it succeeded, not the last time it ran.',
          'If that takes you more than five minutes, nobody would notice it failing either. Then ask what your check would show if the job failed every time. If the answer is "the same thing", change the check.',
        ],
      },
      {
        heading: 'What broke',
        paragraphs: [
          'Our status check asked one question: has this job checked in recently? A job that fails still checks in, on time, every time. So the check could not tell a failing job from a working one.',
          'It did raise six alerts that day, and every one said the job had gone quiet. One came minutes before the first failure. Five came after the job was working again. None came during the 15 hours of failures.',
          'A green light meant the job ran. It never meant the job worked. We had been reading it as the second thing.',
          'On Sep 1 we added a check that counts failures in a row for each job and raises an alert at five. At about ten minutes an attempt, that is roughly 50 minutes of waiting, against about 15 hours. That is arithmetic from the numbers above. We have not timed a live alert.',
          'We do not know what the 15 hours cost us in lost work. We did not measure it at the time.',
        ],
      },
    ],
    matters: [
      {
        tag: 'Do it',
        text: 'Google Workspace Studio builds automations inside Gmail and Drive. Each step now has a "My approval required" switch. Turn it on and the flow waits for you. It is off by default, so start with any step that sends email.',
        source: 'Google, Dec 14',
        href: 'https://workspaceupdates.googleblog.com/2026/12/more-control-over-workspace-studio-flows-with-per-step-approvals-custom-Gmail-label-triggers-and-webhook-headers.html',
      },
      {
        tag: 'Watch out',
        text: 'QuickBooks in Claude can now change your books as well as read them. It is U.S. only for now, and Anthropic says you approve changes before they are saved. Start by asking which invoices are overdue. Then let it propose edits for one week, and check every one.',
        source: 'Anthropic, Dec 8',
        href: 'https://claude.com/resources/articles/intuit-quickbooks-in-claude',
      },
      {
        tag: 'Ignore it for now',
        text: 'Google is adding a setting that keeps your future Search, Maps and Shopping activity out of AI training. It arrives "over the coming months," so you may not see it yet. Look again in March.',
        source: 'Google, Nov 30',
        href: 'https://blog.google/products-and-platforms/products/search/search-services-history-controls/',
      },
    ],
    checked: [
      'Counts come from our own job log, read on Dec 24, 2026: 85 failed attempts between Aug 31 00:12 and 14:57 UTC, no successful attempt in that window, the next success at 15:27 UTC, 85 failed attempts with no error message stored.',
      'The 37 second average is the failed attempts. The first ran for about eight minutes, the other 84 for about 31 seconds each on average. The two minute figure is the average successful attempt over Aug 30 to Sep 1.',
      'The status check and the five-failure alert are in our own code. The alert was added on Sep 1, 2026.',
      'The six alerts and their times are from the note we wrote with that fix, set against the run log. The alert log itself no longer goes back to August.',
      'The three items link to the company pages they come from, which we opened on Dec 24, 2026.',
    ],
  },
];

export const getIssues = () => [...issues].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
export const getIssue = (slug: string) => issues.find((i) => i.slug === slug);
export const newestIssue = () => getIssues()[0];
