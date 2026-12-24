'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { ATTRIBUTION_STORAGE_KEY, nextAttribution, readStoredAttribution } from '@/lib/attribution';

// Remembers the campaign tags of the visit for this tab only (sessionStorage: no cookie, nothing leaves
// the browser until a sign-up posts it), so a visitor who lands on a tagged link and browses on is still
// attributed when they subscribe. Errors are ignored: storage can be blocked.
export default function AttributionCapture() {
  const pathname = usePathname();
  useEffect(() => {
    try {
      const next = nextAttribution(readStoredAttribution(window.sessionStorage), window.location.search, pathname);
      window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // never break a page over tracking
    }
  }, [pathname]);
  return null;
}
