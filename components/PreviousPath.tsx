'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// In-app navigation never updates document.referrer, so the consulting form asks this for the page the
// visitor was on before (fenlon11/pmOS#3655). Held in memory only: no storage, no cookies.
let current: string | null = null;
let previous: string | null = null;

export function previousPath() {
  return previous;
}

export default function PreviousPath() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname !== current) {
      previous = current;
      current = pathname;
    }
  }, [pathname]);
  return null;
}
