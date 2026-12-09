import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { handlePageView } from '@/lib/page-views';

// First-party page-view counter (fenlon11/pmOS#3665). Always 204, no body, no cookie; logic in lib/page-views.ts.
async function bump(path: string, entry: boolean) {
  if (!supabaseAdmin) throw new Error('Supabase not configured');
  const { error } = await supabaseAdmin.rpc('bump_site_page_view', { p_path: path, p_entry: entry });
  if (error) throw new Error(error.message);
}

export async function POST(request: NextRequest) {
  const body = await request.text().catch(() => '');
  await handlePageView(
    { host: request.headers.get('host'), userAgent: request.headers.get('user-agent'), body },
    bump,
  );
  return new Response(null, { status: 204 });
}
