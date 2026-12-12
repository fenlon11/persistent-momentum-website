import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { declaresOversizedBody, handlePageView, readCappedBody } from '@/lib/page-views';

// First-party page-view counter (fenlon11/pmOS#3665). Always 204, no body, no cookie; logic in lib/page-views.ts.
async function bump(path: string, entry: boolean) {
  if (!supabaseAdmin) throw new Error('Supabase not configured');
  const { error } = await supabaseAdmin.rpc('bump_site_page_view', { p_path: path, p_entry: entry });
  if (error) throw new Error(error.message);
}

export async function POST(request: NextRequest) {
  // A real beacon body is well under 1 KB: refuse a declared-large one unread, and stop reading any body past 1 KB.
  if (declaresOversizedBody(request.headers.get('content-length'))) return new Response(null, { status: 204 });
  const body = await readCappedBody(request.body);
  if (body === null) return new Response(null, { status: 204 });
  await handlePageView(
    {
      host: request.headers.get('host'),
      userAgent: request.headers.get('user-agent'),
      body,
      secFetchSite: request.headers.get('sec-fetch-site'),
      origin: request.headers.get('origin'),
    },
    bump,
  );
  return new Response(null, { status: 204 });
}
