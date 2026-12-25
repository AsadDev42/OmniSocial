'use strict';
/* v119: every website page is held to the same few promises. Films play by themselves, menus reach every page, answers for search engines are the answers people read. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '../..'), WEB = path.join(ROOT, 'website');
const read = (f) => fs.readFileSync(path.join(WEB, f), 'utf8');
const PAGES = [...fs.readdirSync(WEB).filter((f) => f.endsWith('.html')), ...fs.readdirSync(path.join(WEB, 'tools')).filter((f) => f.endsWith('.html')).map((f) => 'tools/' + f)];
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').replace(/ ([.,?])/g, '$1').trim();

test('Every film has its file, its still picture and a description, and no play or pause buttons', () => {
  let films = 0;
  for (const page of PAGES) {
    const html = read(page), dir = path.dirname(path.join(WEB, page));
    for (const [whole, tag] of html.matchAll(/(<video[^>]*>)[\s\S]*?<\/video>/g)) {
      films++;
      assert.match(tag, /class="[^"]*\bfilm\b/, page);
      for (const a of ['muted', 'loop', 'playsinline', 'preload="none"']) assert.ok(tag.includes(a), `${page}: ${a}`);
      assert.doesNotMatch(tag, /\b(controls|autoplay)\b/, page);
      assert.match(tag, /aria-label="[^"]{20,}"/, page);
      for (const a of ['src', 'poster']) assert.ok(fs.existsSync(path.join(dir, new RegExp(` ${a}="([^"]+)"`).exec(whole)[1])), `${page}: ${a}`);
    }
    if (html.includes('<video')) assert.match(html, /<script src="[^"]*film\.js" defer>/, page);
  }
  assert.ok(films >= 25, `${films} films`);
});

test('Films stay still for people who asked for less movement, and stop off screen', () => {
  const run = (still) => {
    const calls = [], watched = [];
    const film = { play() { calls.push('play'); }, pause() { calls.push('pause'); } };
    const ctx = { matchMedia: () => ({ matches: still }), document: { querySelectorAll: (q) => (q === 'video.film' ? [film] : []) },
      IntersectionObserver: class { constructor(tell) { this.tell = tell; } observe() { watched.push(this.tell); } } };
    ctx.window = ctx;
    vm.runInNewContext(read('film.js'), ctx);
    for (const seen of [true, false]) watched.forEach((tell) => tell([{ isIntersecting: seen }]));
    return calls;
  };
  assert.deepEqual(run(false), ['play', 'pause']);
  assert.deepEqual(run(true), []);
});

test('Every page has its own title and description, and its menu links lead somewhere', () => {
  const seen = new Set();
  for (const page of PAGES) {
    const html = read(page), dir = path.dirname(path.join(WEB, page));
    for (const re of [/<title>([^<]+)</, /<meta name="description" content="([^"]+)"/]) {
      const v = re.exec(html)[1];
      assert.ok(!seen.has(v), `${page}: ${v}`);
      seen.add(v);
    }
    assert.equal((html.match(/<main\b/g) || []).length, 1, page);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, page);
    for (const [, href] of html.matchAll(/<a [^>]*href="([^"]+)"/g)) {
      if (/^(https?:|mailto:|#)/.test(href)) continue;
      let file = path.join(dir, href.split(/[?#]/)[0]);
      if (href.split(/[?#]/)[0].endsWith('/')) file = path.join(file, 'index.html');
      assert.ok(fs.existsSync(file), `${page}: ${href}`);
      const hash = /website/.test(file) && href.split('#')[1];
      if (hash) assert.ok(fs.readFileSync(file, 'utf8').includes(`id="${hash}"`), `${page}: ${href}`);
    }
  }
});

test('Questions given to search engines are the ones on the page', () => {
  let checked = 0;
  for (const page of PAGES) {
    const html = read(page), body = text(html.slice(html.indexOf('<main')));
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const all = [].concat(JSON.parse(json)).flatMap((x) => x['@graph'] || x);
      for (const q of all.filter((x) => x['@type'] === 'FAQPage').flatMap((x) => x.mainEntity)) {
        checked++;
        assert.ok(body.includes(text(q.name)), `${page}: ${q.name}`);
        assert.ok(body.includes(text(q.acceptedAnswer.text)), `${page}: ${q.acceptedAnswer.text}`);
      }
    }
  }
  assert.ok(checked > 10, `${checked} questions`);
});

test('The MCP page lists exactly the tools that the server has', () => {
  const html = read('automation.html');
  const from = html.indexOf('<div class="mcp-tools">'), board = html.slice(from, html.indexOf('</section>', from));
  const shown = new Set([...board.matchAll(/<code>([a-z]+(?:_[a-z]+)+)<\/code>/g)].map((m) => m[1]));
  const core = fs.readFileSync(path.join(ROOT, 'backend/src/mcp-core.js'), 'utf8');
  const real = [...core.matchAll(/^ {4}name: '([a-z_]+)',$/gm)].map((m) => m[1]);
  assert.deepEqual([...shown].sort(), [...new Set(real)].sort());
  assert.ok(html.includes(`${shown.size} things your AI app can do`));
});
