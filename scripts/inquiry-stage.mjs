#!/usr/bin/env node
// Consulting inquiry stage (fenlon11/pmOS#3817). Hand-run; no schedule.
//   node scripts/inquiry-stage.mjs --list                  one line per inquiry, newest first
//   node scripts/inquiry-stage.mjs <id-prefix> <stage>     set the stage on the one row the prefix matches
// Stages: new, call_booked, scope_sent, won, lost (lib/inquiry-stage.ts). Reads NEXT_PUBLIC_SUPABASE_URL and
// SUPABASE_SERVICE_ROLE_KEY from the environment, loading .env.local when present; neither is printed.
// Never selects name, email or message, so they cannot reach the terminal.
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { dedupeById, formatListLine, matchPrefix, needsUpdate, parseStageArgs } from '../lib/inquiry-stage.ts';

const envFile = new URL('../.env.local', import.meta.url);
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

let args;
try {
  args = parseStageArgs(process.argv.slice(2));
} catch (err) {
  console.error(`inquiry-stage: ${err.message}`);
  process.exit(2);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('inquiry-stage: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set');
  process.exit(2);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const LIST_COLUMNS = 'id, created_at, company, referrer, stage, stage_changed_at';
const PAGE = 1000;

// process.exit() can drop piped stdout on macOS (pipe writes are async there), so the success paths
// set no exit and let the script end; fail() writes one short stderr line before exiting.
function fail(message) {
  console.error(`inquiry-stage: ${message}`);
  process.exit(1);
}

// Every row, paged, so a prefix is checked against the whole table and the list is never cut short.
async function allRows(columns) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from('contact_submissions')
      .select(columns)
      .order('created_at', { ascending: false })
      .order('id')
      .range(from, from + PAGE - 1);
    if (error) fail(`read failed: ${error.message}`);
    rows.push(...data);
    if (data.length < PAGE) return dedupeById(rows);
  }
}

if ('list' in args) {
  const rows = await allRows(LIST_COLUMNS);
  console.log(rows.length === 0 ? '(no inquiries)' : rows.map(formatListLine).join('\n'));
} else {
  await setStage(args);
}

async function setStage({ id, stage }) {
  const rows = await allRows(LIST_COLUMNS);
  const matches = matchPrefix(rows.map((r) => r.id), id);
  if (matches.length === 0) fail(`no inquiry id starts with ${id}; nothing changed`);
  if (matches.length > 1) fail(`${matches.length} inquiries start with ${id}; use a longer prefix; nothing changed`);

  const current = rows.find((r) => r.id === matches[0]);
  if (!needsUpdate(current, stage)) {
    console.log(`${formatListLine(current)}  (already ${stage}; unchanged)`);
    return;
  }

  const { data, error } = await db
    .from('contact_submissions')
    .update({ stage, stage_changed_at: new Date().toISOString() })
    .eq('id', matches[0])
    .select(LIST_COLUMNS)
    .single();
  if (error) fail(`update failed: ${error.message}`);
  console.log(formatListLine(data));
}
