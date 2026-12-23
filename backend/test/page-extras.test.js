// Popup, bar, step form, quiz, "Where do they pay?" and saved blocks: what the made page holds and what the server does with it.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadApp, ROOT } = require('./app-sandbox');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
function load(extras = true, storage = {}) {
  const { ctx } = loadApp({ storage });
  if (extras) vm.runInContext(read('page-extras.js'), ctx, { filename: 'page-extras.js' });
  const hook = '  window.OmniSites = {';
  assert.equal(read('sites-funnels.js').split(hook).length, 2);
  vm.runInContext(read('sites-funnels.js').replace(hook, () => 'window.__t = { compilePageHtml, sanitizeSiteProject, serverForms, formsMark, leadContact, projectChecks, fileNames, buttonTarget };\n' + hook), ctx, { filename: 'sites-funnels.js' });
  return ctx.__t;
}
const t0 = load();
const quizForm = (more = {}) => ({ id: 'f1', type: 'form', heading: 'Find your plan', cta: 'See my result', formAction: 'omni', flow: 'quiz',
  fields: [{ type: 'name', label: 'Name' }, { type: 'email', label: 'Email' }, { type: 'consent', label: 'I agree' },
    { type: 'choice', label: 'Team', options: ['Just me', '', 'A few'], points: [0, 9, 5] }, { type: 'choice', label: 'Budget', options: ['Low', 'High'], points: [1, 5] }],
  results: [{ title: 'Starter', text: 'Start small.', from: 0 }, { title: 'Growth <b>', text: 'Go bigger.', from: 6, cta: 'Talk to us', to: 'url:https://example.com/talk' }], ...more });
const project = (blocks, page = {}, more = {}) => t0.sanitizeSiteProject({ id: 'p1', name: 'Shop', kind: 'funnel', accent: '#0f766e', host: { url: 'https://srv.example', slug: 'shop-12345678', online: true },
  pages: [{ id: 'a', title: 'Offer', slug: 'offer', blocks, ...page }, { id: 'b', title: 'Thanks', slug: 'thanks', role: 'thanks', blocks: [{ id: 't', type: 'text', heading: 'Thank you' }] }], ...more });
const KIT = { css: 'BASE', more: 'MORE', img: id => ({ src: `images/${id}.png`, w: 4, h: 3 }), file: () => null };
const made = (proj, kit = {}) => t0.compilePageHtml(proj, proj.pages[0], true, t0.fileNames(proj).names, { ...KIT, ...kit });
const problems = proj => t0.projectChecks(proj).flatMap(c => c.problems.map(p => p.text));

test('a page that uses none of this is the same page as before', () => {
  const plain = load(false), raw = { id: 'p1', name: 'Shop', kind: 'website', pages: [{ id: 'a', title: 'Home', slug: 'home', blocks: [
    { id: '1', type: 'hero', heading: 'Hi', cta: 'Go', to: 'form' }, { id: '2', type: 'pricing', heading: 'Plans', cta: 'Buy', items: [{ title: 'One', price: '$5', url: 'https://buy.stripe.com/x' }] },
    { ...quizForm(), flow: undefined, results: undefined, formAction: 'https://formspree.io/f/abc' }] }] };
  const html = t => { const p = t.sanitizeSiteProject(raw); return t.compilePageHtml(p, p.pages[0], true, t.fileNames(p).names, KIT) + JSON.stringify(t.serverForms(p, t.fileNames(p).names)) + t.formsMark(p); };
  assert.equal(html(t0), html(plain));
  assert.doesNotMatch(html(t0), /MORE|s-pop|s-bar|data-flow|<noscript>/);
  assert.equal(Object.hasOwn(t0.sanitizeSiteProject(raw).pages[0], 'popup'), false);
});

