-- First-party, cookie-free page-view count per path per UTC day (fenlon11/pmOS#3665, pm/N33).
-- No IP, user agent, referrer or visitor identifier is stored. RLS on with no policies: only the
-- service role (the site's /api/pv route) writes, through bump_site_page_view.
CREATE TABLE IF NOT EXISTS public.site_page_views_daily (
  day date NOT NULL,
  path text NOT NULL,
  views integer NOT NULL DEFAULT 0,
  entries integer NOT NULL DEFAULT 0,
  PRIMARY KEY (day, path)
);

ALTER TABLE public.site_page_views_daily ENABLE ROW LEVEL SECURITY;

-- Anyone can post a well-formed path to /api/pv, so past 1000 distinct paths in a UTC day a new path
-- is counted under '/other' instead of getting its own row: the table cannot grow without bound.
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
  IF NOT EXISTS (SELECT 1 FROM public.site_page_views_daily WHERE day = v_day AND path = v_path) THEN
    -- Serialise only new-path inserts so concurrent calls cannot overshoot the cap.
    PERFORM pg_advisory_xact_lock(hashtext('site_page_views_daily'));
    IF NOT EXISTS (SELECT 1 FROM public.site_page_views_daily WHERE day = v_day AND path = v_path)
       AND (SELECT count(*) FROM public.site_page_views_daily WHERE day = v_day) >= 1000 THEN
      v_path := '/other';
    END IF;
  END IF;
  INSERT INTO public.site_page_views_daily AS t (day, path, views, entries)
  VALUES (v_day, v_path, 1, v_entry)
  ON CONFLICT (day, path) DO UPDATE
    SET views = t.views + 1,
        entries = t.entries + v_entry;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.bump_site_page_view(text, boolean) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bump_site_page_view(text, boolean) TO service_role;
