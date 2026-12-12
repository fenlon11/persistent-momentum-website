-- fenlon11/pmOS#3723: once the day is over its 1000-path cap ('/other' exists), an unseen path goes
-- straight to '/other' without the advisory lock or count(*), so a random-path flood cannot serialise
-- real bumps on one lock. Under the cap nothing changes. CREATE OR REPLACE keeps the function's owner
-- and grants (EXECUTE for service_role only, from 20261209140000), and it stays SECURITY INVOKER with
-- an empty search_path. '/other' is only ever written by the over-cap branch: a posted '/other' is a no-op
-- here (the app before this change still accepts it) and lib/page-views.ts normalizePath refuses it.
CREATE OR REPLACE FUNCTION public.bump_site_page_view(p_path text, p_entry boolean)
RETURNS void
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_day date := (now() AT TIME ZONE 'utc')::date;
  v_path text := p_path;
  v_entry integer := CASE WHEN p_entry THEN 1 ELSE 0 END;
BEGIN
  IF p_path = '/other' THEN
    RETURN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.site_page_views_daily WHERE day = v_day AND path = v_path) THEN
    IF EXISTS (SELECT 1 FROM public.site_page_views_daily WHERE day = v_day AND path = '/other') THEN
      -- Over the cap already: no lock, no count.
      v_path := '/other';
    ELSE
      -- Serialise only new-path inserts under the cap so concurrent calls cannot overshoot it.
      PERFORM pg_advisory_xact_lock(hashtext('site_page_views_daily'));
      IF NOT EXISTS (SELECT 1 FROM public.site_page_views_daily WHERE day = v_day AND path = v_path)
         AND (SELECT count(*) FROM public.site_page_views_daily WHERE day = v_day) >= 1000 THEN
        v_path := '/other';
      END IF;
    END IF;
  END IF;
  INSERT INTO public.site_page_views_daily AS t (day, path, views, entries)
  VALUES (v_day, v_path, 1, v_entry)
  ON CONFLICT (day, path) DO UPDATE
    SET views = t.views + 1,
        entries = t.entries + v_entry;
END;
$$;
