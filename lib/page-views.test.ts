// Page-view counter logic (fenlon11/pmOS#3665). Run with `npm test`; `bump` is stubbed, no database.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  declaresOversizedBody, handlePageView, handlePageViewRequest, isBot, isCountableHost, isLandingNavigation, isSameOriginRequest,
  normalizePath, readCappedBody, sendsFetchMetadata, shouldDeferForPrerender,
} from './page-views.ts';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15';
const HOST = 'persistentmomentum.com';
const SAME = { secFetchSite: 'same-origin' };
const OLD_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/70.0.3538.77 Safari/537.36';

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
  assert.deepEqual(await handlePageView({ host: HOST, userAgent: UA, body: '{"path":"/news/x/","entry":true}', ...SAME }, r.bump), { status: 204 });
  assert.deepEqual(await handlePageView({ host: HOST, userAgent: UA, body: { path: '/', entry: 'yes' }, ...SAME }, r.bump), { status: 204 });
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
    { host: HOST, userAgent: UA, body: '{"path":"/api/pv"}', ...SAME },
    { host: HOST, userAgent: UA, body: '{"path":"/dashboard"}', ...SAME },
    { host: HOST, userAgent: UA, body: 'not json', ...SAME },
    { host: HOST, userAgent: UA, body: '', ...SAME },
  ]) {
    assert.deepEqual(await handlePageView(req, r.bump, () => {}), { status: 204 });
  }
  assert.deepEqual(r.calls, []);
});

test('handlePageView returns 204 and logs once when bump rejects (e.g. function not there yet)', async () => {
  const logged: unknown[][] = [];
  const r = recorder(() => Promise.reject(new Error('function public.bump_site_page_view does not exist')));
  const res = await handlePageView({ host: HOST, userAgent: UA, body: '{"path":"/"}', ...SAME }, r.bump, (...a) => logged.push(a));
  assert.deepEqual(res, { status: 204 });
  assert.equal(r.calls.length, 1);
  assert.equal(logged.length, 1);
  assert.match(String(logged[0][1]), /does not exist/);
});

test('handlePageView returns 204 when bump hangs past the timeout', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const logged: unknown[][] = [];
  const pending = handlePageView({ host: HOST, userAgent: UA, body: '{"path":"/"}', ...SAME }, () => new Promise(() => {}), (...a) => logged.push(a));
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
  await handlePageView({ host: HOST, userAgent: OLD_UA, body }, r.bump);
  assert.deepEqual(r.calls, [['/x1', false], ['/x1', false]]);
});

// fenlon11/pmOS#3723 count-integrity hardening.
const CHROME_120 = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

test('isBot drops crawler tokens but counts the CUBOT phone brand', () => {
  for (const ua of [
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
    'Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse',
    'Lighthouse',
    'Pingdom.com_bot_version_1.4_(http://www.pingdom.com/)',
    'Mozilla/5.0 (compatible; botify; http://botify.com)',
    'Mozilla/5.0 (compatible; YandexImages/3.0; +http://yandex.com/bots)',
    'Mozilla/5.0 (compatible; YandexMetrika/2.0; +http://yandex.com/bots)',
  ]) {
    assert.equal(isBot(ua), true, ua);
  }
  for (const ua of [
    'Mozilla/5.0 (Linux; Android 10; CUBOT X30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
    'Mozilla/5.0 (Linux; Android 9; CUBOT_X19 Build/PPR1.180610.011) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
    'Mozilla/5.0 (Linux; Android 12; Cubot Note 30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  ]) {
    assert.equal(isBot(ua), false, ua);
  }
});

test('sendsFetchMetadata: Chrome >= 76, Firefox >= 90, Safari >= 16.4 only', () => {
  for (const ua of [CHROME_120, UA,
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/76.0.3809.100 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:121.0) Gecko/20100101 Firefox/121.0',
    'Mozilla/5.0 (Windows NT 10.0; rv:90.0) Gecko/20100101 Firefox/90.0',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 16_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Mobile/15E148 Safari/604.1',
  ]) {
    assert.equal(sendsFetchMetadata(ua), true, ua);
  }
  for (const ua of [OLD_UA,
    'Mozilla/5.0 (Windows NT 10.0; rv:89.0) Gecko/20100101 Firefox/89.0',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.3 Safari/605.1.15',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Safari/605.1.15',
    'curl/8.4.0', '', null,
  ]) {
    assert.equal(sendsFetchMetadata(ua), false, String(ua));
  }
});

test('handlePageView: header-less request drops for a modern UA, counts for an old one, same-origin counts', async () => {
  const r = recorder();
  const body = '{"path":"/x2"}';
  await handlePageView({ host: HOST, userAgent: CHROME_120, body }, r.bump);
  await handlePageView({ host: HOST, userAgent: UA, body }, r.bump);
  assert.deepEqual(r.calls, []);
  await handlePageView({ host: HOST, userAgent: OLD_UA, body }, r.bump);
  await handlePageView({ host: HOST, userAgent: CHROME_120, body, secFetchSite: 'same-origin' }, r.bump);
  await handlePageView({ host: HOST, userAgent: 'Mozilla/5.0 (Linux; Android 10; CUBOT X30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36', body, ...SAME }, r.bump);
  assert.deepEqual(r.calls, [['/x2', false], ['/x2', false], ['/x2', false]]);
});

