-- Global dashboard PIN failure count across every client key (fenlon11/pmOS#3973). /api/auth/pin pauses
-- login for everyone (503) at 50 failures in 15 minutes, so rotating addresses cannot search forever.
-- Each key counts at most 5 (the per-key limit), so one address racing parallel requests past its own
-- lockout cannot trip the ceiling alone; only many addresses can. Service role only, like
-- dashboard_pin_recent_failures.
CREATE OR REPLACE FUNCTION public.dashboard_pin_recent_failures_all()
RETURNS int
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT coalesce(sum(least(n, 5)), 0)::int
  FROM (
    SELECT count(*) AS n
    FROM public.dashboard_pin_failures
    WHERE failed_at > now() - interval '15 minutes'
    GROUP BY client_key
  ) per_key;
$$;

REVOKE EXECUTE ON FUNCTION public.dashboard_pin_recent_failures_all() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dashboard_pin_recent_failures_all() TO service_role;
-- rollback: GRANT EXECUTE ON FUNCTION public.dashboard_pin_recent_failures_all() TO public, anon, authenticated;
