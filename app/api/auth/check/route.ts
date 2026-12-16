import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { isDashboardSessionLive } from '@/lib/dashboard-session';

export async function GET() {
  const cookieStore = await cookies();
  const authenticated = await isDashboardSessionLive(cookieStore);
  return NextResponse.json({ authenticated });
}
