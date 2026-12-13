import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { isDashboardSession } from '@/lib/dashboard-session';

export async function GET() {
  const cookieStore = await cookies();
  const authenticated = isDashboardSession(cookieStore);
  return NextResponse.json({ authenticated });
}
