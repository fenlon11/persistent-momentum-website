-- Self-audit score carried into the consulting inquiry (fenlon11/pmOS#3656). Nullable, no
-- backfill: only inquiries sent from /consulting after /self-audit carry them. RLS unchanged.
ALTER TABLE public.contact_submissions
  ADD COLUMN IF NOT EXISTS audit_score INT,
  ADD COLUMN IF NOT EXISTS audit_band TEXT,
  ADD COLUMN IF NOT EXISTS audit_top_three TEXT[];
