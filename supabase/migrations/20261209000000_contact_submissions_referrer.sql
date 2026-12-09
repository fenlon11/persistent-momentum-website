-- Which page sent a consulting inquiry (fenlon11/pmOS#3655). Written by /api/consulting from a fixed
-- set (lib/consulting.ts REFERRERS); `source` stays 'consulting'. Nullable, no default, no backfill:
-- existing rows stay as they are. RLS unchanged (service-role inserts only).
ALTER TABLE public.contact_submissions ADD COLUMN IF NOT EXISTS referrer TEXT;
