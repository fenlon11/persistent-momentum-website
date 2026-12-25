// Checks on the `next build` output (fenlon11/pmOS#685). Run `npm run build` first; the pmOS gate
// ledger runs the build gate before the test gate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const appOut = path.join(root, '.next/server/app');

function files(dir: string, keep: (f: string) => boolean): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return files(full, keep);
    return keep(full) ? [full] : [];
  });
}

const decode = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'");

const jsonLd = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));

test('a production build exists', () => {
  assert.ok(fs.existsSync(appOut), `no ${appOut}: run \`npm run build\` before \`npm test\``);
});

const built = fs.existsSync(appOut);
const html = built ? files(appOut, (f) => f.endsWith('.html')) : [];

test('no FAQPage or HowTo in the build output or app/', { skip: !built }, () => {
  const out = files(appOut, (f) => /\.(html|body|rsc|meta)$/.test(f));
  const src = files(path.join(root, 'app'), (f) => /\.(ts|tsx|mdx?)$/.test(f));
  const hits = [...out, ...src].filter((f) => /FAQPage|HowTo/.test(fs.readFileSync(f, 'utf8')));
  assert.deepEqual(hits.map((f) => path.relative(root, f)), []);
});

test('no Person anywhere in the JSON-LD; Organization on every page', { skip: !built }, () => {
  assert.ok(html.length > 0);
  for (const f of html) {
    const blocks = jsonLd(fs.readFileSync(f, 'utf8'));
    assert.ok(blocks.some((b) => b['@type'] === 'Organization'), `${path.relative(root, f)}: no Organization`);
    assert.doesNotMatch(JSON.stringify(blocks), /"Person"/, path.relative(root, f));
  }
});

test('every prerendered page links the RSS feed in head', { skip: !built }, () => {
  const missing = html
    .filter((f) => !/<link rel="alternate" type="application\/rss\+xml"[^>]*href="[^"]*\/feed.xml"/.test(fs.readFileSync(f, 'utf8')))
    .map((f) => path.relative(root, f));
  assert.deepEqual(missing, []);
});

// fenlon11/pmOS#2223: every indexable page names itself as canonical, so a new route can't ship without one.
test('every prerendered page has exactly one self-referencing canonical', { skip: !built }, () => {
  const excluded = new Set(['_not-found', '404', '500', 'dashboard']);
  const wrong = html
    .map((f) => path.relative(appOut, f).replace(/\.html$/, ''))
    .filter((route) => !excluded.has(route.split('/')[0]))
    .flatMap((route) => {
      const page = fs.readFileSync(path.join(appOut, `${route}.html`), 'utf8');
      const hrefs = [...page.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map((m) => m[1]);
      const self = route === 'index' ? ['https://persistentmomentum.com', 'https://persistentmomentum.com/'] : [`https://persistentmomentum.com/${route}`];
      return hrefs.length === 1 && self.includes(hrefs[0]) ? [] : [`${route}: ${JSON.stringify(hrefs)}`];
    });
  assert.deepEqual(wrong, []);
});

// fenlon11/pmOS#2454: og:url is the page's own canonical, not the layout's homepage URL. Non-article
// pages keep the website card (type, site name, logo); articles keep og:type=article.
test('every prerendered page has exactly one og:url, equal to its canonical', { skip: !built }, () => {
  const excluded = new Set(['_not-found', '404', '500', 'dashboard']);
  const og = (page: string, prop: string) =>
    [...page.matchAll(new RegExp(`<meta property="og:${prop}" content="([^"]*)"`, 'g'))].map((m) => m[1]);
  const wrong = html
    .map((f) => path.relative(appOut, f).replace(/\.html$/, ''))
    .filter((route) => !excluded.has(route.split('/')[0]))
    .flatMap((route) => {
      const page = fs.readFileSync(path.join(appOut, `${route}.html`), 'utf8');
      const canonical = /<link rel="canonical" href="([^"]*)"/.exec(page)?.[1];
      const urls = og(page, 'url');
      const errs = urls.length === 1 && urls[0] === canonical ? [] : [`${route}: og:url ${JSON.stringify(urls)} vs canonical ${canonical}`];
      const article = /^(news|guides)\/[^/]+$/.test(route) && !route.endsWith('/page');
      if (article) {
        if (og(page, 'type')[0] !== 'article') errs.push(`${route}: og:type ${og(page, 'type')}`);
      } else {
        if (og(page, 'type')[0] !== 'website') errs.push(`${route}: og:type ${og(page, 'type')}`);
        if (og(page, 'site_name')[0] !== 'Persistent Momentum') errs.push(`${route}: og:site_name ${og(page, 'site_name')}`);
        if (!og(page, 'image').some((u) => u.endsWith('/logo.png'))) errs.push(`${route}: og:image ${og(page, 'image')}`);
      }
      return errs;
    });
  assert.deepEqual(wrong, []);
});

