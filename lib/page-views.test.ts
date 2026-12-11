// Page-view counter logic (fenlon11/pmOS#3665). Run with `npm test`; `bump` is stubbed, no database.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handlePageView, isBot, isCountableHost, isSameOriginRequest, normalizePath } from './page-views.ts';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15';
const HOST = 'persistentmomentum.com';

test('normalizePath strips query/hash, lowercases, drops trailing slash, keeps /', () => {
  assert.equal(normalizePath('/'), '/');
  assert.equal(normalizePath('/News/Foo/?utm=x#top'), '/news/foo');
  assert.equal(normalizePath('/consulting#form'), '/consulting');
  assert.equal(normalizePath('/?q=1'), '/');
});

test('normalizePath refuses api, _next, dashboard, odd characters, over-long and non-paths', () => {
  for (const p of ['/api', '/api/pv', '/_next/static/x.js', '/dashboard', '/dashboard/fleet', '/dashboards',
    '/news/caf%C3%A9', '/a b', '/x"y', '/' + 'a'.repeat(120), 'news', '', 'https://persistentmomentum.com/']) {
    assert.equal(normalizePath(p), null, p);
  }
  assert.equal(normalizePath(42), null);
  assert.equal(normalizePath('/' + 'a'.repeat(119)), '/' + 'a'.repeat(119));
});

test('isCountableHost: apex and www only', () => {
  assert.equal(isCountableHost('persistentmomentum.com'), true);
  assert.equal(isCountableHost('www.persistentmomentum.com'), true);
  assert.equal(isCountableHost('WWW.PersistentMomentum.com'), true);
  assert.equal(isCountableHost('persistent-momentum-website-git-x.vercel.app'), false);
  assert.equal(isCountableHost('localhost:3000'), false);
  assert.equal(isCountableHost('localhost'), false);
  assert.equal(isCountableHost(null), false);
});

test('isBot matches crawlers, headless and empty UA', () => {
  for (const ua of ['Googlebot/2.1', 'bingbot', 'AhrefsCrawler', 'Baiduspider', 'Yahoo! Slurp',
    'Mozilla/5.0 HeadlessChrome/120', 'Chrome-Lighthouse', '', null]) {
    assert.equal(isBot(ua), true, String(ua));
  }
  assert.equal(isBot(UA), false);
});

function recorder(impl: () => Promise<void> = async () => {}) {
  const calls: [string, boolean][] = [];
  return { calls, bump: (path: string, entry: boolean) => { calls.push([path, entry]); return impl(); } };
}

test('handlePageView counts a production view, with entry only when sent true', async () => {
  const r = recorder();
  assert.deepEqual(await handlePageView({ host: HOST, userAgent: UA, body: '{"path":"/news/x/","entry":true}' }, r.bump), { status: 204 });
  assert.deepEqual(await handlePageView({ host: HOST, userAgent: UA, body: { path: '/', entry: 'yes' } }, r.bump), { status: 204 });
  assert.deepEqual(r.calls, [['/news/x', true], ['/', false]]);
});

test('handlePageView never calls bump for a preview host, localhost, a bot or a refused path', async () => {
  const r = recorder();
  const body = '{"path":"/","entry":true}';
  for (const req of [
    { host: 'persistent-momentum-website-git-x.vercel.app', userAgent: UA, body },
    { host: 'localhost:3000', userAgent: UA, body },
    { host: HOST, userAgent: 'Googlebot/2.1', body },
    { host: HOST, userAgent: '', body },
    { host: HOST, userAgent: UA, body: '{"path":"/api/pv"}' },
    { host: HOST, userAgent: UA, body: '{"path":"/dashboard"}' },
    { host: HOST, userAgent: UA, body: 'not json' },
    { host: HOST, userAgent: UA, body: '' },
  ]) {
    assert.deepEqual(await handlePageView(req, r.bump, () => {}), { status: 204 });
  }
  assert.deepEqual(r.calls, []);
});

test('handlePageView returns 204 and logs once when bump rejects (e.g. function not there yet)', async () => {
  const logged: unknown[][] = [];
  const r = recorder(() => Promise.reject(new Error('function public.bump_site_page_view does not exist')));
  const res = await handlePageView({ host: HOST, userAgent: UA, body: '{"path":"/"}' }, r.bump, (...a) => logged.push(a));
  assert.deepEqual(res, { status: 204 });
  assert.equal(r.calls.length, 1);
  assert.equal(logged.length, 1);
  assert.match(String(logged[0][1]), /does not exist/);
});

test('handlePageView returns 204 when bump hangs past the timeout', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const logged: unknown[][] = [];
  const pending = handlePageView({ host: HOST, userAgent: UA, body: '{"path":"/"}' }, () => new Promise(() => {}), (...a) => logged.push(a));
  t.mock.timers.tick(1500);
  assert.deepEqual(await pending, { status: 204 });
  assert.match(String(logged[0][1]), /timed out/);
});

test('isSameOriginRequest refuses cross-site and foreign-origin beacons, allows ours and header-less ones', () => {
  assert.equal(isSameOriginRequest('same-origin', 'https://persistentmomentum.com'), true);
  assert.equal(isSameOriginRequest('same-origin', null), true);
  assert.equal(isSameOriginRequest(null, null), true);
  assert.equal(isSameOriginRequest(null, 'https://www.persistentmomentum.com'), true);
  for (const site of ['cross-site', 'same-site', 'none']) assert.equal(isSameOriginRequest(site, null), false, site);
  for (const origin of ['https://evil.example', 'null', 'not a url', 'https://persistent-momentum-website-git-x.vercel.app']) {
    assert.equal(isSameOriginRequest(null, origin), false, origin);
  }
});

test('handlePageView skips bump for a cross-site beacon and still returns 204', async () => {
  const r = recorder();
  const body = '{"path":"/x1"}';
  for (const extra of [
    { secFetchSite: 'cross-site' },
    { secFetchSite: 'cross-site', origin: 'https://evil.example' },
    { origin: 'https://evil.example' },
  ]) {
    assert.deepEqual(await handlePageView({ host: HOST, userAgent: UA, body, ...extra }, r.bump), { status: 204 });
  }
  assert.deepEqual(r.calls, []);
  await handlePageView({ host: HOST, userAgent: UA, body, secFetchSite: 'same-origin', origin: `https://${HOST}` }, r.bump);
  await handlePageView({ host: HOST, userAgent: UA, body }, r.bump);
  assert.deepEqual(r.calls, [['/x1', false], ['/x1', false]]);
});
