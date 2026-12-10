'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { isCountableHost } from '@/lib/page-views';

// Sends one cookie-free page view per page to /api/pv (fenlon11/pmOS#3665). `entry` is true only for the
// first page of this tab's load (not a reload) when the visitor arrived from nowhere or another site. Errors are ignored.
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
    try {
      let entry = false;
      if (!firstSent) {
        firstSent = true;
        // A reload keeps the original referrer, so without this check each reload would count as another landing.
        const nav = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
        entry = nav?.type !== 'reload' && !isInternalReferrer(document.referrer);
      }
      const body = JSON.stringify({ path: pathname, entry });
      if (typeof navigator.sendBeacon === 'function' && navigator.sendBeacon('/api/pv', body)) return;
      fetch('/api/pv', { method: 'POST', body, keepalive: true }).catch(() => {});
    } catch {
      // never break a page over a count
    }
  }, [pathname]);

  return null;
}
