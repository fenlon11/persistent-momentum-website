'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// In-app navigation never updates document.referrer, so the consulting form asks this for the page the
// visitor was on before (fenlon11/pmOS#3655). Held in memory only: no storage, no cookies.
// Each page remembers where the visitor came from when they first opened it, so Back/Forward onto a page
// restores that origin instead of crediting the page they just left.
let current: string | null = null;
let popTarget: string | null = null;
const arrivedFrom = new Map<string, string | null>();

export function previousPath() {
  return current === null ? null : (arrivedFrom.get(current) ?? null);
}

export default function PreviousPath() {
  const pathname = usePathname();
  useEffect(() => {
    // popstate fires before the router re-renders, so the next pathname change knows it was Back/Forward.
    // A hash-only Back/Forward keeps the pathname, so it marks nothing. usePathname() is decoded.
    const onPop = () => {
      let path = window.location.pathname;
      try {
        path = decodeURI(path);
      } catch {}
      popTarget = path === current ? null : path;
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  useEffect(() => {
    if (pathname === current) return;
    const isPop = popTarget === pathname;
    popTarget = null;
    if (!isPop || !arrivedFrom.has(pathname)) arrivedFrom.set(pathname, current);
    current = pathname;
  }, [pathname]);
  return null;
}
