-- Dashboard "signed out before" cutoff (fenlon11/pmOS#3977). /api/auth/logout records its time here
-- and lib/dashboard-session.ts rejects any session token issued at or before it (whole seconds), so a
-- copied cookie stops working at logout instead of living out its 24 h.
-- One operator dashboard, so one row.
-- RLS on with no policies: only the service role (the site's API routes) reads or writes.
CREATE TABLE IF NOT EXISTS public.dashboard_session_cutoff (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  signed_out_before timestamptz NOT NULL
);

ALTER TABLE public.dashboard_session_cutoff ENABLE ROW LEVEL SECURITY;

-- The cutoff only moves forward: when two logouts overlap, the later time wins whichever lands last.
CREATE OR REPLACE FUNCTION public.record_dashboard_logout(p_at timestamptz)
RETURNS void
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  INSERT INTO public.dashboard_session_cutoff (id, signed_out_before) VALUES (1, p_at)
  ON CONFLICT (id) DO UPDATE
    SET signed_out_before = greatest(public.dashboard_session_cutoff.signed_out_before, excluded.signed_out_before);
$$;

REVOKE EXECUTE ON FUNCTION public.record_dashboard_logout(timestamptz) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_dashboard_logout(timestamptz) TO service_role;
-- Full rollback = the two DROP lines (the function is created in this file). The GRANT line is only
-- the literal inverse of the REVOKE: never run it alone, it would open the RPC to anon/authenticated.
-- rollback: DROP FUNCTION IF EXISTS public.record_dashboard_logout(timestamptz);
-- rollback: DROP TABLE IF EXISTS public.dashboard_session_cutoff;
-- rollback: GRANT EXECUTE ON FUNCTION public.record_dashboard_logout(timestamptz) TO public, anon, authenticated;
