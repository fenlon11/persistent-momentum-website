'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// Sends one cookie-free page view per page to /api/pv (fenlon11/pmOS#3665). `entry` is true only for the
// first page of this tab's load when the visitor arrived from nowhere or another site. Errors are ignored.
let firstSent = false;

export default function PageViewBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    try {
      let entry = false;
      if (!firstSent) {
        firstSent = true;
        const ref = document.referrer;
        entry = !ref || !(ref === window.location.origin || ref.startsWith(window.location.origin + '/'));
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
