-- Inquiry stage (fenlon11/pmOS#3817): what happened after a consulting inquiry, set by hand with
-- scripts/inquiry-stage.mjs. Nullable, no default, no backfill: a null stage reads as `new`, and the
-- /consulting and /contact inserts never write these columns. RLS and policies unchanged.
ALTER TABLE public.contact_submissions
  ADD COLUMN IF NOT EXISTS stage TEXT,
  ADD COLUMN IF NOT EXISTS stage_changed_at TIMESTAMPTZ;

ALTER TABLE public.contact_submissions
  DROP CONSTRAINT IF EXISTS contact_submissions_stage_check;
ALTER TABLE public.contact_submissions
  ADD CONSTRAINT contact_submissions_stage_check
  CHECK (stage IS NULL OR stage IN ('new', 'call_booked', 'scope_sent', 'won', 'lost'));