test('declaresOversizedBody refuses an over-1 KB or malformed length, allows a missing or small one', () => {
  for (const v of ['', ' ', 'abc', '-1', '1.5', '1025', '99999']) assert.equal(declaresOversizedBody(v), true, v);
  for (const v of [null, undefined, '0', '27', '1024']) assert.equal(declaresOversizedBody(v), false, String(v));
});

function streamOf(...parts: string[]) {
  const enc = new TextEncoder();
  return new ReadableStream<Uint8Array>({ start(c) { for (const p of parts) c.enqueue(enc.encode(p)); c.close(); } });
}

test('readCappedBody: an unsized body past 1 KB is refused without being read in full, a small one is read', async () => {
  let pulled = 0;
  const endless = new ReadableStream<Uint8Array>({ pull(c) { pulled++; c.enqueue(new Uint8Array(512)); } });
  assert.equal(await readCappedBody(endless), null);
  assert.ok(pulled <= 4, `pulled ${pulled} chunks`);
  assert.equal(await readCappedBody(streamOf('x'.repeat(600), 'y'.repeat(600))), null);
  assert.equal(await readCappedBody(streamOf('{"path":', '"/"}')), '{"path":"/"}');
  assert.equal(await readCappedBody(streamOf('a'.repeat(1024))), 'a'.repeat(1024));
  assert.equal(await readCappedBody(null), '');
});

test('isLandingNavigation: reload and back_forward are never landings', () => {
  assert.equal(isLandingNavigation('navigate', false), true);
  assert.equal(isLandingNavigation(undefined, false), true);
  assert.equal(isLandingNavigation('reload', false), false);
  assert.equal(isLandingNavigation('back_forward', false), false);
  assert.equal(isLandingNavigation('navigate', true), false);
});

test('normalizePath refuses the /other over-cap bucket', () => {
  assert.equal(normalizePath('/other'), null);
  assert.equal(normalizePath('/OTHER/'), null);
  assert.equal(normalizePath('/others'), '/others');
});

function pvRequest(body: string, headers: Record<string, string>) {
  return new Request(`https://${HOST}/api/pv`, {
    method: 'POST',
    body,
    headers: { host: HOST, 'user-agent': CHROME_120, 'sec-fetch-site': 'same-origin', ...headers },
  });
}

test('handlePageViewRequest (the /api/pv route): no Content-Length -> 204, bump not called', async () => {
  const r = recorder();
  const body = '{"path":"/x3","entry":true}';
  const noLength = pvRequest(body, {});
  assert.equal(noLength.headers.get('content-length'), null);
  const res = await handlePageViewRequest(noLength, r.bump);
  assert.equal(res.status, 204);
  assert.equal(await res.text(), '');
  assert.deepEqual(r.calls, []);
  for (const len of ['1025', 'abc']) {
    assert.equal((await handlePageViewRequest(pvRequest(body, { 'content-length': len }), r.bump)).status, 204, len);
  }
  assert.equal((await handlePageViewRequest(pvRequest('x'.repeat(2000), { 'content-length': '27' }), r.bump, () => {})).status, 204);
  assert.deepEqual(r.calls, []);
  const ok = await handlePageViewRequest(pvRequest(body, { 'content-length': String(body.length) }), r.bump);
  assert.equal(ok.status, 204);
  assert.deepEqual(r.calls, [['/x3', true]]);
});

test('handlePageView: a header-less POST with a non-browser UA is not counted; an old Mozilla UA still is (fenlon11/pmOS#3839)', async () => {
  const r = recorder();
  const body = '{"path":"/"}';
  for (const ua of ['curl/8.5.0', 'python-requests/2.31.0', 'Go-http-client/1.1', 'Wget/1.21']) {
    await handlePageView({ host: HOST, userAgent: ua, body }, r.bump);
  }
  assert.deepEqual(r.calls, []);
  await handlePageView({
    host: HOST,
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Safari/605.1.15',
    body,
  }, r.bump);
  assert.deepEqual(r.calls, [['/', false]]);
});

test('handlePageView: a body that is not JSON returns 204 without bump or log (fenlon11/pmOS#3839)', async () => {
  const r = recorder();
  const logged: unknown[][] = [];
  assert.deepEqual(await handlePageView({ host: HOST, userAgent: UA, body: 'not json', ...SAME }, r.bump, (...a) => logged.push(a)), { status: 204 });
  assert.deepEqual(r.calls, []);
  assert.deepEqual(logged, []);
});

test('shouldDeferForPrerender: defers only while the page is prerendering (fenlon11/pmOS#3839)', () => {
  assert.equal(shouldDeferForPrerender(true), true);
  assert.equal(shouldDeferForPrerender(false), false);
  assert.equal(shouldDeferForPrerender(undefined), false);
});
