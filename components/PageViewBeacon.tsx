'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { isCountableHost, isLandingNavigation, shouldDeferForPrerender } from '@/lib/page-views';

// Sends one cookie-free page view per page to /api/pv (fenlon11/pmOS#3665). `entry` is true only for the
// first page of this tab's load (not a reload or back/forward) when the visitor arrived from nowhere or another site. Errors are ignored.
let firstSent = false;

// Same origin, or apex <-> www of the production site, is internal navigation, not a landing.
function isInternalReferrer(ref: string): boolean {
  if (!ref) return false;
  try {
    const { origin, host } = new URL(ref);
    return origin === window.location.origin || (isCountableHost(host) && isCountableHost(window.location.host));
  } catch {
    return false;
  }
}

export default function PageViewBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    const send = () => {
      try {
        // app/not-found.tsx marks a 404 render; a mistyped URL is not a page view (fenlon11/pmOS#3723). A 404
        // landing still spends the tab's first page, so the next page is not counted as the landing.
        const skip = document.querySelector('[data-pv-skip]') !== null;
        let entry = false;
        if (!firstSent) {
          firstSent = true;
          // A reload or a back/forward load keeps the original referrer, so without this check each would count as another landing.
          const nav = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
          entry = isLandingNavigation(nav?.type, isInternalReferrer(document.referrer));
        }
        if (skip) return;
        const body = JSON.stringify({ path: pathname, entry });
        if (typeof navigator.sendBeacon === 'function' && navigator.sendBeacon('/api/pv', body)) return;
        fetch('/api/pv', { method: 'POST', body, keepalive: true }).catch(() => {});
      } catch {
        // never break a page over a count
      }
    };
    // A speculative prerender the visitor never sees is not a view and must not spend the tab's landing
    // (fenlon11/pmOS#3839): wait for activation, once; a prerender that is discarded sends nothing.
    const doc = document as Document & { prerendering?: boolean };
    if (shouldDeferForPrerender(doc.prerendering)) {
      document.addEventListener('prerenderingchange', send, { once: true });
      return () => document.removeEventListener('prerenderingchange', send);
    }
    send();
  }, [pathname]);

  return null;
}
