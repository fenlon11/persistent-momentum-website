import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

// The session cookie is httpOnly, so only the server can clear it (fenlon11/pmOS#3877).
export async function POST() {
  const cookieStore = await cookies();
  cookieStore.set('dashboard_session', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
  return NextResponse.json({ success: true });
}
