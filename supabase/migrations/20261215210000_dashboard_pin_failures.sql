-- Failed dashboard PIN attempts per hashed client key (fenlon11/pmOS#3877). /api/auth/pin locks a
-- client out after 5 misses in 15 minutes. Only a SHA-256 of the client IP is stored, never the IP.
-- RLS on with no policies: only the service role (the site's /api/auth/pin route) reads or writes.
CREATE TABLE IF NOT EXISTS public.dashboard_pin_failures (
  client_key text NOT NULL,
  failed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS dashboard_pin_failures_key_time_idx
  ON public.dashboard_pin_failures (client_key, failed_at);

ALTER TABLE public.dashboard_pin_failures ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.dashboard_pin_recent_failures(p_key text)
RETURNS int
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT count(*)::int
  FROM public.dashboard_pin_failures
  WHERE client_key = p_key
    AND failed_at > now() - interval '15 minutes';
$$;

-- Records one miss and drops rows older than a day, so the table stays bounded.
CREATE OR REPLACE FUNCTION public.note_dashboard_pin_failure(p_key text)
RETURNS void
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  INSERT INTO public.dashboard_pin_failures (client_key) VALUES (p_key);
  DELETE FROM public.dashboard_pin_failures WHERE failed_at < now() - interval '1 day';
$$;

-- Called after a correct PIN: removes that attempt's own row (the client's newest), so successful
-- logins never count toward the lockout. Earlier misses stay counted, and rows written by parallel
-- in-flight attempts are not wiped, so a success cannot reset someone else's count.
CREATE OR REPLACE FUNCTION public.forget_dashboard_pin_attempt(p_key text)
RETURNS void
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  DELETE FROM public.dashboard_pin_failures
  WHERE ctid = (
    SELECT ctid FROM public.dashboard_pin_failures
    WHERE client_key = p_key
    ORDER BY failed_at DESC
    LIMIT 1
  );
$$;

REVOKE EXECUTE ON FUNCTION public.dashboard_pin_recent_failures(text) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.note_dashboard_pin_failure(text) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.forget_dashboard_pin_attempt(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dashboard_pin_recent_failures(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.note_dashboard_pin_failure(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.forget_dashboard_pin_attempt(text) TO service_role;
-- rollback: GRANT EXECUTE ON FUNCTION public.dashboard_pin_recent_failures(text) TO public, anon, authenticated;
-- rollback: GRANT EXECUTE ON FUNCTION public.note_dashboard_pin_failure(text) TO public, anon, authenticated;
-- rollback: GRANT EXECUTE ON FUNCTION public.forget_dashboard_pin_attempt(text) TO public, anon, authenticated;
