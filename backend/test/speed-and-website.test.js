'use strict';

/* A long queue stays fast, and the website says the same as the app. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

function dueTime() {
  const src = read('app.js');
  const from = src.indexOf('const utcMs29='), to = src.indexOf('};', src.indexOf('  return guess;', from)) + 2;
  assert.ok(from > 0 && to > from);
  let made = 0;
  const DateTimeFormat = function (...a) { made++; return new Intl.DateTimeFormat(...a); };
  const box = vm.createContext({ Intl: { DateTimeFormat },
    validDate: (d) => /^\d{4}-\d\d-\d\d$/.test(d), validTime: (t) => /^\d\d:\d\d$/.test(t || '') });
  vm.runInContext(src.slice(from, to) + '\nthis.due = postDueMs;', box);
  return { due: box.due, made: () => made };
}

test('the due time of a post is right in every time zone, also when the clocks change', () => {
  const { due } = dueTime();
  const at = (date, time, timezone) => new Date(due({ date, time, timezone })).toISOString();
  assert.equal(at('2027-01-15', '18:00', 'Asia/Karachi'), '2027-01-15T13:00:00.000Z');
  assert.equal(at('2027-01-15', '18:00', 'America/New_York'), '2027-01-15T23:00:00.000Z');
  assert.equal(at('2027-07-15', '18:00', 'America/New_York'), '2027-07-15T22:00:00.000Z');
  assert.equal(at('2027-03-14', '02:30', 'America/New_York'), '2027-03-14T07:00:00.000Z', 'an hour that does not exist goes to the next real one');
  assert.equal(at('2027-01-15', '', 'Asia/Karachi'), '2027-01-15T04:00:00.000Z', 'no time means 09:00');
  assert.equal(due({ date: 'soon' }), Infinity);
  assert.equal(due(null), Infinity);
  /* the second question gives the same answer, and a new time gives a new one */
  assert.equal(at('2027-01-15', '18:00', 'Asia/Karachi'), '2027-01-15T13:00:00.000Z');
  assert.equal(at('2027-01-15', '19:00', 'Asia/Karachi'), '2027-01-15T14:00:00.000Z');
});

test('a queue of 1500 posts makes one date formatter for each time zone', () => {
  const { due, made } = dueTime();
  for (let i = 0; i < 1500; i++) due({ date: `2027-01-${String(1 + i % 28).padStart(2, '0')}`, time: `${String(i % 24).padStart(2, '0')}:00`, timezone: i % 2 ? 'Asia/Karachi' : 'Europe/Berlin' });
  assert.equal(made(), 2);
});

test('home page, pricing page and Settings name the same plans and prices', () => {
  const home = read('website/index.html'), pricing = read('website/pricing.html'), app = read('settings-tabs.js');
  for (const [plan, month, year] of [['Starter', '$15', '$12'], ['Pro', '$39', '$32']]) {
    for (const [name, page] of [['home', home], ['pricing', pricing], ['settings', app]]) {
      const i = Math.max(page.indexOf(`<h3>${plan}</h3>`), page.search(new RegExp(`<h2>${plan}\\b`)), page.indexOf(`card("${plan}"`));
      assert.ok(i > 0, `${plan} is on ${name}`);
      assert.ok(page.slice(i, i + 400).includes(month) && page.slice(i, i + 400).includes(year), `${plan} costs the same on ${name}`);
    }
  }
  assert.ok(!/Essentials/.test(pricing));
  const { SAAS_PLAN_TIERS: tiers } = require('../src/billing-live');
  assert.deepEqual([tiers.free.priceMonthlyUsd, tiers.starter.priceMonthlyUsd, tiers.pro.priceMonthlyUsd], [0, 15, 39], 'the server has the same prices');
  assert.deepEqual([tiers.free, tiers.starter, tiers.pro].map((t) => [t.limits.channels, t.limits.monthlyPosts]), [[3, 30], [10, 300], [25, null]], 'and the same limits');
});

test('the copy for offline use starts only after the page has arrived', () => {
  const app = read('app.js');
  assert.match(app, /addEventListener\("load",offlineCopy,\{once:true\}\)/);
  assert.equal((app.match(/serviceWorker\.register\(/g) || []).length, 1);
});

test('the website names as many platforms as the app has', () => {
  const app = read('app.js');
  const list = app.slice(app.indexOf('PLATFORM_DEFS=['), app.indexOf('\n]', app.indexOf('PLATFORM_DEFS=[')));
  const count = (list.match(/"name": /g) || []).length;
  assert.ok(count > 30);
  assert.equal((read('website/platforms.html').match(/class="platform-row"/g) || []).length, count);
  assert.equal((read('website/tools/tools.js').match(/\{ id: "\w+", name: "[^"]+", (?:icon|mono): /g) || []).length, count, 'the character counter knows them all');
  assert.match(read('website/tools/character-counter.html'), new RegExp(`${count} of ${count} platforms fit`));
  assert.deepEqual([...new Set(read('website/index.html').match(/\d+ platforms/g))], [`${count} platforms`]);
});

test('links from the website into the help page lead somewhere', () => {
  const help = read('help.html');
  for (const f of fs.readdirSync(path.join(ROOT, 'website')).filter((x) => x.endsWith('.html')))
    for (const [, id] of read('website/' + f).matchAll(/help\.html#([\w-]+)/g)) assert.ok(help.includes(`id="${id}"`), `${f} links to #${id}`);
});

test('every page of the website carries the shared look and one clear way in', () => {
  const dir = require('node:path').join(__dirname, '../../website');
  const pages = ['', 'tools/'].flatMap((d) => require('node:fs').readdirSync(`${dir}/${d}`).filter((f) => f.endsWith('.html')).map((f) => d + f));
  assert.ok(pages.length >= 14);
  for (const page of pages) {
    const html = read(`website/${page}`);
    assert.match(html, /<link rel="stylesheet" href="(\.\.\/)?site\.css">\s*<\/head>/, `${page} loads site.css last`);
    assert.match(html, /class="btn site-cta" href="(\.\.\/)+index\.html">Start free</, `${page} has Start free`);
  }
  assert.ok(require('node:fs').existsSync(`${dir}/screens/hero.webp`));
  for (const file of ['website/site.css', 'website/editorial.css']) assert.ok(read('sw.js').includes(`"./${file}"`), `${file} works offline`);
});
