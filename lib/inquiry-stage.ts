// Consulting inquiry stage (fenlon11/pmOS#3817). Pure helpers for scripts/inquiry-stage.mjs, tested by
// lib/inquiry-stage.test.ts. The stage lives in contact_submissions.stage; null reads as `new`.
// The list line is built from named fields only, so it can never carry name, email or message.

export const STAGES = ['new', 'call_booked', 'scope_sent', 'won', 'lost'] as const;
export type Stage = (typeof STAGES)[number];

export const USAGE = `usage: node scripts/inquiry-stage.mjs --list
       node scripts/inquiry-stage.mjs <id-prefix> <${STAGES.join('|')}>`;

export type StageRow = {
  id: string;
  created_at: string | null;
  company?: string | null;
  referrer?: string | null;
  stage?: string | null;
  stage_changed_at?: string | null;
};

export const isStage = (value: unknown): value is Stage => STAGES.includes(value as Stage);

export function effectiveStage(row: Pick<StageRow, 'stage'>): Stage {
  return isStage(row.stage) ? row.stage : 'new';
}

export function parseStageArgs(argv: string[]): { list: true } | { id: string; stage: Stage } {
  if (argv.length === 1 && argv[0] === '--list') return { list: true };
  const [id, stage, ...rest] = argv;
  if (!id || id.startsWith('-') || !/^[0-9a-f-]+$/i.test(id)) throw new Error(`missing or invalid id prefix\n${USAGE}`);
  if (!isStage(stage) || rest.length > 0) throw new Error(`unknown stage: ${stage ?? '(none)'}\n${USAGE}`);
  return { id: id.toLowerCase(), stage };
}

// Ids whose text starts with the prefix, hyphens ignored on both sides (so `3f2a9c1e0a` matches
// `3f2a9c1e-0a…`). The caller acts only when exactly one matches.
const bare = (value: string) => value.toLowerCase().replace(/-/g, '');
export function matchPrefix(ids: string[], prefix: string): string[] {
  const p = bare(prefix);
  return ids.filter((id) => bare(id).startsWith(p));
}

// Offset paging can repeat a row when an insert lands between page reads; keep the first copy of each id.
export function dedupeById<T extends { id: string }>(rows: T[]): T[] {
  const seen = new Set<string>();
  return rows.filter((row) => !seen.has(row.id) && seen.add(row.id));
}

// Re-setting the stage a row already has is a no-op, so stage_changed_at keeps meaning "stage changed".
export function needsUpdate(current: Pick<StageRow, 'stage'>, requested: Stage): boolean {
  return current.stage !== requested;
}

// Company is free text from a public form: control and format characters (C0/C1 controls such as ANSI
// escapes, bidi overrides and isolates, line/paragraph separators) are dropped so a row cannot rewrite or
// reorder the operator's terminal.
const printable = (value: string | null | undefined) => (value || '').replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, '') || '-';

export function formatListLine(row: StageRow): string {
  return [
    row.id.slice(0, 8),
    (row.created_at || '-').slice(0, 10),
    printable(row.company),
    printable(row.referrer),
    effectiveStage(row),
    row.stage_changed_at || '-',
  ].join('  ');
}
