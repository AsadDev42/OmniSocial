'use strict';
/* The starter workspace carries one invented brand and no label, and a browser that holds an older set follows. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = (f) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');

function start(storage = {}, search = '') {
  const map = new Map(Object.entries(storage).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const ls = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, String(v)), removeItem: (k) => void map.delete(k) };
  const ctx = { localStorage: ls, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, document: { addEventListener() {} }, location: { search, hash: '' }, URLSearchParams, URL, Intl, Date, JSON, console, addEventListener() {} };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(read('demo-data.js'), ctx);
  return { map, demo: ctx.OmniDemoData, json: (k) => JSON.parse(map.get(k) ?? 'null') };
}
const hash = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };

test('a new starter workspace has one brand and no sample, demo or private name', () => {
  const a = start({}, '?demo=1'), all = [...a.map].filter(([k]) => k !== 'sm-demo').map(([k, v]) => k + ' ' + v).join('\n');
  assert.match(all, /@northline\.studio/);
  assert.match(all, /Northline Studio/);
  assert.doesNotMatch(all, /sample ?studio|sample\.|sample person|a sample|\[demo\]|example\.com|\.example\b|pixel.?2.?tech|asad|candy/i);
  assert.equal(a.json('sm-accounts-list').length, 0);
});

test('an older starter set takes the new names, and what the person wrote stays', () => {
  const booking = 'Sample Studio is booking video retainers for January. Three slots left.', follow = 'Follow @sample.studio for daily editing tips.';
  const a = start({
    'sm-posts': [{ id: 1, text: booking, account: '@sample.studio' }, { id: 2, text: 'My words about Sample Studio', account: '@sample.studio' }, { id: 9, text: booking, account: '@sample.studio' }],
    'sm-stats': [{ date: '2026-12-01', platform: 'Instagram', account: '@sample.studio', followers: 10 }],
    'sm-signatures': [{ id: 's1', body: follow }],
    'sm-reviews': { v: 1, places: [{ id: 'pl-demo', url: 'https://pixel2tech.example.com/review' }], items: [{ id: 'r1', name: 'A', text: 'B' }] },
    'sm-demo': { ids: { 'sm-posts': ['1', '2'], 'sm-stats': ['2026-12-01|Instagram|@sample.studio'], 'sm-signatures': ['s1'], 'sm-reviews': ['r1'] }, sig: { 'sm-posts': { 1: hash(booking), 2: hash('the first words') }, 'sm-signatures': { s1: hash(follow) } } }
  });
  const [one, two, own] = a.json('sm-posts');
  assert.deepEqual([one.text, one.account], ['Northline Studio is booking video retainers for January. Three slots left.', '@northline.studio']);
  assert.deepEqual([two.text, two.account], ['My words about Sample Studio', '@northline.studio']);
  assert.deepEqual([own.text, own.account], [booking, '@sample.studio'], 'a record the person made is not touched');
  assert.equal(a.json('sm-stats')[0].account, '@northline.studio');
  assert.deepEqual(a.json('sm-demo').ids['sm-stats'], ['2026-12-01|Instagram|@northline.studio']);
  assert.equal(a.json('sm-reviews').places[0].url, 'https://northline.alt/review');
  assert.equal(a.demo.sample('sm-posts')(one), true, 'still known as a starter record, so it is never sent to a server');
  assert.equal(a.demo.sample('sm-posts')(two), false);
  a.demo.clear();
  assert.deepEqual(a.json('sm-posts').map((p) => p.id), [2, 9]);
  assert.equal(a.json('sm-stats'), null);
  assert.equal(a.json('sm-reviews'), null);
});

test('the real names of the first installation are only moved in its own set', () => {
  const row = { date: '2026-12-01', platform: 'Instagram', account: '@pixel_2tech' }, id = '2026-12-01|Instagram|@pixel_2tech';
  assert.equal(start({ 'sm-stats': [row], 'sm-demo': { ids: { 'sm-stats': [id] } } }).json('sm-stats')[0].account, '@northline.studio');
  assert.equal(start({ 'sm-stats': [row], 'sm-posts': [{ id: 1, text: 'x' }], 'sm-demo': { ids: { 'sm-posts': ['1'] } } }).json('sm-stats')[0].account, '@pixel_2tech');
});

test('the code brings no account, handle or hashtag set of one person', () => {
  const app = read('app.js'), head = app.slice(0, app.indexOf('const LIMITS='));
  assert.match(head, /\nconst PLATFORMS=\[\];/);
  assert.doesNotMatch(head, /pixel.?2.?tech|asad|candy|icon\.1q/i);
  assert.doesNotMatch(app, /#pixel2tech|\[DEMO\]/);
  assert.doesNotMatch(read('website/website.js'), /pixel.?2.?tech|asad ?farooq|asadf/i);
});

test('a first visit is empty, and content from an earlier version stays', () => {
  const a = start();
  assert.deepEqual([...a.map.keys()], ['sm-accounts-list']);
  assert.equal(a.demo.active(), false);
  const filled = start({}, '?demo=1'), again = start(Object.fromEntries(filled.map));
  assert.equal(again.demo.active(), true);
  assert.deepEqual(again.json('sm-posts'), filled.json('sm-posts'));
});
