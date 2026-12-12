// Platform matching for the marketing route (fenlon11/pmOS#3765). Run with `npm test`; no database.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { latestByPostAndPlatform, snapshotForPost } from './marketing-perf.ts';

const snap = (id: string, platform: string | null, measured_at: string, views: number) =>
  ({ content_queue_id: id, platform, measured_at, views });

test('an instagram post with a newer tiktok snapshot shows the instagram numbers', () => {
  const rows = [
    snap('a', 'tiktok', '2026-12-11T10:00:00Z', 900),
    snap('a', 'youtube', '2026-12-11T09:00:00Z', 500),
    snap('a', 'instagram', '2026-12-10T08:00:00Z', 120),
    snap('a', 'instagram', '2026-12-09T08:00:00Z', 50),
  ];
  const got = snapshotForPost(latestByPostAndPlatform(rows), { id: 'a', platform: 'instagram' });
  assert.equal(got?.views, 120);
});

test('a facebook queue row shows its facebook snapshot', () => {
  const rows = [snap('f', 'facebook', '2026-12-10T08:00:00Z', 40), snap('f', 'tiktok', '2026-12-11T08:00:00Z', 7)];
  assert.equal(snapshotForPost(latestByPostAndPlatform(rows), { id: 'f', platform: 'facebook' })?.views, 40);
});

test('a legacy null-platform snapshot still matches', () => {
  const rows = [snap('l', null, '2026-12-01T08:00:00Z', 33)];
  assert.equal(snapshotForPost(latestByPostAndPlatform(rows), { id: 'l', platform: 'instagram' })?.views, 33);
});

test('newest wins regardless of input order', () => {
  const rows = [snap('a', 'instagram', '2026-12-09T08:00:00Z', 50), snap('a', 'instagram', '2026-12-10T08:00:00Z', 120)];
  assert.equal(snapshotForPost(latestByPostAndPlatform(rows), { id: 'a', platform: 'instagram' })?.views, 120);
});

test('a post with only other-platform snapshots gets none', () => {
  const rows = [snap('a', 'tiktok', '2026-12-11T10:00:00Z', 900)];
  assert.equal(snapshotForPost(latestByPostAndPlatform(rows), { id: 'a', platform: 'instagram' }), undefined);
});
