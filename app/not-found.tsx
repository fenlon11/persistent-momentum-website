import NextNotFound from 'next/dist/client/components/builtin/not-found';

// Next's own 404 (same look and copy), plus a marker that tells PageViewBeacon not to count the render
// (fenlon11/pmOS#3723): without it every mistyped URL got its own page-view row. The import is Next's
// internal module (checked on next 15.5.29); recheck it on every Next upgrade — a move fails the build.
export default function NotFound() {
  return (
    <>
      <span data-pv-skip hidden />
      <NextNotFound />
    </>
  );
}