test('the popup has a name, a close button first, and shows without scripts', () => {
  const popup = { on: true, title: 'Before you go <x>', text: 'A free guide.', inside: 'form', when: 'leave', after: 999 };
  const proj = project([{ id: 'h', type: 'hero', heading: 'Hi', cta: 'Open', to: 'popup' }, quizForm({ flow: '' })], { popup });
  assert.equal(proj.pages[0].popup.after, 120);
  const html = made(proj);
  assert.match(html, /<dialog class="s-pop" id="page-popup" aria-labelledby="page-popup-title" data-pop="a" data-when="leave"/);
  assert.match(html, /<div class="s-pop-box"><button type="button" class="s-x" aria-label="Close">/);
  assert.match(html, /<h2 id="page-popup-title">Before you go &lt;x&gt;<\/h2>/);
  assert.match(html, /<a class="s-btn" href="#page-popup" data-popup>Open<\/a>/);
  assert.match(html, /<noscript><style>dialog\.s-pop\{display:block/);
  assert.match(html, /BASEMORE/);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'the second copy of the form has its own ids');
  assert.equal(html.match(/<form /g).length, 2);
  assert.doesNotMatch(html, / style="| on[a-z]+="/);
});

test('a popup that cannot work is left out and named before publishing', () => {
  const proj = project([{ id: 'h', type: 'hero', heading: 'Hi', cta: 'Open', to: 'popup' }], { popup: { on: true, title: 'Guide', inside: 'form', when: 'button' } });
  const html = made(proj);
  assert.doesNotMatch(html, /<dialog|#page-popup/);
  assert.ok(problems(proj).some(x => /the popup shows the form of this page, but there is none/.test(x)));
  const off = project([{ id: 'h', type: 'hero', heading: 'Hi', cta: 'Open', to: 'popup' }], { popup: { on: false, title: 'Guide', inside: 'button' } });
  assert.equal(t0.buttonTarget(off, off.pages[0], { to: 'popup' }).broken, true);
  assert.equal(t0.sanitizeSiteProject({ id: 'x', name: 'x', kind: 'website', pages: [{ id: 'a', blocks: [], popup: 'yes', bar: [1] }] }).pages[0].bar, undefined);
});

test('the bar is first or last in the page and starts hidden for the script', () => {
  const bar = place => made(project([{ id: 'h', type: 'text', heading: 'Hi' }], { bar: { on: true, text: 'Free delivery', cta: 'Shop', to: 'url:javascript:alert(1)', place, when: 'now' } }));
  assert.match(bar('top'), /<body[^>]*><aside class="s-bar is-top" aria-label="Notice" data-bar="a" data-when="now" data-after="8" hidden><p>Free delivery<\/p><button type="button" class="s-x" aria-label="Close this notice">/);
  assert.match(bar('bottom'), /<\/main>(?:<footer.*?<\/footer>)?<aside class="s-bar is-bottom"/);
  assert.doesNotMatch(bar('top'), /javascript:/);
  const proj = project([], { bar: { on: true } });
  assert.doesNotMatch(made(proj), /s-bar/);
  assert.ok(problems(proj).some(x => /the bar at the top is empty/.test(x)));
});

test('a step form keeps every question in the page, so it can be sent without scripts', () => {
  const html = made(project([quizForm({ flow: 'steps', results: undefined })]));
  assert.equal(html.match(/<div class="s-part">/g).length, 4, 'the agreement stays with the question before it');
  assert.doesNotMatch(html.match(/<form .*?<\/form>/s)[0], /s-part" hidden|data-quiz|quiz_result/);
  assert.match(html, /data-way="omni"[^>]* data-flow="steps"/);
  const mail = made(project([quizForm({ flow: 'steps', formAction: 'https://hooks.example/x' })]));
  assert.match(mail, /data-flow="steps"/);
});

test('a quiz asks first, then who it is, and keeps points with the answer', () => {
  const proj = project([quizForm()]), html = made(proj), form = html.match(/<form .*?<\/form>/s)[0];
  assert.ok(form.indexOf('name="team"') < form.indexOf('name="name"') && form.indexOf('name="email"') < form.indexOf('name="consent"'));
  assert.match(form, /We ask for your name and email before you see your result\./);
  assert.deepEqual(JSON.parse(form.match(/data-quiz="([^"]+)"/)[1].replace(/&quot;/g, '"')), { team: [['Just me', 0], ['A few', 5]], budget: [['Low', 1], ['High', 5]] });
  assert.match(form, /data-result="1" data-from="6" data-name="Growth &lt;b&gt;" tabindex="-1" hidden/);
  assert.match(form, /<h3>Growth &lt;b&gt;<\/h3><p>Go bigger\.<\/p><a class="s-btn" href="https:\/\/example\.com\/talk">Talk to us<\/a>/);
  assert.match(form, /<h3>Starter<\/h3><p>Start small\.<\/p><a class="s-btn" href="thanks\.html" data-step>Continue<\/a>/);
  const [sent] = t0.serverForms(proj, t0.fileNames(proj).names);
  assert.deepEqual(JSON.parse(JSON.stringify(sent.fields.map(f => [f.name, f.points || null]))), [['team', [0, 5]], ['budget', [1, 5]], ['name', null], ['email', null], ['consent', null]]);
  assert.deepEqual(JSON.parse(JSON.stringify(sent.quiz)).map(r => r.from), [0, 6]);
  assert.doesNotMatch(made(project([quizForm({ formAction: 'https://hooks.example/x' })])), /data-result=|before you see your result/, 'another service shows its own page');
});

test('quiz mistakes are named, and the result becomes a tag', () => {
  const say = more => problems(project([quizForm(more)])).join('\n');
  assert.doesNotMatch(say({}), /quiz/);
  assert.match(say({ results: [{ title: 'A', from: 0 }, { title: 'B', from: 99 }] }), /nobody can reach the result “B”/);
  assert.match(say({ results: [{ title: 'A', from: 3 }, { title: 'B', from: 3 }] }), /start at the same points/);
  assert.match(say({ results: [{ title: 'A', from: 0 }, { title: '', from: 3 }] }), /has no name yet/);
  assert.match(say({ fields: [{ type: 'email', label: 'Email' }] }), /no question with answers/);
  const lead = { page: 'a', at: '2026-12-23T10:00:00Z', source: '', campaign: '', fields: [{ type: 'name', label: 'Name', value: 'Sara' }, { type: 'result', label: 'Quiz result (6 points)', value: 'Growth' }] };
  const contact = t0.leadContact(project([quizForm()]), lead);
  assert.deepEqual([...contact.tags], ['website', 'Growth']);
  assert.match(contact.note, /Quiz result \(6 points\): Growth/);
});

test('a plan can be paid in five places and never says that someone paid', () => {
  const plan = item => project([{ id: 'p', type: 'pricing', heading: 'Plans', cta: 'Buy', items: [{ title: 'Pro', price: '$20', note: 'per month', ...item }] }]);
  assert.match(made(plan({ pay: 'stripe', url: 'https://buy.stripe.com/abc' })), /<a class="s-btn" href="https:\/\/buy\.stripe\.com\/abc">Buy<\/a>/);
  assert.match(made(plan({ pay: 'bank', bank: 'HBL <1>\n0123' })), /<details class="s-pay"><summary class="s-btn">Buy<\/summary><div><b>Pro, \$20 per month<\/b><p>HBL &lt;1&gt;\n0123<\/p><\/div><\/details>/);
  assert.match(made(plan({ pay: 'whatsapp', phone: '+92 300 1234567' })), /href="https:\/\/wa\.me\/923001234567\?text=Hi%2C%20I%20would%20like%20this%20plan%3A%20Pro/);
  for (const [item, words] of [[{ pay: 'stripe' }, /has no payment link yet/], [{ pay: 'bank' }, /no bank or wallet details/], [{ pay: 'whatsapp', phone: '0300' }, /no working WhatsApp number/]]) {
    assert.match(problems(plan(item)).join('\n'), words);
    assert.doesNotMatch(made(plan(item)), /<a class="s-btn"|<details/);
  }
  assert.equal(plan({ pay: 'cash' }).pages[0].blocks[0].items[0].pay, undefined);
});

test('the script of the made pages is complete and calls nothing from the app', () => {
  const html = made(project([quizForm()], { popup: { on: true, title: 'x', when: 'seconds' }, bar: { on: true, text: 'y' } }), { server: true });
  const scripts = [...html.matchAll(/<script>(.*?)<\/script>/gs)].map(m => m[1]);
  scripts.forEach(code => new vm.Script(code));
  assert.match(scripts.at(-1), /\("seen\/"\);$/);
  assert.doesNotMatch(scripts.at(-1), /\bT\.|\besc\(|OmniSites|\beval\b/);
  assert.match(made(project([quizForm()])), /\(""\);<\/script>/);
});

test('saved blocks are in backup, sync and the lists of files', () => {
  assert.match(read('app.js'), /BACKUP_EXTRA_KEYS=\[[^\]]*"sm-site-blocks"/);
  assert.match(read('sync-records.js'), /kind: "site-block", key: "sm-site-blocks"/);
  assert.match(read('backend/src/sync-records.js'), /'site-block': TEAM/);
  for (const file of ['page-extras.js', 'page-extras.css']) for (const list of ['index.html', 'sw.js', 'update-check.js']) assert.ok(read(list).includes(file), `${file} in ${list}`);
  assert.ok(read('index.html').indexOf('page-extras.js') < read('index.html').indexOf('sites-funnels.js?'));
  const { run } = loadApp();
  const row = { id: 'sb1', name: 'Quiz', at: '2026-12-23T10:00:00.000Z', block: quizForm() };
  const kept = run(`validateBackupPreferences(${JSON.stringify({ 'sm-site-blocks': [row] })})`)['sm-site-blocks'][0];
  assert.deepEqual(kept, JSON.parse(JSON.stringify(row)));
});

test('the server works out the result, remembers a popup for the day, and answers without scripts', async t => {
  const db = openDb(':memory:'), app = createApp(db, { jwtSecret: 'test-secret', hosted: true });
  const server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  t.after(() => { server.close(); db.close(); });
  const base = 'http://127.0.0.1:' + server.address().port;
  const api = async (method, url, token, body) => (await fetch(base + url, { method, body: body && JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) } })).json();
  const { token } = await api('POST', '/api/auth/register', null, { email: 'owner@example.test', password: 'password123' });
  const proj = project([quizForm()]), data = html => Buffer.from(html).toString('base64');
  const { site } = await api('PUT', '/api/funnel-sites/p1', token, { name: 'Shop', version: null, online: true, forms: t0.serverForms(proj, t0.fileNames(proj).names),
    files: [{ path: 'index.html', page: 'a', data: data(made(proj, { server: true })) }, { path: 'thanks.html', page: 'b', data: data('<h1>Thanks</h1>') }] });
  const send = (fields, json) => fetch(base + site.path + 'form/f1', { method: 'POST', redirect: 'manual', body: new URLSearchParams({ name: 'Sara', email: 's@example.test', consent: 'Yes', ...fields }), headers: { Origin: 'null', ...(json ? { Accept: 'application/json' } : {}) } });

  // 5 + 1 is exactly where the second result starts. One point less is still the first.
  const high = await send({ team: 'A few', budget: 'Low', quiz_result: 'Made up' });
  const page = await high.text();
  assert.equal(high.status, 200);
  assert.match(page, /<h1 dir="auto">Growth &lt;b&gt;<\/h1><p dir="auto">Go bigger\.<\/p><p><a href="\.\.\/thanks\.html">Continue<\/a>/);
  assert.deepEqual(await (await send({ team: 'Just me', budget: 'High' }, true)).json(), { ok: true });
  const { leads } = await api('GET', '/api/funnel-sites/p1/leads', token);
  assert.deepEqual(leads.map(l => l.fields.at(-1)), [{ name: 'quiz_result', type: 'result', label: 'Quiz result (6 points)', value: 'Growth <b>' }, { name: 'quiz_result', type: 'result', label: 'Quiz result (5 points)', value: 'Starter' }]);

  const seen = (what, method = 'GET', agent = 'Phone') => fetch(base + site.path + 'seen/' + what, { method, headers: { Origin: 'null', 'User-Agent': agent } });
  const first = await seen('popup-a');
  assert.equal(first.headers.get('access-control-allow-origin'), '*');
  assert.deepEqual(await first.json(), { seen: false });
  await seen('popup-a', 'POST');
  assert.deepEqual(await (await seen('popup-a')).json(), { seen: true });
  assert.deepEqual(await (await seen('bar-a')).json(), { seen: false });
  assert.deepEqual(await (await seen('popup-a', 'GET', 'Other phone')).json(), { seen: false });
  for (const what of ['popup-zz', 'other-a', 'popup-']) assert.equal((await seen(what)).status, 404);
  assert.equal((await seen('popup-a', 'DELETE')).status, 405);
});
