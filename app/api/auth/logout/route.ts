import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { isDashboardSessionLive } from '@/lib/dashboard-session';
import { supabaseAdmin } from '@/lib/supabase';

// The session cookie is httpOnly, so only the server can clear it (fenlon11/pmOS#3877).
// Clearing it is not enough: a copied cookie would stay valid until it expires, so the logout
// also records a cutoff that rejects every token issued before now (fenlon11/pmOS#3977).
// Only a live session may move the cutoff, so an anonymous POST cannot sign the operator out.
export async function POST() {
  const cookieStore = await cookies();
  let recorded: { error: unknown } = { error: null };
  if (await isDashboardSessionLive(cookieStore)) {
    recorded = supabaseAdmin
      ? await supabaseAdmin
          .from('dashboard_session_cutoff')
          .upsert({ id: 1, signed_out_before: new Date().toISOString() })
      : { error: new Error('Supabase admin client not configured') };
  }

  cookieStore.set('dashboard_session', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });

  if (recorded.error) {
    console.error('dashboard session cutoff write failed', recorded.error);
    return NextResponse.json(
      { success: false, error: 'Signed out on this device only. Other copies of the session may still work.' },
      { status: 500 },
    );
  }
  return NextResponse.json({ success: true });
}
