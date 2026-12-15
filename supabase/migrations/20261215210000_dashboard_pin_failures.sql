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

REVOKE EXECUTE ON FUNCTION public.dashboard_pin_recent_failures(text) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.note_dashboard_pin_failure(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dashboard_pin_recent_failures(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.note_dashboard_pin_failure(text) TO service_role;
-- rollback: GRANT EXECUTE ON FUNCTION public.dashboard_pin_recent_failures(text) TO public, anon, authenticated;
-- rollback: GRANT EXECUTE ON FUNCTION public.note_dashboard_pin_failure(text) TO public, anon, authenticated;
