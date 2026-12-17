-- Newsletter sign-up company size (fenlon11/pmOS#3984): the optional select on the sign-up form, one of
-- lib/company-sizes.ts COMPANY_SIZES. Nullable, no default, no backfill: existing rows read null, and a
-- deploy without the field keeps inserting. RLS and policies unchanged.
ALTER TABLE public.newsletter_signups
  ADD COLUMN IF NOT EXISTS company_size TEXT;

ALTER TABLE public.newsletter_signups
  DROP CONSTRAINT IF EXISTS newsletter_signups_company_size_check;
ALTER TABLE public.newsletter_signups
  ADD CONSTRAINT newsletter_signups_company_size_check
  CHECK (company_size IS NULL OR company_size IN ('1-5', '5-25', '25-50', '50-100', '100-500', '500-1000', '1000+'));
