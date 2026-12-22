import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  createDeviceToken,
  createSessionToken,
  DEVICE_TTL_SECONDS,
  SESSION_TTL_SECONDS,
  verifyDeviceToken,
} from '@/lib/dashboard-session';
import {
  clientKey,
  globalCeilingReached,
  isLockedOut,
  limiterFailsClosed,
  parsePinBody,
  pinMatches,
  PIN_WINDOW_MINUTES,
} from '@/lib/pin-guard';
import { supabaseAdmin } from '@/lib/supabase';

// Any production build (Vercel production, previews, `next start`) fails closed when the failure counter
// is unreachable; `next dev` has no creds and skips it.
function limiterUnavailable() {
  return limiterFailsClosed(process.env)
    ? NextResponse.json({ success: false, error: 'Login is unavailable. Try again later.' }, { status: 503 })
    : null;
}

function lockedOut() {
  return NextResponse.json(
    { success: false, error: `Too many attempts. Try again in ${PIN_WINDOW_MINUTES} minutes.` },
    { status: 429, headers: { 'Retry-After': String(PIN_WINDOW_MINUTES * 60) } },
  );
}

function globallyPaused() {
  return NextResponse.json(
    { success: false, error: 'Login is paused. Try again later.' },
    { status: 503, headers: { 'Retry-After': String(PIN_WINDOW_MINUTES * 60) } },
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
  const cookieStore = await cookies();
  // A browser that logged in before gets the higher global ceiling, PIN_TRUSTED_GLOBAL_MAX_FAILURES
  // (fenlon11/pmOS#3987 and issue 4034), not none; its own per-key limit still applies.
  const trustedDevice = verifyDeviceToken(cookieStore.get('dashboard_device')?.value);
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
      // attempts per window ever reach the compare. A correct PIN removes its own row below.
      const noted = await supabaseAdmin.rpc('note_dashboard_pin_failure', { p_key: key });
      const after = noted.error ? noted : await supabaseAdmin.rpc('dashboard_pin_recent_failures', { p_key: key });
      if (after.error) {
        const closed = limiterUnavailable();
        if (closed) return closed;
      } else if (isLockedOut(Number(after.data) - 1)) {
        return lockedOut();
      } else {
        // Global ceiling across every key (fenlon11/pmOS#3973): address rotation gets 5 guesses per key,
        // but never more than PIN_GLOBAL_MAX_FAILURES per window in total (PIN_TRUSTED_GLOBAL_MAX_FAILURES
        // for a trusted device, fenlon11/pmOS issue 4034). Own row excluded, as above. Both paths fail
        // closed when the global count is unreachable: a trusted device no longer skips this RPC.
        const all = await supabaseAdmin.rpc('dashboard_pin_recent_failures_all');
        if (all.error) {
          const closed = limiterUnavailable();
          if (closed) return closed;
        } else if (globalCeilingReached(Number(all.data) - 1, trustedDevice)) {
          console.error('dashboard PIN global failure ceiling reached', Number(all.data) - 1);
          // A paused attempt never reached the compare, so it takes back its row: retries during the
          // pause neither extend it nor count toward this key's own lockout.
          const forgot = await supabaseAdmin.rpc('forget_dashboard_pin_attempt', { p_key: key });
          if (forgot.error) console.error('forget_dashboard_pin_attempt failed', forgot.error);
          return globallyPaused();
        }
      }
    }
  } else {
    const closed = limiterUnavailable();
    if (closed) return closed;
  }

  if (!pinMatches(pin, dashboardPin)) {
    return NextResponse.json({ success: false, error: 'Invalid PIN' }, { status: 401 });
  }

  // A correct PIN takes back its own attempt, so successful logins never count toward the lockout.
  if (supabaseAdmin) {
    const forgot = await supabaseAdmin.rpc('forget_dashboard_pin_attempt', { p_key: key });
    if (forgot.error) console.error('forget_dashboard_pin_attempt failed', forgot.error);
  }

  cookieStore.set('dashboard_session', createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
  cookieStore.set('dashboard_device', createDeviceToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: DEVICE_TTL_SECONDS,
  });

  return NextResponse.json({ success: true });
}
