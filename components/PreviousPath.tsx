'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { entryOrigin } from '@/lib/previous-path';

// In-app navigation never updates document.referrer, so the consulting form asks this for the page the
// visitor was on before (fenlon11/pmOS#3655). No storage, no cookies: the origin is written onto the
// history entry itself (fenlon11/pmOS#3803), so Back/Forward onto an entry restores that entry's own
// origin, even when the same path was visited again later from somewhere else.
let current: string | null = null;
let currentFrom: string | null = null;

export function previousPath() {
  return currentFrom;
}

export default function PreviousPath() {
  const pathname = usePathname();
  useEffect(() => {
    // Next.js has already pushed (or restored) the entry for this pathname by the time this runs.
    if (pathname === current) return;
    const { from, stamp } = entryOrigin(window.history.state, current);
    if (stamp) window.history.replaceState(stamp, '');
    currentFrom = from;
    current = pathname;
  }, [pathname]);
  return null;
}
