-- Dashboard "signed out before" cutoff (fenlon11/pmOS#3977). /api/auth/logout writes now() here and
-- lib/dashboard-session.ts rejects any session token issued at or before it, so a copied cookie
-- stops working at logout instead of living out its 24 h. One operator dashboard, so one row.
-- RLS on with no policies: only the service role (the site's API routes) reads or writes.
CREATE TABLE IF NOT EXISTS public.dashboard_session_cutoff (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  signed_out_before timestamptz NOT NULL
);

ALTER TABLE public.dashboard_session_cutoff ENABLE ROW LEVEL SECURITY;

-- rollback: DROP TABLE IF EXISTS public.dashboard_session_cutoff;
