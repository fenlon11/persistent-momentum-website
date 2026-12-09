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

CREATE OR REPLACE FUNCTION public.bump_site_page_view(p_path text, p_entry boolean)
RETURNS void
LANGUAGE sql
SET search_path = ''
AS $$
  INSERT INTO public.site_page_views_daily AS t (day, path, views, entries)
  VALUES ((now() AT TIME ZONE 'utc')::date, p_path, 1, CASE WHEN p_entry THEN 1 ELSE 0 END)
  ON CONFLICT (day, path) DO UPDATE
    SET views = t.views + 1,
        entries = t.entries + CASE WHEN p_entry THEN 1 ELSE 0 END;
$$;

REVOKE EXECUTE ON FUNCTION public.bump_site_page_view(text, boolean) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bump_site_page_view(text, boolean) TO service_role;
