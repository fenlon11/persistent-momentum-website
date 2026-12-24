// Sign-up funnel plumbing, 2026-12-24 audit area C: no HubSpot script on every page, campaign tags that survive
// browsing, thin tag pages out of the sitemap. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { currentAttribution, nextAttribution, readStoredAttribution, sanitizeAttribution } from './attribution.ts';
import { buildHubSpotPayload } from './consulting.ts';
import { isIndexableTag, MIN_INDEXABLE_TAG_ARTICLES } from './seo/tags.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('the root layout loads no HubSpot script or chat; the app has no other script loader for it', () => {
  const layout = read('app/layout.tsx');
  assert.doesNotMatch(layout, /hs-scripts|hubspot|next\/script/i);
});

test('the privacy page describes the tracking the site does: no HubSpot cookies, campaign tags disclosed', () => {
  const privacy = read('app/privacy/page.tsx').replace(/\s+/g, ' ');
  assert.doesNotMatch(privacy, /HubSpot analytics cookies/);
  assert.match(privacy, /campaign tags.*saved with your sign-up/);
});

test('the consulting form post to HubSpot works without the tracking cookie', () => {
  const input = { name: 'Ada', email: 'reader@test.example', phone: '', company: 'Test', message: 'Hello there, a real message.' } as never;
  const payload = buildHubSpotPayload(input, undefined);
  assert.equal(payload.context.hutk, undefined);
});

test('campaign tags survive browsing from the landing page to /newsletter', () => {
  const landing = nextAttribution({}, '?utm_source=instagram&utm_medium=social&utm_campaign=tmu-daily&utm_content=reel', '/');
  assert.deepEqual(landing, { utm_source: 'instagram', utm_medium: 'social', utm_campaign: 'tmu-daily', utm_content: 'reel', landing_path: '/' });
  assert.deepEqual(nextAttribution(landing, '', '/newsletter'), landing);
});

test('a visit with no tags records only its landing path; a newer tagged link replaces the old tags', () => {
  const first = nextAttribution({}, '', '/news/example');
  assert.deepEqual(first, { landing_path: '/news/example' });
  assert.deepEqual(nextAttribution(first, '', '/'), first);
  const second = nextAttribution(first, '?utm_source=facebook', '/newsletter');
  assert.deepEqual(second, { utm_source: 'facebook', landing_path: '/newsletter' });
});

test('attribution helpers drop junk, cap length and never throw', () => {
  assert.deepEqual(sanitizeAttribution({ utm_source: ' a ', utm_medium: '', other: 'x', utm_campaign: 5 }), { utm_source: 'a' });
  assert.deepEqual(sanitizeAttribution('nope'), {});
  assert.deepEqual(readStoredAttribution({ getItem: () => '{not json' }), {});
  assert.deepEqual(readStoredAttribution(undefined), {});
  const blocked = { get sessionStorage(): never { throw new Error('SecurityError'); }, location: { search: '', pathname: '/' } };
  assert.deepEqual(currentAttribution(blocked), {});
});

test('tag pages need three articles to be indexable', () => {
  assert.equal(MIN_INDEXABLE_TAG_ARTICLES, 3);
  assert.equal(isIndexableTag(1), false);
  assert.equal(isIndexableTag(2), false);
  assert.equal(isIndexableTag(3), true);
});
