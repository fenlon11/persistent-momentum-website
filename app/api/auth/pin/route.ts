import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createSessionToken, SESSION_TTL_SECONDS } from '@/lib/dashboard-session';
import { clientKey, isLockedOut, parsePinBody, pinMatches, PIN_WINDOW_MINUTES } from '@/lib/pin-guard';
import { supabaseAdmin } from '@/lib/supabase';

// Production fails closed when the failure counter is unreachable; local dev has no creds and skips it.
function limiterUnavailable() {
  return process.env.VERCEL_ENV === 'production'
    ? NextResponse.json({ success: false, error: 'Login is unavailable. Try again later.' }, { status: 503 })
    : null;
}

function lockedOut() {
  return NextResponse.json(
    { success: false, error: `Too many attempts. Try again in ${PIN_WINDOW_MINUTES} minutes.` },
    { status: 429, headers: { 'Retry-After': String(PIN_WINDOW_MINUTES * 60) } },
  );
}

export async function POST(request: Request) {
  const dashboardPin = process.env.DASHBOARD_PIN;

  // The session key also needs SUPABASE_SERVICE_ROLE_KEY (lib/dashboard-session.ts).
  if (!dashboardPin || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ success: false, error: 'Dashboard PIN not configured' }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    raw = null;
  }
  const pin = parsePinBody(raw);
  if (pin === null) {
    return NextResponse.json({ success: false, error: 'Invalid request' }, { status: 400 });
  }

  const key = clientKey(request.headers);
  if (supabaseAdmin) {
    // Cheap check first, so a locked-out client adds no rows.
    const before = await supabaseAdmin.rpc('dashboard_pin_recent_failures', { p_key: key });
    if (before.error) {
      const closed = limiterUnavailable();
      if (closed) return closed;
    } else if (isLockedOut(Number(before.data))) {
      return lockedOut();
    } else {
      // Record the attempt BEFORE comparing, then recount: requests sent in parallel all pass the
      // first check, but each one's own row lands before its recount, so at most PIN_MAX_FAILURES
      // attempts per window ever reach the compare. A correct PIN also uses one attempt.
      const noted = await supabaseAdmin.rpc('note_dashboard_pin_failure', { p_key: key });
      const after = noted.error ? noted : await supabaseAdmin.rpc('dashboard_pin_recent_failures', { p_key: key });
      if (after.error) {
        const closed = limiterUnavailable();
        if (closed) return closed;
      } else if (isLockedOut(Number(after.data) - 1)) {
        return lockedOut();
      }
    }
  } else {
    const closed = limiterUnavailable();
    if (closed) return closed;
  }

  if (!pinMatches(pin, dashboardPin)) {
    return NextResponse.json({ success: false, error: 'Invalid PIN' }, { status: 401 });
  }

  const cookieStore = await cookies();
  cookieStore.set('dashboard_session', createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });

  return NextResponse.json({ success: true });
}
