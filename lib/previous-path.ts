// Origin hints for the consulting form's saved referrer (fenlon11/pmOS#3655, fenlon11/pmOS#3803). Pure, so
// `node --test` can run it; components/PreviousPath.tsx and components/ConsultingForm.tsx apply it.

// The key this site adds to each history entry. Next.js keeps its own keys in the same object.
export const ORIGIN_KEY = 'pmFrom';

type State = Record<string, unknown>;

function asState(state: unknown): State | null {
  return state && typeof state === 'object' ? (state as State) : null;
}

// The origin of the history entry being shown. An entry that already holds one (Back/Forward, a
// reload) keeps it; any other entry is a fresh arrival from `previous`, and `stamp` is the state to
// write onto it, with every existing key kept.
export function entryOrigin(state: unknown, previous: string | null): { from: string | null; stamp: State | null } {
  const current = asState(state);
  if (current && ORIGIN_KEY in current) {
    const from = current[ORIGIN_KEY];
    return { from: typeof from === 'string' ? from : null, stamp: null };
  }
  return { from: previous, stamp: { ...current, [ORIGIN_KEY]: previous } };
}

// The link's ?from=, read once: returns its value and the URL without it (other params and the hash
// kept), or null when there is none.
export function takeFrom(href: string): { from: string; url: string } | null {
  const url = new URL(href);
  const from = url.searchParams.get('from');
  if (from === null) return null;
  url.searchParams.delete('from');
  return { from, url: url.pathname + url.search + url.hash };
}

// The key holding the link's ?from= on the consulting entry (fenlon11/pmOS#3861), so Back to the stripped
// URL still finds it.
export const TAG_KEY = 'pmTag';

// The entry's ?from= tag. With ?from= in the URL: its value, the URL without it, and the state to write
// (every existing key kept, plus the tag). Without: the tag stored on the entry, and nothing to write.
export function entryTag(
  href: string,
  state: unknown,
): { from: string | null; url: string | null; state: State | null } {
  const current = asState(state);
  const taken = takeFrom(href);
  if (taken) return { from: taken.from, url: taken.url, state: { ...current, [TAG_KEY]: taken.from } };
  const stored = current?.[TAG_KEY];
  return { from: typeof stored === 'string' ? stored : null, url: null, state: null };
}
