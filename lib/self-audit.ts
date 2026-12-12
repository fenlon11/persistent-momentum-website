// "Where Your Week Goes" self-audit (fenlon11/pmOS#3423): 20 questions, one automatable job each,
// scored in the browser; nothing here does I/O. Only the score and its top three jobs leave the page, and
// only with an inquiry the visitor sends (fenlon11/pmOS#3656).

export type Question = { id: string; job: string; text: string };

// One fixed scale for every question.
export const ANSWERS = [
  { value: 0, label: 'Never, or a system does it' },
  { value: 1, label: 'Once a month or so' },
  { value: 2, label: 'A few times a month' },
  { value: 3, label: 'Every week, by hand' },
] as const;

export const MAX_ANSWER = 3;

export const QUESTIONS: Question[] = [
  { id: 'lead-follow-up', job: 'Lead follow-up', text: 'Someone follows up with new leads by hand: a call, a text or an email they have to remember to send.' },
  { id: 'crm-upkeep', job: 'CRM upkeep', text: 'Someone updates the CRM or customer spreadsheet after calls and emails.' },
  { id: 'quoting', job: 'Quotes and estimates', text: 'Someone builds a quote or estimate from scratch or from an old one.' },
  { id: 'quote-follow-up', job: 'Quote follow-up', text: 'Someone chases quotes the customer has not answered yet.' },
  { id: 'scheduling', job: 'Scheduling', text: 'Someone goes back and forth with a customer to book a call, visit or job.' },
  { id: 'reminders', job: 'Appointment reminders', text: 'Someone reminds customers about an appointment, a deadline or something they owe you.' },
  { id: 'invoicing', job: 'Invoicing', text: 'Someone creates and sends invoices once the work is done.' },
  { id: 'collections', job: 'Collections', text: 'Someone chases late payments.' },
  { id: 'weekly-reporting', job: 'Weekly reporting', text: 'Someone pulls numbers from several places to see how the week went.' },
  { id: 'onboarding', job: 'Customer onboarding', text: 'Someone sends the same welcome email, forms and next steps to each new customer.' },
  { id: 'handoffs', job: 'Sale-to-team handoff', text: 'Someone tells the team what to do after a sale closes, by message or in person.' },
  { id: 'status-updates', job: 'Status updates', text: 'Someone answers customers asking where their order or job stands.' },
  { id: 'inbox-triage', job: 'Inbox triage', text: 'Someone sorts the shared inbox and forwards messages to the right person.' },
  { id: 'repeat-questions', job: 'Repeat questions', text: 'Someone answers the same customer questions by email or phone.' },
  { id: 'data-entry', job: 'Data entry between tools', text: 'Someone copies the same details from one tool into another.' },
  { id: 'document-filing', job: 'Document filing', text: 'Someone renames, files or hunts for documents, contracts and photos.' },
  { id: 'timesheets', job: 'Timesheets and payroll prep', text: 'Someone collects hours or timesheets and checks them before payroll.' },
  { id: 'reordering', job: 'Stock and supply reorders', text: 'Someone checks stock or supplies and places the reorder.' },
  { id: 'review-requests', job: 'Review requests', text: 'Someone asks happy customers for a review.' },
  { id: 'renewals', job: 'Renewals and repeat work', text: 'Someone reminds past customers it is time to renew or book again.' },
];

export type Band = { id: 'light' | 'steady' | 'heavy'; title: string; text: string };

// Fixed bands by total (0 to 60). The text describes this business only: no comparison with
// other businesses, no time-saved figure, no result promise.
export const BANDS: { min: number; band: Band }[] = [
  {
    min: 36,
    band: {
      id: 'heavy',
      title: 'Most of your week runs by hand',
      text: 'Most of the routine work in your business depends on someone remembering to do it, every week. The three jobs below take the most of it.',
    },
  },
  {
    min: 16,
    band: {
      id: 'steady',
      title: 'A steady share of your week runs by hand',
      text: 'Some routine work is covered, but a fair amount still waits on a person. The three jobs below come up most often.',
    },
  },
  {
    min: 0,
    band: {
      id: 'light',
      title: 'Little of your week runs by hand',
      text: 'Most routine work in your business already has a system behind it. The three jobs below are where hand work still shows up.',
    },
  },
];

export type AuditResult = { total: number; max: number; band: Band; topThree: Question[] };

// answers: question id → 0..3. A missing answer counts as 0.
export function scoreAudit(answers: Record<string, number>): AuditResult {
  const scored = QUESTIONS.map((q, i) => ({ q, i, score: answers[q.id] ?? 0 }));
  const total = scored.reduce((sum, s) => sum + s.score, 0);
  const band = BANDS.find((b) => total >= b.min)!.band;
  const topThree = [...scored]
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, 3)
    .map((s) => s.q);
  return { total, max: QUESTIONS.length * MAX_ANSWER, band, topThree };
}

// The finished result handed to /consulting in sessionStorage (fenlon11/pmOS#3656). Only the
// score, band id and the three job names travel; lib/consulting.ts `auditSchema` validates it on
// both sides, and it reaches a server only if the visitor submits the inquiry.
export const AUDIT_STORAGE_KEY = 'pm.selfAudit';
export const AUDIT_MAX = QUESTIONS.length * MAX_ANSWER;

export type StoredAudit = { total: number; max: number; band: Band['id']; topThree: string[] };

export function toStoredAudit(result: AuditResult): StoredAudit {
  return { total: result.total, max: result.max, band: result.band.id, topThree: result.topThree.map((q) => q.job) };
}

// Print view of the finished result (fenlon11/pmOS#3801): the browser's own print dialog, no PDF
// library. Lines in print order: title + date, score, band title, the three jobs, then the
// intro-call line with the URL written out (a printed page has no link to click).
export const PRINT_TITLE = 'Where Your Week Goes — Persistent Momentum';
export const PRINT_CTA = 'Bring your score to a 20-minute intro call: persistentmomentum.com/consulting';

export function printSummary(result: AuditResult, date: string): string[] {
  return [
    `${PRINT_TITLE} · ${date}`,
    `${result.total} out of ${result.max}`,
    result.band.title,
    ...result.topThree.map((q, i) => `${i + 1}. ${q.job}`),
    PRINT_CTA,
  ];
}
