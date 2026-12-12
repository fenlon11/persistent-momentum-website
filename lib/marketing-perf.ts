// Match each posted queue row to its own platform's latest performance snapshot (fenlon11/pmOS#3765).
// Since fenlon11/pmOS#2813 one queue row can carry snapshots for several platforms (an IG reel's
// TikTok/YouTube metrics share its id), so "newest row per id" would show another platform's numbers.
// Framework-free so lib/marketing-perf.test.ts can run it under `node --test`.

export type PerfSnapshot = {
  content_queue_id: string;
  platform: string | null;
  measured_at: string;
  [metric: string]: unknown;
};

// Newest snapshot per (content_queue_id, platform). Order-independent.
export function latestByPostAndPlatform<T extends PerfSnapshot>(rows: T[]): Map<string, T> {
  const latest = new Map<string, T>();
  for (const r of rows) {
    const key = `${r.content_queue_id}\u0000${r.platform ?? ''}`;
    const cur = latest.get(key);
    if (!cur || r.measured_at > cur.measured_at) latest.set(key, r);
  }
  return latest;
}

// The snapshot for a post on its own platform; a null-platform (legacy) snapshot also matches,
// used only when no same-platform snapshot exists.
export function snapshotForPost<T extends PerfSnapshot>(
  latest: Map<string, T>,
  post: { id: string; platform: string | null },
): T | undefined {
  const own = post.platform ? latest.get(`${post.id}\u0000${post.platform}`) : undefined;
  return own ?? latest.get(`${post.id}\u0000`);
}
