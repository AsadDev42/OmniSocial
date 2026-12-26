'use strict';
/* Backup, accounts, sign-out, settings and "who am I" keep what the person saved. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadApp, ROOT } = require('./app-sandbox');

const source = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const cut = (text, from, to) => {
  const a = text.indexOf(from), b = text.indexOf(to, a);
  assert.ok(a >= 0 && b > a, `found "${from}"`);
  return text.slice(a, b);
};
const settle = async (until) => { for (let i = 0; i < 200 && !until(); i++) await new Promise((r) => setImmediate(r)); };
async function restore(app, backup) {
  const text = JSON.stringify({ version: 1, ...backup });
  app.answer(true);
  app.ctx.__input = { files: [{ name: 'backup.json', size: text.length, text: async () => text }], value: 'x' };
  app.run('importData(__input);');
  await settle(() => app.toasts.length);
}
const saved = (app, key) => JSON.parse(app.storage.getItem(key));
const names = (app) => app.run('PLATFORMS.map(p=>p.user)');
const accounts = [{ name: 'Instagram — nila_shop', user: 'nila_shop', url: '', color: '#888888' }, { name: 'Facebook — nila_cafe', user: 'nila_cafe', url: '', color: '#888888' }];

test('1: a backup keeps the blocks of saved site versions and of version B', () => {
  const app = loadApp();
  const blocks = [{ id: 'b1', type: 'faq', props: { items: [{ q: 'Open on Friday?', a: 'Yes', link: { label: 'Map' } }] } }];
  const site = { id: 's1', name: 'Nila', kind: 'website', pages: [{ id: 'p1', title: 'Home', blocks, ab: { active: 'A', variantB: blocks } }],
    versions: [{ id: 'v1', num: 1, snapshot: { name: 'Nila', pages: [{ id: 'p1', title: 'Home', blocks, ab: { active: 'A', variantB: blocks } }] } }] };
  const out = app.call('validateBackupPreferences', { 'sm-sites': [site] })['sm-sites'][0];
  assert.deepEqual(out.pages[0].ab.variantB, blocks);
  assert.deepEqual(out.versions[0].snapshot.pages[0].blocks, blocks);
  assert.deepEqual(out.versions[0].snapshot.pages[0].ab.variantB, blocks);
  /* everything else keeps the old limit, and a site has one too */
  let deep = 'end'; for (let i = 0; i < 40; i++) deep = { x: deep };
  assert.ok(!JSON.stringify(app.call('validateBackupPreferences', { 'sm-sites': [{ id: 's', deep }], 'sm-prefs': { deep } })).includes('end'));
});

test('2: imported accounts are in the list at once, so a later change does not save the old list', async () => {
  const app = loadApp();
  await restore(app, { extra: { 'sm-accounts-list': accounts } });
  assert.deepEqual(names(app), ['nila_shop', 'nila_cafe']);
  assert.ok(!/Refresh/.test(app.toasts.join(' ')), app.toasts.join(' '));
  assert.equal(app.run('window.__saveAccount(0,"Instagram — nila_store","nila_store","")||""'), '');
  assert.deepEqual(saved(app, 'sm-accounts-list').map((a) => a.user), ['nila_store', 'nila_cafe']);
});

test('2: an emptied list in the file empties the list, and an older file still says to refresh', async () => {
  const empty = loadApp();
  await restore(empty, { extra: { 'sm-accounts-list': [] } });
  assert.deepEqual(names(empty), []);
  const old = loadApp(), before = names(old).length;
  await restore(old, { extra: { 'sm-custom-accounts': [accounts[0]] } });
  assert.equal(names(old).length, before);
  assert.match(old.toasts.join(' '), /Refresh the page to apply accounts/);
  assert.equal(saved(old, 'sm-custom-accounts')[0].user, 'nila_shop');
});

/* The Clear button and its Undo, with the real code of settings-tabs.js */
function clearing({ on, token = 'x' }) {
  const js = source('settings-tabs.js'), part = cut(js, 'const UNDO = "omni-cleared";', '/* ---------- plan ---------- */');
  const log = [], store = (map) => ({ getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { log.push('set ' + k); map.set(k, v); }, removeItem: (k) => { log.push('remove ' + k); map.delete(k); } });
  const data = new Map([['sm-contacts', '[{"id":"c1"}]'], ['sm-ideas', '[]']]);
  const ctx = { log, asked: [], undo: null, backend: { token }, localStorage: store(data), sessionStorage: store(new Map()), location: { reload: () => log.push('reload') },
    PARTS: [{ name: 'Contacts', own: (k) => k === 'sm-contacts' }], appKeys: () => [...data.keys()], $: () => ({ addEventListener: (_t, fn) => { ctx.click = fn; } }),
    askConfirm: async (q) => { ctx.asked.push(q); return true; }, toast: (_m, undo) => { ctx.undo = undo; } };
  ctx.window = { OmniSync: { on: () => on, pause: (v) => log.push('pause ' + v) } };
  vm.runInNewContext(part + ';this.offerUndo=offerUndo;', ctx);
  ctx.press = () => ctx.click({ target: { closest: () => ({ dataset: { clear: '0' } }) } });
  return Object.assign(ctx, { data });
}

