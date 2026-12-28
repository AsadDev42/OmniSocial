'use strict';

// "From a website feed": takes the address a person knows, a website or a feed, and finds the feed.
// Every address on the way is checked like the feed itself, so a redirect cannot lead inside the network.

const dns = require('node:dns');
const { validatePublicHttpsUrl, verifyPublicDnsHost } = require('./direct-publishers');
const { safeFetch } = require('./pinned-fetch');
const { parseFeedXml } = require('./rss-poller');

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_HOPS = 3;
const USUAL_PLACES = ['/feed/', '/rss.xml', '/feed.xml'];
const FEED = /<(?:rss|feed|rdf:RDF)\b/i;

const problem = (message) => Object.assign(new Error(message), { plain: true });

function cleanAddress(raw) {
  let text = typeof raw === 'string' ? raw.trim() : '';
  if (!text) throw problem('Enter the address of a website or a feed.');
  text = text.replace(/^feed:(?:\/\/)?/i, '');
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = `https://${text}`;
  const check = validatePublicHttpsUrl(text.replace(/^http:/i, 'https:'), { label: 'The address', maxLength: 1024 });
  if (!check.ok || !/\.[^.]+$/.test(new URL(check.url).hostname)) {
    throw problem('This is not a public web address. Example: https://your-site.com/blog');
  }
  return check.url;
}

async function readLimited(res) {
  if (!res.body || typeof res.body.getReader !== 'function') return (await res.text()).slice(0, MAX_BYTES);
  const reader = res.body.getReader();
  const parts = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BYTES) {
        await reader.cancel().catch(() => {});
        throw problem('This page is larger than 2 MB. Enter the address of the feed itself.');
      }
      parts.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(parts).toString('utf8');
}

async function open(address, { fetchImpl, lookupImpl }) {
  let url = address;
  for (let hop = 0; hop <= MAX_HOPS; hop += 1) {
    const allowed = validatePublicHttpsUrl(url, { label: 'The address', maxLength: 1024 });
    if (!allowed.ok) throw problem('This website sends visitors to an address that cannot be used here.');
    const known = await verifyPublicDnsHost(allowed.url, lookupImpl);
    if (!known.ok) throw problem(/^(?:Could not resolve|No DNS)/.test(known.error) ? 'This website was not found. Check the address.' : 'This address is not on the public internet.');
    let res;
    try {
      res = await safeFetch(fetchImpl)(allowed.url, {
        method: 'GET',
        redirect: 'manual',
        headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, text/html;q=0.8', 'User-Agent': 'OmniSocial-RSS-Poller/1.0' },
        signal: AbortSignal.timeout(12000),
      });
    } catch {
      throw problem('This website did not answer. Try again later.');
    }
    if (res.status >= 300 && res.status < 400) {
      const next = res.headers && res.headers.get('location');
      if (!next) throw problem('This website did not answer with a page.');
      try { url = new URL(next, allowed.url).href.replace(/^http:/i, 'https:'); } catch { throw problem('This website did not answer with a page.'); }
      continue;
    }
    if (!res.ok) throw Object.assign(problem(res.status === 404 ? 'There is no page at this address.' : `This website refused the request (code ${res.status}).`), { status: res.status });
    return { url: allowed.url, body: await readLimited(res) };
  }
  throw problem('This address sends visitors on too many times.');
}

const attr = (tag, name) => {
  const m = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  return m ? (m[1] ?? m[2] ?? m[3] ?? '').replaceAll('&amp;', '&').trim() : '';
};

// The feeds a page names in its head. A feed of comments is the last choice.
function feedsOf(html, base) {
  const found = [];
  for (const [tag] of html.slice(0, 400000).matchAll(/<link\b[^>]*>/gi)) {
    if (!/\balternate\b/i.test(attr(tag, 'rel')) || !/^application\/(?:rss|atom)\+xml/i.test(attr(tag, 'type'))) continue;
    try {
      const url = new URL(attr(tag, 'href'), base).href.replace(/^http:/i, 'https:');
      if (!found.some((f) => f.url === url)) found.push({ url, late: /comment/i.test(`${attr(tag, 'title')} ${url}`) });
    } catch { /* not an address */ }
  }
  return found.sort((a, b) => a.late - b.late).map((f) => f.url).slice(0, 3);
}

function describe(page) {
  let feed;
  try { feed = parseFeedXml(page.body); } catch (err) {
    throw problem(/DOCTYPE/.test(err.message) ? 'This feed uses an old format that is not safe to read.' : 'This feed could not be read.');
  }
  return {
    url: page.url,
    title: (feed.title || new URL(page.url).hostname.replace(/^www\./, '')).slice(0, 120),
    total: feed.items.length,
    items: feed.items.slice(0, 3).map((i) => ({ title: i.title, summary: i.summary.slice(0, 600), link: i.link, date: i.pubDate, image: i.image || '' })),
  };
}

async function findFeed(raw, { fetchImpl = globalThis.fetch, lookupImpl = (host, o) => dns.promises.lookup(host, o) } = {}) {
  const io = { fetchImpl, lookupImpl };
  const page = await open(cleanAddress(raw), io);
  if (FEED.test(page.body.slice(0, 4000))) return describe(page);
  const named = feedsOf(page.body, page.url);
  for (const url of named.length ? named : USUAL_PLACES.map((p) => new URL(p, page.url).href)) {
    try {
      const next = await open(url, io);
      if (FEED.test(next.body.slice(0, 4000))) return describe(next);
    } catch (err) {
      if (!err.plain) throw err;
    }
  }
  throw problem('No feed was found on this website. Look for "RSS" on the site and enter that address.');
}

module.exports = { findFeed, feedsOf };
