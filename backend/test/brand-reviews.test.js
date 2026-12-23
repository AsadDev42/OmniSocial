'use strict';

/* Brand and Reviews: what is saved, who can be asked, what may be shown. The buttons are checked in the browser. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadApp } = require('./app-sandbox');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

const ROOT = path.join(__dirname, '..', '..');
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');
const NOW = Date.parse('2026-12-23T09:00:00Z');
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const URDU = 'شادی کی ویڈیو بہت اچھی بنی۔ سب گھر والوں نے بار بار دیکھی، اور ہر بات وقت پر ہوئی۔ ';

function start(storage = {}) {
  const app = loadApp({ storage, now: NOW });
  for (const file of ['qr.js', 'brand.js', 'reviews.js']) vm.runInContext(read(file), app.ctx, { filename: file });
  return { ...app, value: (code) => JSON.parse(app.run(`JSON.stringify(${code}) ?? "null"`)) };
}
const contact = (id, more) => ({ id, name: id, stage: 'customer', phone: '', email: '', ...more });

test('the new files are listed everywhere the app needs them', () => {
  const page = read('index.html');
  for (const file of ['brand.js', 'reviews.js', 'brand.css']) {
    assert.match(page, new RegExp(`"${file.replace('.', '\\.')}\\?v=`), file);
    assert.ok(read('sw.js').includes(`"./${file}"`), file);
    assert.ok(read('update-check.js').includes(file), file);
  }
  assert.ok(Buffer.byteLength(page) < 70000);
  for (const file of ['brand.js', 'reviews.js']) assert.doesNotMatch(read(file), /\sstyle="|\son(click|change|input)=|\beval\(|new Function/, file);
});

test('an empty app has no brand, and old brand names and words still count', () => {
  const none = start();
  assert.deepEqual(none.value('OmniBrand.get().colors'), []);
  assert.equal(none.value('OmniBrand.get().logo.light'), null);
  assert.equal(none.run('OmniBrand.note()'), '');
  assert.equal(none.run('OmniBrand.logoFor("#ffffff")'), null);
  const old = start({ 'sm-brands': [{ id: 1, name: 'Kolachi Coffee', active: true }], 'sm-prefs': { brand: { use: 'fresh', avoid: 'cheap' } } });
  assert.match(old.run('OmniBrand.note()'), /fresh/);
  assert.match(old.run('OmniBrand.note()'), /cheap/);
  assert.equal(start({ 'sm-prefs': { reportBrand: 'Bright Cafe' } }).run('OmniBrand.get().name'), 'Bright Cafe');
});

test('only good brand data is kept: six colours, known fonts, small pictures', () => {
  const app = start();
  app.ctx.raw = { colors: ['#112233', '#112233', 'red', '#445566', '#000001', '#000002', '#000003', '#000004', '#000005'], fonts: { head: 'nope', text: 'nope' },
    logo: { light: { src: 'https://example.com/logo.png', w: 10, h: 10 }, dark: { src: 'data:image/svg+xml;base64,PHN2Zz4=', w: 10, h: 10 } }, mark: { corner: 'middle', size: 900, strength: -4 } };
  const v = app.value('OmniBrand.clean(raw)');
  assert.ok(v.colors.length <= 6 && v.colors.every((c) => /^#[0-9a-f]{6}$/.test(c)));
  assert.equal(new Set(v.colors).size, v.colors.length);
  assert.equal(v.logo.light, null);
  assert.equal(v.logo.dark, null);
  assert.ok(['tl', 'tr', 'bl', 'br'].includes(v.mark.corner) && v.mark.size <= 40 && v.mark.strength >= 20);
  assert.equal(app.value('OmniBrand.clean("text")'), null);
  assert.equal(app.value('OmniBrand.clean([])'), null);
});

test('text on a brand colour can be read, and poor contrast is told', () => {
  const app = start();
  for (const c of ['#ffffff', '#000000', '#f2b134', '#1f3a5f', '#7f7f7f']) assert.ok(app.run(`OmniBrand.contrast("${c}",OmniBrand.inkOn("${c}"))`) >= 4.5, c);
  assert.ok(app.value('OmniBrand.notes(["#fff7c2"])').length > 0);
  assert.deepEqual(app.value('OmniBrand.notes(["#1f3a5f"])'), []);
});

test('the logo stays inside the picture for every corner, shape and size', () => {
  const app = start();
  for (const [W, H] of [[1080, 1350], [1920, 1080], [400, 2000]]) for (const [w, h] of [[480, 120], [200, 200], [100, 400]]) for (const corner of ['tl', 'tr', 'bl', 'br']) for (const size of [8, 40]) {
    const b = app.value(`OmniBrand.markBox(${W},${H},${w},${h},${JSON.stringify({ corner, size, strength: 100 })})`);
    assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= W + 1e-6 && b.y + b.h <= H + 1e-6, JSON.stringify([W, H, w, h, corner, size, b]));
    assert.ok(Math.abs(b.w / b.h - w / h) < 1e-6);
  }
});

test('people who opted out in any part of the app are never in the list', () => {
  const app = start({
    'sm-contacts': [contact('ok', { phone: '+92 300 1112223' }), contact('flag', { optedOut: true, phone: '+92 300 9998887' }), contact('stage', { stage: 'opted_out', email: 'no@example.com' }),
      contact('samenumber', { phone: '0300 9998887' }), contact('samemail', { email: 'NO@example.com' }), contact('chat', { phone: '+92 321 5554443' }), contact('chatid', {}), contact('Quiet Brand', { name: 'Quiet Brand' }), contact('lead', { stage: 'lead' })],
    'sm-wa-local-threads': [{ id: 't1', phone: '923215554443', optedOut: true }, { id: 't2', contactId: 'chatid', optedOut: true }],
    'sm-outreach-opt-outs': [{ brand: 'Quiet Brand' }],
  });
  assert.deepEqual(app.value('OmniReviews.candidates().map(c=>c.id)'), ['ok']);
  assert.deepEqual(app.value('OmniReviews.candidates(true).map(c=>c.id)'), ['ok', 'lead']);
});

test('a customer comes back 90 days after the last question', () => {
  const app = start({ 'sm-contacts': ['a', 'b', 'c', 'd'].map((id) => contact(id)), 'sm-reviews': { asked: { a: '2026-12-22', b: '2026-09-25', c: '2026-09-24', d: 'never' } } });
  assert.deepEqual(app.value('OmniReviews.candidates().map(c=>c.id)'), ['c', 'd']);
});

test('the ready texts follow the rules, and texts with gifts or a wish for good reviews are stopped', () => {
  const app = start({ 'sm-prefs': { reportBrand: 'Bright Cafe' }, 'sm-reviews': { places: [{ id: 'p1', kind: 'google', url: 'https://g.page/r/x/review' }] } });
  const stop = (text) => app.value(`OmniReviews.rules(${JSON.stringify(text)})`).some((r) => r.stop);
  for (const bad of ['Get a 10% discount for a review {link}', 'Free coffee for your words {link}', 'Leave us a 5 star review {link}', 'Please write a good review {link}', 'If you were happy, tell us {link}', 'ریویو دیں اور تحفہ پائیں {link}', 'Agar aap khush hain to likhein {link}']) assert.equal(stop(bad), true, bad);
  for (const good of ['Hi {name}, how did it go? Good or bad, tell us: {link}', 'Feel free to write what you want {link}']) assert.equal(stop(good), false, good);
  const text = app.run('OmniReviews.messageFor({name:"Amina"})');
  assert.equal(stop(text + ' {link}'), false);
  assert.match(text, /Amina/);
  assert.match(text, /Bright Cafe/);
  assert.match(text, /https:\/\/g\.page\/r\/x\/review/);
  assert.doesNotMatch(text, /[{}]/);
  for (const [, t] of read('reviews.js').matchAll(/label: "(?:English|Urdu|Roman Urdu)", us: "[^"]+", text: "([^"]+)"/g)) assert.equal(stop(t), false, t);
});

test('a review without permission is never put on a page, and leaves it when the permission ends', () => {
  const app = start();
  app.ctx.proj = { kind: 'website', pages: [{ id: 'pg', blocks: [{ id: 'h', type: 'hero' }, { id: 'p', type: 'proof', items: [{ text: 'Paste a real client quote here, with their permission.', name: 'Client' }] }, { id: 'f', type: 'form' }] }, { id: 'pg2', blocks: [{ id: 'f2', type: 'form' }] }] };
  app.ctx.list = [{ id: '1', allowed: true, name: 'Amina Khan', text: 'Yes', source: 'google' }, { id: '2', allowed: false, name: 'Omar', text: 'No', source: 'google' }];
  assert.equal(app.run('OmniReviews.putOnPage(proj,"pg",list,"first")'), 1);
  assert.deepEqual(app.value('proj.pages[0].blocks[1].items'), [{ text: 'Yes', name: 'Amina', role: 'Review on Google' }]);
  assert.equal(app.run('OmniReviews.putOnPage(proj,"pg",list)'), 0, 'the same review is not added twice');
  assert.equal(app.run('OmniReviews.putOnPage(proj,"pg2",list)'), 1);
  assert.deepEqual(app.value('proj.pages[1].blocks.map(b=>b.type)'), ['proof', 'form']);
  assert.equal(app.run('OmniReviews.putOnPage(proj,"gone",list)'), -1);
  assert.equal(app.run('OmniReviews.takeOff([proj],"Yes")'), 2);
  assert.doesNotMatch(app.run('JSON.stringify(proj)'), /"Yes"/);
  const kept = start({ 'sm-reviews': { items: [{ id: 'a', text: 'x', allowed: true }, { id: 'b', text: 'y', allowed: 'yes' }, { id: 'c', text: 'z' }] } });
  assert.deepEqual(kept.value('OmniReviews.allowed().map(x=>x.id)'), ['a']);
});

test('a picture for a review without permission is refused', async () => {
  const app = start();
  await assert.rejects(app.run('OmniReviews.reviewPicture({allowed:false,text:"x",name:"y",stars:5,source:"google"})'), /no permission/);
});

test('text of 20 and of 600 letters fits the picture, in English and in Urdu', () => {
  const app = start();
  const english = 'They answered every question and the film was ready on the day they promised. ';
  for (const base of [english, URDU]) for (const n of [20, 600]) {
    app.ctx.text = base.repeat(10).slice(0, n).trim();
    const rtl = app.run('OmniReviews.isRtl(text)');
    assert.equal(rtl, base === URDU);
    const out = app.value(`OmniReviews.fit((size,t)=>[...t].length*size*.52,text,888,${rtl ? 760 : 820},{max:84,min:28,lead:${rtl ? 1.7 : 1.28}})`);
    assert.equal(out.cut, false, `${n} ${rtl}`);
    assert.ok(out.lines.every((l) => [...l].length * out.size * 0.52 <= 888));
    assert.ok(out.lines.length * out.size * out.lead <= 820);
    assert.equal(out.lines.join(' '), app.ctx.text, 'no word is lost');
    if (n === 20) assert.equal(out.size, 84);
  }
  app.ctx.text = 'a'.repeat(300);
  assert.equal(app.run('OmniReviews.wrap(t=>t.length*10,text,500).join("")'), app.ctx.text, 'a very long word is broken, not lost');
  app.ctx.text = english.repeat(20);
  assert.ok([...app.run('OmniReviews.shorten(text)')].length <= 601);
  assert.match(app.run('OmniReviews.shorten(text)'), /…$/);
});

test('the QR code has the right size, corners and quiet pattern', () => {
  const app = start();
  const cells = app.value('OmniReviews.qrCells("https://g.page/r/kolachi/review")');
  assert.equal((cells.length - 17) % 4, 0);
  for (const [r, c] of [[0, 0], [0, cells.length - 7], [cells.length - 7, 0]]) assert.deepEqual(cells.slice(r, r + 7).map((row) => row.slice(c, c + 7).join('')), ['1111111', '1000001', '1011101', '1011101', '1011101', '1000001', '1111111']);
  assert.equal(app.value(`OmniReviews.qrCells("https://example.com/${'a'.repeat(400)}")`), null);
});

test('a backup carries the brand and the reviews, and bad data is left out of an import', () => {
  const app = start();
  assert.ok(app.value('BACKUP_STORAGE_KEYS').includes('sm-brand') && app.value('BACKUP_STORAGE_KEYS').includes('sm-reviews'));
  app.ctx.brand = { colors: ['#1f3a5f'], logo: { light: { src: PNG, w: 1, h: 1, lum: 0.5 } } };
  app.ctx.reviews = { places: [{ id: 'p', kind: 'google', url: 'https://g.page/x' }, { id: 'q', kind: 'other', url: 'javascript:alert(1)' }], items: [{ id: 'a', name: 'A <b>', text: 'Good', stars: 9, allowed: true }, { id: 'b' }, 7], asked: { x: '2026-12-01', y: 'soon' } };
  const out = app.value('validateBackupPreferences({"sm-brand":brand,"sm-reviews":reviews})');
  assert.equal(out['sm-brand'].logo.light.src, PNG);
  assert.deepEqual(out['sm-reviews'].places.map((p) => p.id), ['p']);
  assert.deepEqual(out['sm-reviews'].items.map((x) => [x.id, x.stars, x.allowed]), [['a', 0, true]]);
  assert.deepEqual(out['sm-reviews'].asked, { x: '2026-12-01' });
  app.ctx.again = out;
  assert.deepEqual(app.value('validateBackupPreferences(again)'), out, 'a second round changes nothing');
  assert.deepEqual(app.value('validateBackupPreferences({"sm-brand":"x","sm-reviews":[1]})'), {});
});

test('sample brand and reviews come and go without touching what the user made', () => {
  const run = (storage, query = '?demo=1') => {
    const map = new Map(Object.entries(storage)), ls = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, String(v)), removeItem: (k) => void map.delete(k) };
    const ctx = { localStorage: ls, sessionStorage: ls, document: { addEventListener() {} }, location: { search: query, hostname: 'localhost' }, URLSearchParams, Intl, Date, JSON, console, addEventListener() {} };
    ctx.window = ctx; vm.createContext(ctx); vm.runInContext(read('demo-data.js'), ctx);
    return { ctx, json: (k) => JSON.parse(map.get(k) ?? 'null') };
  };
  const a = run({});
  assert.ok(a.json('sm-brand').colors.length > 0);
  assert.ok(a.json('sm-reviews').items.some((x) => !x.allowed));
  assert.match(a.ctx.OmniDemoData.summary().text, /4 reviews/);
  a.ctx.OmniDemoData.clear();
  assert.equal(a.json('sm-brand'), null);
  assert.equal(a.json('sm-reviews'), null);
  const b = run({});
  const mine = b.json('sm-reviews');
  mine.items[0].text = 'My own words'; mine.items.push({ id: 'rv-mine', text: 'Mine', allowed: true });
  b.ctx.localStorage.setItem('sm-reviews', JSON.stringify(mine));
  b.ctx.localStorage.setItem('sm-brand', JSON.stringify({ ...b.json('sm-brand'), colors: ['#000000'] }));
  b.ctx.OmniDemoData.clear();
  assert.deepEqual(b.json('sm-reviews').items.map((x) => x.id), ['rv-demo-1', 'rv-mine']);
  assert.deepEqual(b.json('sm-brand').colors, ['#000000']);
  const own = JSON.stringify({ colors: ['#123456'] });
  assert.equal(run({ 'sm-brand': own }).json('sm-brand').colors[0], '#123456');
});

test('a copy of a workspace takes the brand only after a yes', () => {
  const code = read('workspaces.js');
  assert.match(code, /id="ws-n-brand"><span>Copy the brand too/);
  assert.doesNotMatch(code, /id="ws-n-brand" checked/);
  assert.match(code, /if \(o\.brand\) \{/);
});

test('a client link shows the brand it was made with, and refuses anything else', async (t) => {
  const db = openDb(':memory:');
  const server = await new Promise((resolve) => { const s = createApp(db, { jwtSecret: 'test-only', registrationOpen: true }).listen(0, '127.0.0.1', () => resolve(s)); });
  t.after(() => { server.close(); db.close(); });
  const call = async (method, url, body, token) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${url}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body && JSON.stringify(body) });
    return { status: res.status, data: await res.json() };
  };
  const { data: { token } } = await call('POST', '/api/auth/register', { email: 'brand@example.test', password: 'Long-test-pass-1' });
  const post = (await call('POST', '/api/posts', { platform: 'Instagram', text: 'Look at this' }, token)).data;
  const id = post.id ?? post.post?.id;
  const link = async (body) => call('POST', `/api/posts/${id}/share`, body, token);
  const brand = { name: 'کراچی کافی', color: '#1f3a5f', light: PNG };
  const made = await link({ brand });
  assert.equal(made.status, 201, JSON.stringify(made.data));
  assert.deepEqual((await call('GET', '/api/share/' + made.data.token)).data.brand, { ...brand, dark: '' });
  assert.equal(Object.hasOwn((await call('GET', '/api/share/' + (await link({})).data.token)).data, 'brand'), false);
  for (const bad of [{ brand: 'x' }, { brand: { color: 'red' } }, { brand: { light: 'https://example.com/a.png' } }, { brand: { light: 'data:image/svg+xml;base64,PHN2Zz4=' } }, { brand: { dark: PNG + 'A'.repeat(40000) } }, { brand: { name: 'x'.repeat(81) } }, { brand: { html: '<b>' } }]) assert.equal((await link(bad)).status, 400, JSON.stringify(bad).slice(0, 80));
});