test('3: clearing one part pauses sync before the page reloads, and Undo starts it again', async () => {
  const c = clearing({ on: true });
  await c.press();
  assert.match(c.asked[0], /Sync is paused, so the copy on your server stays\.$/);
  assert.equal(c.data.has('sm-contacts'), false, 'the key is gone, never an empty list');
  assert.deepEqual(c.log.slice(-3), ['remove sm-contacts', 'pause true', 'reload']);
  c.offerUndo(); c.undo();
  assert.equal(c.data.get('sm-contacts'), '[{"id":"c1"}]');
  assert.deepEqual(c.log.slice(-2), ['pause false', 'reload']);
});

test('3: without sync nothing is paused, also not by Undo', async () => {
  const c = clearing({ on: false, token: '' });
  await c.press(); c.offerUndo(); c.undo();
  assert.ok(!c.log.some((x) => x.startsWith('pause')));
  assert.match(c.asked[0], /Export a backup first/);
  assert.match(source('sync-records.js'), /window\.OmniSync = \{\s*touched, run, paint, pause,/);
});

test('4: signing out keeps the marks of by-hand platforms and drops the ones of the server', async () => {
  const app = loadApp({ storage: { 'sm-connected': { 'Snapchat|nila': true, 'Instagram|nila': true, 'Snapchat|old': false } } });
  assert.equal(app.run('connManual("Snapchat")&&!connManual("Instagram")'), true);
  await app.run('backendLogout()');
  assert.deepEqual(saved(app, 'sm-connected'), { 'Snapchat|nila': true });
  assert.deepEqual(app.run('connected'), { 'Snapchat|nila': true });
});

test('5: "Clear everything" leaves an empty account list', () => {
  const js = source('app.js'), handler = cut(js, 'if(e.target.id==="reset-data-btn"){', 'await clearSavedFiles();');
  const line = handler.split('\n').find((l) => l.includes('sm-demo-off'));
  const app = loadApp({ storage: { 'sm-accounts-list': accounts } });
  app.run('Object.keys(localStorage);localStorage.clear();' + line);
  const next = loadApp({ storage: { 'sm-demo-off': app.storage.getItem('sm-demo-off'), 'sm-accounts-list': app.storage.getItem('sm-accounts-list') } });
  assert.deepEqual(names(next), []);
  assert.deepEqual(names(loadApp()), [], 'a first visit brings no account of somebody else');
});

test('6: My team shows the photo chosen in Settings, new and old place', () => {
  const line = source('team.js').split('\n').find((l) => l.includes('const myPhoto ='));
  const src = 'data:image/png;base64,AAAA';
  for (const key of ['sm-me', 'sm-prefs']) {
    const app = loadApp({ storage: { [key]: { photo: { src } } } });
    assert.equal(app.run(`(()=>{${line};return myPhoto();})()`), src, key);
  }
});

test('7: "Account deleted" is the last message', async () => {
  const js = source('app.js'), part = cut(js, 'await beFetch("/api/auth/me",{method:"DELETE"', 'if(!workspaceId)return toast("Choose an online team first");').replace(/\}\s*$/, '');
  const app = loadApp();
  app.ctx.__fetch = async () => ({});
  await app.run(`beFetch=__fetch;(async()=>{const pass="x";${part}})()`);
  assert.equal(app.toasts.at(-1), 'Account deleted');
  assert.equal(app.toasts.length, 2);
});

test('8: who I am in the list belongs to the workspace; an older choice still counts', () => {
  const app = loadApp({ storage: { 'sm-me': { member: 'm-old', role: 'editor' } } });
  assert.equal(app.run('appPrefs().member'), 'm-old');
  assert.equal(app.run('setAppPrefs({member:"m-new"})'), true);
  assert.equal(app.run('appPrefs().member'), 'm-new');
  assert.equal(saved(app, 'sm-prefs').member, 'm-new');
  assert.deepEqual(saved(app, 'sm-me'), { member: 'm-old', role: 'editor' }, 'the other workspaces keep theirs');
  /* Comments looks the person up in the list of the open workspace, so an unknown one is asked again */
  assert.match(source('comment-dm-inbox.js'), /members\.find\(m => m\.id === id\)/);
  const personal = source('sync-records.js').match(/const PERSONAL = (\[.*?\]);/)[1];
  assert.ok(JSON.parse(personal).includes('member'));
});

test('9: the platform for new posts in Settings reaches the other pages', () => {
  const line = source('settings-tabs.js').split('\n').find((l) => l.includes('postDefaults: () =>'));
  const read = (post) => vm.runInNewContext(`JSON.stringify(({${line}}).postDefaults())`, { postPrefs: () => post });
  assert.deepEqual(JSON.parse(read({ platform: 'LinkedIn', comment: 'Hi' })), { platform: 'LinkedIn', type: 'post', comment: 'Hi', status: '' });
  assert.equal(JSON.parse(read({})).platform, '');
});

test('10: the WhatsApp service address is in the backup, and only a safe one comes back', async () => {
  const from = loadApp({ storage: { 'sm-whatsapp-url': '"https://wa.example.test"' } });
  assert.equal(from.run('readPersonalBackupSnapshot()')['sm-whatsapp-url'], 'https://wa.example.test');
  const to = loadApp();
  await restore(to, { extra: { 'sm-whatsapp-url': 'https://wa.example.test/' } });
  assert.equal(to.run('waUrl()'), 'https://wa.example.test');
  for (const bad of ['http://wa.example.test', 'javascript:alert(1)', 'https://a:b@wa.example.test', 5]) {
    const app = loadApp();
    await restore(app, { extra: { 'sm-whatsapp-url': bad } });
    assert.equal(app.storage.getItem('sm-whatsapp-url'), null, String(bad));
  }
});
