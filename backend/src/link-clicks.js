'use strict';

// Decides which openings of a short address are a press by a person.
// Every opening is sent on to the target. Only a press is counted.

const crypto = require('node:crypto');

// Programs that open a link to draw a preview, to check it or to index it.
// "CUBOT" is a phone, so bot must stand at the end of a word that is not that one.
const READERS = new RegExp([
  '(?<!cu)bot\\b', 'crawl', 'spider', 'slurp', 'archiver', 'preview', 'scanner', 'monitor(?:ing)?\\b', 'validator', 'headless',
  'facebookexternalhit', 'facebookcatalog', 'meta-external', '^whatsapp/', 'slack-imgproxy', '^slack', 'skypeuripreview',
  'vkshare', 'embedly', 'iframely', 'pinterest/0', 'quora link', 'outbrain', 'nuzzel', 'flipboard', 'tumblr/', 'bitrix', 'xing-content',
  'google-(?:pagerenderer|safety|read-aloud|inspectiontool|site-verification)', 'googleimageproxy', 'yahoomailproxy', 'bingpreview',
  'lighthouse', 'w3c_', 'uptime', 'pingdom', 'proofpoint', 'mimecast', 'barracuda', 'urlscan', 'safelinks', 'symantec',
  '^curl/', '^wget/', 'python', '^node(?:[-./]|$)', 'axios', 'got \\(', 'okhttp', '^java/', 'go-http-client', 'libwww', 'httpclient', '^ruby', '^php', 'postman', 'insomnia', 'undici',
].join('|'), 'i');

function isReader(headers = {}, method = 'GET') {
  if (method !== 'GET') return true;
  const agent = String(headers['user-agent'] || '').trim();
  if (!agent || READERS.test(agent)) return true;
  const why = ['purpose', 'sec-purpose', 'x-purpose', 'x-moz'].map((k) => headers[k] || '').join(' ');
  return /prefetch|prerender|preview/i.test(why);
}

// A double press, or a browser that asks twice, is one press. The marks live in memory
// for a few seconds and cannot be turned back into an address.
function createPressGuard({ sameMs = 10000, perMinute = 120, max = 20000, now = Date.now } = {}) {
  const key = crypto.randomBytes(32);
  const pressed = new Map();
  const perVisitor = new Map();
  const mark = (...parts) => crypto.createHmac('sha256', key).update(parts.join('\n')).digest('base64').slice(0, 22);
  const tidy = (map, old) => { for (const [k, at] of map) { if ((at.at ?? at) > old && map.size <= max) break; map.delete(k); } };
  return function isPress({ ip = '', agent = '', link = '' }) {
    const t = now();
    tidy(pressed, t - sameMs);
    tidy(perVisitor, t - 60000);
    const same = mark(ip, agent, link);
    if (pressed.has(same)) return false;
    const who = mark(ip);
    const seen = perVisitor.get(who) || { at: t, n: 0 };
    if (seen.n >= perMinute) return false;
    seen.n += 1;
    perVisitor.set(who, seen);
    pressed.set(same, t);
    return true;
  };
}

const GONE_PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>This link no longer works</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:32rem;margin:16vh auto;padding:0 16px;color:#18181b;background:#fff}
h1{font-size:20px;font-weight:600;margin:0 0 8px}p{margin:0;color:#52525b}@media(prefers-color-scheme:dark){body{color:#ededed;background:#141415}p{color:#a1a1aa}}</style></head>
<body><main><h1>This link no longer works</h1><p>It was deleted, or the address is not complete. Ask the person who sent it for a new one.</p></main></body></html>`;

function sendGone(req, res) {
  res.status(404).set('Cache-Control', 'no-store');
  if (!/text\/html/i.test(String(req.headers.accept || ''))) return res.json({ error: 'Shortlink not found.' });
  res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  return res.type('html').send(GONE_PAGE);
}

module.exports = { isReader, createPressGuard, sendGone };