test('every prerendered article: JSON-LD dates and headline equal the visible text', { skip: !built }, (t) => {
  const articles = html.filter((f) => /\/(news|guides)\/[^/]+\.html$/.test(f) && !/\/page\//.test(f));
  const checked = articles.filter((f) => {
    const page = fs.readFileSync(f, 'utf8');
    const ld = jsonLd(page).find((b) => b['@type'] === 'NewsArticle' || b['@type'] === 'BlogPosting');
    if (!ld) return false;
    const h1 = decode(/<h1[^>]*>(.*?)<\/h1>/s.exec(page)![1].replace(/<[^>]+>/g, ''));
    const times = [...page.matchAll(/<time dateTime="([^"]+)"/gi)].map((m) => m[1]);
    const rel = path.relative(root, f);
    assert.equal(ld.headline, h1, `${rel}: headline`);
    assert.equal(ld.datePublished, times[0], `${rel}: datePublished`);
    assert.equal(ld.dateModified, times[1], `${rel}: dateModified`);
    assert.match(page, /Checked against its sources by /, `${rel}: "How this was made" line`);
    return true;
  });
  // No article is published yet, so a production build may have none; the unit test in
  // jsonld.test.ts still covers the mapping.
  t.diagnostic(`articles checked: ${checked.length}`);
  assert.equal(checked.length, articles.length, 'an article page has no NewsArticle/BlogPosting JSON-LD');
});

test('robots.txt names the answer-engine bots and both sitemaps', { skip: !built }, () => {
  const robots = fs.readFileSync(path.join(appOut, 'robots.txt.body'), 'utf8');
  for (const bot of ['Googlebot', 'bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'Perplexity-User', 'Claude-SearchBot', 'Claude-User']) {
    assert.match(robots, new RegExp(`User-Agent: ${bot}\\b`), bot);
  }
  assert.match(robots, /Sitemap: https:\/\/persistentmomentum.com\/sitemap.xml/);
  assert.match(robots, /Sitemap: https:\/\/persistentmomentum.com\/news-sitemap.xml/);
  assert.match(robots, /Disallow: \/dashboard/);
  assert.doesNotMatch(robots, /^Disallow: \/$/m, 'no site-wide Disallow (training crawlers are allowed)');
});

test('forms that post to HubSpot directly opt out of collected forms; the contact form does not', { skip: !built }, () => {
  const forms = (page: string) => {
    const f = path.join(appOut, page);
    return [...fs.readFileSync(f, 'utf8').matchAll(/<form\b[^>]*>/g)].map((m) => m[0]);
  };
  for (const page of ['newsletter.html', 'consulting.html']) {
    const tags = forms(page);
    assert.ok(tags.length > 0, `${page}: no <form>`);
    for (const tag of tags) assert.match(tag, /data-hs-do-not-collect="true"/, `${page}: ${tag}`);
  }
  // contact.html also carries the newsletter signup (footer); only the contact form itself must stay collectable.
  const contact = forms('contact.html').filter((tag) => !/aria-label="Subscribe to /.test(tag));
  assert.ok(contact.length > 0, 'contact.html: no contact form');
  for (const tag of contact) assert.doesNotMatch(tag, /data-hs-do-not-collect/, `contact.html: ${tag}`);
});

test('exactly one IndexNow key file, named after the key it holds', () => {
  const keyFiles = fs.readdirSync(path.join(root, 'public')).filter((f) => /^[0-9a-f]{32}\.txt$/.test(f));
  assert.equal(keyFiles.length, 1);
  assert.equal(fs.readFileSync(path.join(root, 'public', keyFiles[0]), 'utf8'), keyFiles[0].replace('.txt', ''));
});

// fenlon11/pmOS#3497: every article and /newsletter links the self-audit exactly once, and the link
// block carries no forbidden brand term (site CLAUDE.md § Brand rules) and no price or pricing term
// (the list lib/consulting.test.ts checks).
test('every article page and newsletter.html links /self-audit exactly once, with clean copy', { skip: !built }, () => {
  const pages = [
    ...html.filter((f) => /\/(news|guides)\/[^/]+\.html$/.test(f) && !/\/page\//.test(f)),
    path.join(appOut, 'newsletter.html'),
  ];
  assert.ok(pages.length > 1, 'no article pages in the build');
  const forbidden = [
    /\bplatform\b/i, /AI-powered/i, /synergy/i, /journey/i, /transformation/i, /ecosystem/i, /holistic/i,
    /end-to-end/i, /\bunlock/i, /next-generation/i, /revolutionary/i, /\bempower/i, /\benable/i,
    /\baccelerate/i, /solutions/i, /leverage/i,
  ];
  const pricing = [/\$/, /\bprice/i, /\bpricing\b/i, /per hour/i, /starting at/i];
  const wrong = pages.flatMap((f) => {
    const page = fs.readFileSync(f, 'utf8');
    const rel = path.relative(root, f);
    const n = page.match(/href="\/self-audit"/g)?.length ?? 0;
    if (n !== 1) return [`${rel}: ${n} links to /self-audit`];
    const block = /<aside aria-labelledby="self-audit-link"[\s\S]*?<\/aside>/.exec(page)?.[0];
    if (!block) return [`${rel}: no self-audit link block`];
    const text = decode(block.replace(/<[^>]+>/g, ' '));
    if (!/Where Your Week Goes/.test(text)) return [`${rel}: block lacks its title`];
    return [...forbidden, ...pricing, /Rabbit Golf/i, /Persistent Workforce/i]
      .filter((term) => term.test(text))
      .map((term) => `${rel}: block matches ${term}`);
  });
  assert.deepEqual(wrong, []);
});

// Thin tag pages (under three articles): noindex,follow on the page and absent from the sitemap. Others indexable.
test('tag pages: noindex,follow and out of the sitemap below three articles; indexable from three', { skip: !built }, (t) => {
  const sitemap = fs.readFileSync(path.join(appOut, 'sitemap.xml.body'), 'utf8');
  const tagsDir = path.join(appOut, 'tags');
  const pages = fs.readdirSync(tagsDir).filter((f) => f.endsWith('.html'));
  assert.ok(pages.length > 0);
  let thin = 0;
  for (const f of pages) {
    const tag = f.replace(/\.html$/, '');
    const page = fs.readFileSync(path.join(tagsDir, f), 'utf8');
    const count = (page.match(/<time dateTime=/gi) ?? []).length;
    const noindex = /<meta name="robots" content="noindex, follow"/.test(page);
    const listed = sitemap.includes(`<loc>https://persistentmomentum.com/tags/${tag}</loc>`);
    assert.equal(noindex, count < 3, `${tag}: ${count} articles, noindex=${noindex}`);
    assert.equal(listed, count >= 3, `${tag}: ${count} articles, in sitemap=${listed}`);
    if (count < 3) thin++;
  }
  t.diagnostic(`tag pages: ${pages.length}, thin: ${thin}`);
});
