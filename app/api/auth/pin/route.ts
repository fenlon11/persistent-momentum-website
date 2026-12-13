import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createSessionToken, SESSION_TTL_SECONDS } from '@/lib/dashboard-session';

export async function POST(request: Request) {
  const dashboardPin = process.env.DASHBOARD_PIN;

  // The session key also needs SUPABASE_SERVICE_ROLE_KEY (lib/dashboard-session.ts).
  if (!dashboardPin || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ success: false, error: 'Dashboard PIN not configured' }, { status: 401 });
  }

  const body = await request.json();
  const { pin } = body as { pin: string };

  if (!pin || pin !== dashboardPin) {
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
