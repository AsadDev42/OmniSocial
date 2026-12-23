const { test } = require('node:test');
const assert = require('node:assert/strict');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

const b64 = text => Buffer.from(text).toString('base64');
const PEOPLE = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36';

async function start(t) {
  const db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'test-secret', hosted: true });
  const server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  t.after(() => { server.close(); db.close(); });
  const base = 'http://127.0.0.1:' + server.address().port;
  const api = async (method, path, token, body) => {
    const r = await fetch(base + path, { method, body: body && JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) } });
    return { status: r.status, data: await r.json() };
  };
  const register = async email => (await api('POST', '/api/auth/register', null, { email, password: 'password123' })).data.token;
  const visit = (path, ua = PEOPLE) => fetch(base + path, { redirect: 'manual', headers: { 'User-Agent': ua } });
  const send = (path, fields, json = true) => fetch(base + path, { method: 'POST', redirect: 'manual', body: new URLSearchParams(fields), headers: json ? { Accept: 'application/json', Origin: 'https://offer.example' } : {} });
  return { db, base, api, register, visit, send };
}

const FORM = { id: 'form1', page: 'pg1', title: 'Get the guide', done: 'Thanks', next: 'thank-you.html', fields: [
  { name: 'name', type: 'name', label: 'Name', required: true }, { name: 'email', type: 'email', label: 'Email', required: true },
  { name: 'size', type: 'choice', label: 'Team size', options: ['1 to 5', 'More'], required: false }, { name: 'note', type: 'message', label: 'Message', required: false }] };
const PAGES = [{ path: 'index.html', page: 'pg1', data: b64('<!doctype html><h1>Guide</h1><script>1</script>') }, { path: 'thank-you.html', page: 'pg2', data: b64('<h1>Thanks</h1>') },
  { path: 'images/cover.jpg', data: b64('jpg') }, { path: 'files/guide.pdf', data: b64('pdf') }];
const SITE = { name: 'Free Guide <b>', version: null, online: true, forms: [FORM], files: PAGES };

test('a funnel is published, isolated, counted and taken offline', async t => {
  const { api, register, visit } = await start(t);
  const owner = await register('owner@example.test'), other = await register('other@example.test');
  assert.equal((await api('PUT', '/api/funnel-sites/fun1', null, SITE)).status, 401);
  const made = await api('PUT', '/api/funnel-sites/fun1', owner, SITE);
  assert.equal(made.status, 200);
  const { site } = made.data;
  assert.match(site.slug, /^free-guide-b-[0-9a-f]{8}$/);

  const page = await visit(site.path + '?utm_source=Instagram');
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Guide/);
  const csp = page.headers.get('content-security-policy');
  assert.match(csp, /^sandbox /);
  assert.doesNotMatch(csp, /allow-same-origin|allow-top-navigation/, 'a page never gets the origin of the app');
  assert.equal((await visit(site.path.slice(0, -1) + '?a=1')).headers.get('location'), site.path + '?a=1');
  assert.equal((await visit(site.path + 'images/cover.jpg')).headers.get('cross-origin-resource-policy'), 'cross-origin');
  assert.match((await visit(site.path + 'files/guide.pdf')).headers.get('content-disposition'), /attachment/);
  assert.equal((await visit(site.path + '..%2f..%2fpackage.json')).status, 404);

  // The same device counts once a day. Robots and the owner's own check do not count.
  await visit(site.path); await visit(site.path + '?preview=1', PEOPLE + ' other'); await visit(site.path, 'facebookexternalhit/1.1');
  await visit(site.path, PEOPLE + ' second');
  const { visits } = (await api('GET', '/api/funnel-sites/fun1', owner)).data;
  assert.deepEqual(visits.map(x => [x.page, x.source, x.n]).sort(), [['pg1', '', 1], ['pg1', 'instagram', 1]]);

  assert.equal((await api('GET', '/api/funnel-sites/fun1', other)).data.site, null, 'another account sees nothing');
  assert.equal((await api('PUT', '/api/funnel-sites/fun1', owner, SITE)).status, 409, 'an old copy cannot overwrite');
  const off = await api('PUT', '/api/funnel-sites/fun1', owner, { ...SITE, files: undefined, version: site.version, online: false });
  assert.equal(off.data.site.slug, site.slug, 'the address stays the same');
  assert.equal((await visit(site.path)).status, 404);
  assert.equal((await api('DELETE', '/api/funnel-sites/fun1', owner, { version: site.version })).status, 409);
  assert.equal((await api('DELETE', '/api/funnel-sites/fun1', owner, { version: off.data.site.version })).status, 200);
});

test('files and forms are checked before they are kept', async t => {
  const { api, register } = await start(t);
  const owner = await register('owner@example.test');
  const put = more => api('PUT', '/api/funnel-sites/fun1', owner, { ...SITE, ...more });
  for (const files of [[], [{ path: '../index.html', data: '' }], [{ path: 'index.js', data: '' }], [{ path: 'index.svg', data: '' }], [PAGES[1]], [PAGES[0], PAGES[0]],
    [PAGES[0], { path: 'files/big.zip', data: b64('x'.repeat(8.5 * 1048576)) }]]) assert.equal((await put({ files })).status, 400);
  for (const forms of [null, [{ ...FORM, id: '../x' }], [{ ...FORM, fields: [] }], [FORM, FORM], [{ ...FORM, fields: [{ name: '__proto__', type: 'text' }] }], [{ ...FORM, fields: [{ name: 'a', type: 'password' }] }]])
    assert.equal((await put({ forms })).status, 400);
  assert.equal((await put({ online: true, files: undefined })).status, 400);
  assert.equal((await put({ online: false, files: undefined })).status, 200, 'a form alone can be kept for a page on another host');
});

test('entries are checked, kept once and handed over in order', async t => {
  const { db, api, register, send } = await start(t);
  const owner = await register('owner@example.test'), other = await register('other@example.test');
  const { site } = (await api('PUT', '/api/funnel-sites/fun1', owner, SITE)).data, form = site.path + 'form/form1';
  const good = { name: 'Sara\u0000 Khan', email: 'sara@example.test', size: 'More', note: 'Line one\nLine two', utm_source: 'Instagram', utm_campaign: 'spring', extra: 'no' };

  const answer = await send(form, good);
  assert.equal(answer.status, 200);
  assert.equal(answer.headers.get('access-control-allow-origin'), '*');
  assert.equal(answer.headers.get('access-control-allow-credentials'), null);
  assert.equal((await send(form, good)).status, 200, 'pressing send twice is fine');
  assert.equal((await send(form, { ...good, _gotcha: 'robot', email: 'robot@example.test' })).status, 200);
  for (const bad of [{ email: 'x' }, { ...good, email: 'wrong' }, { ...good, size: 'Other' }]) assert.equal((await send(form, bad)).status, 400);
  assert.equal((await send(site.path + 'form/none', good)).status, 404);
  assert.equal((await send(form, { ...good, note: 'x'.repeat(60000) })).status, 413);
  const plain = await send(form, { name: 'No script', email: 'plain@example.test' }, false);
  assert.equal(plain.status, 303);
  assert.equal(plain.headers.get('location'), '../thank-you.html');

  const { leads } = (await api('GET', '/api/funnel-sites/fun1/leads', owner)).data;
  assert.equal(leads.length, 2);
  assert.deepEqual(leads[0].fields.map(f => f.value), ['Sara Khan', 'sara@example.test', 'More', 'Line one\nLine two']);
  assert.deepEqual([leads[0].source, leads[0].campaign, leads[0].page], ['instagram', 'spring', 'pg1']);
  assert.equal((await api('GET', '/api/funnel-sites/fun1/leads?after=' + leads[0].id, owner)).data.leads.length, 1);
  assert.equal((await api('GET', '/api/funnel-sites/fun1/leads', other)).data.leads.length, 0);
  assert.equal((await api('GET', '/api/auth/export', owner)).data.funnelLeads.length, 2);

  // An entry the app already has is cleared after a month. One it never fetched stays.
  db.prepare("UPDATE funnel_leads SET created_at='2020-01-01T00:00:00.000Z'").run();
  await api('GET', '/api/funnel-sites/fun1/leads?after=' + leads[0].id, owner);
  assert.equal(db.prepare('SELECT COUNT(*) c FROM funnel_leads').get().c, 1);
  for (let i = 0; i < 40; i++) var last = await send(form, { name: 'Many', email: `many${i}@example.test` });
  assert.equal(last.status, 429, 'one address cannot flood the form');
});

test('two versions of a page are shared out and counted apart', async t => {
  const { api, register, visit } = await start(t);
  const owner = await register('owner@example.test');
  const { site } = (await api('PUT', '/api/funnel-sites/fun1', owner, { ...SITE, files: [...PAGES, { path: 'index.html', variant: 'B', page: 'pg1', data: b64('Version two') }] })).data;
  const got = new Set();
  for (let i = 0; i < 24; i++) got.add((await (await visit(site.path, PEOPLE + i)).text()).includes('Version two'));
  assert.equal(got.size, 2, 'both versions are shown');
  assert.match(await (await visit(site.path + '?version=b&preview=1')).text(), /Version two/);
  const { visits } = (await api('GET', '/api/funnel-sites/fun1', owner)).data;
  assert.equal(visits.reduce((sum, x) => sum + x.n, 0), 24);
  assert.equal(visits.length, 2);
});
