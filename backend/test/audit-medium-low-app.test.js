'use strict';

/* The problems a marketer met in the 20 rounds of QA, in the app itself. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadApp, ROOT } = require('./app-sandbox');

const NOW = Date.UTC(2026, 11, 25, 7, 0);
const plan = (app, text) => { app.el('bulk-text').value = text; app.el('p-platform').value = 'Instagram'; app.el('p-tz').value = 'Asia/Karachi'; app.run('bulkAdd()'); return app.run('posts.map(p=>[p.platform,p.date,p.time||"",p.text])'); };
const empty = { 'sm-demo-off': '1', 'sm-posts': '[]' };

test('a content plan copied from a sheet becomes one post per row', () => {
  const sheet = 'Date\tTime\tPlatform\tCaption\n12/26/2026\t6:00 PM\tInstagram\t"Eid offer\n\nTwo cakes, one price"\n2026-12-27\t18:30\tLinkedIn\tWe are hiring';
  assert.deepEqual(plan(loadApp({ now: NOW, storage: empty }), sheet), [
    ['Instagram', '2026-12-26', '18:00', 'Eid offer\n\nTwo cakes, one price'], ['LinkedIn Profile', '2026-12-27', '18:30', 'We are hiring']]);
});
test('plain lines stay one post per line, also with a quote in them', () => {
  const app = loadApp({ now: NOW, storage: empty });
  assert.deepEqual(plan(app, 'First post\n"Quoted" second post').map((p) => p[3]), ['First post', '"Quoted" second post']);
  assert.equal(app.run('sheetRows("one\\ntwo")'), null);
});
test('a date that a sheet writes in another way is understood, a wrong one is not', () => {
  const app = loadApp({ now: NOW }), date = (v) => app.call('sheetDate', v);
  assert.deepEqual(date('12/25/2026'), { date: '2026-12-25', time: '' });
  assert.deepEqual(date('25/12/2026 18:00:00'), { date: '2026-12-25', time: '18:00' });
  assert.equal(date('45/45/2026').date, '');
});

test('a post says which photo or video is missing before it is due', () => {
  const app = loadApp({ now: NOW }), missing = (p) => app.call('missingMedia', { status: 'ready', ...p });
  assert.equal(missing({ platform: 'Instagram' }), 'a photo or video');
  assert.equal(missing({ platform: 'YouTube', files: [{ kind: 'image' }] }), 'a video');
  assert.equal(missing({ platform: 'Instagram', post_type: 'reel', files: [{ kind: 'image' }] }), 'a video');
  assert.equal(missing({ platform: 'Instagram', files: [{ kind: 'image' }] }), '');
  assert.equal(missing({ platform: 'Facebook' }), '');
  assert.equal(missing({ platform: 'Instagram', status: 'posted' }), '');
});
test('a post counts as late only when its time is over in its own time zone', () => {
  const app = loadApp({ now: NOW }), late = (p) => app.call('isOverduePost', { status: 'ready', date: '2026-12-25', timezone: 'Asia/Karachi', ...p });
  assert.equal(late({ time: '11:00' }), true);
  assert.equal(late({ time: '13:00' }), false);
  assert.equal(late({ time: '11:00', status: 'posted' }), false);
  assert.equal(late({ time: '11:00', timezone: 'Europe/London' }), false);
});

test('two teams with one name can be told apart', () => {
  const app = loadApp();
  app.run('workspaces=[{id:1,name:"My workspace",role:"owner"},{id:2,name:"My workspace",role:"editor",owner_name:"Sana"},{id:3,name:"Agency",role:"admin"}]');
  assert.deepEqual(app.run('workspaces.map(teamName)'), ['My workspace (yours)', 'My workspace (Sana)', 'Agency']);
});
test('a team post that got no answer is asked for again with the same key, not sent as a second post', async () => {
  const app = loadApp(), keys = [];
  let answer = () => { throw new Error('offline'); };
  app.ctx.beFetch = undefined;
  app.ctx.__send = async (_path, o) => { keys.push(o.headers['Idempotency-Key']); return answer(); };
  app.run('beFetch=(p,o)=>__send(p,o)');
  const send = () => app.run('sendTeamPost({text:"Eid",platform:"Instagram"})');
  await assert.rejects(send());
  answer = () => ({ id: 9 });
  await send(); await send();
  assert.equal(keys[0], keys[1]);
  assert.notEqual(keys[1], keys[2]);
});

test('a renamed account takes its posts, comments and numbers along, and Undo brings all back', () => {
  const app = loadApp({ storage: { ...empty, 'sm-brands': [{ id: 1, name: 'A', accounts: ['Instagram|@old', 'Facebook|@old'] }] } });
  app.run('posts=[{id:1,platform:"Instagram",account:"@old"},{id:2,platform:"Facebook",account:"@old"}];inbox=[{id:1,platform:"Instagram",account:"@old"}];stats=[{id:1,platform:"Instagram",account:"@old",date:"2026-12-01"}]');
  app.run('__undo=renameAccountUses("Instagram","@old","@new")');
  const now = () => app.run('[posts[0].account,posts[1].account,inbox[0].account,stats[0].account,store.get("sm-brands",[])[0].accounts]');
  assert.deepEqual(now(), ['@new', '@old', '@new', '@new', ['Instagram|@new', 'Facebook|@old']]);
  app.run('__undo()');
  assert.deepEqual(now().slice(0, 4), ['@old', '@old', '@old', '@old']);
});

function withContacts() {
  const app = loadApp({ storage: { 'sm-demo-off': '1' } });
  let built = false;
  app.ctx.document.getElementById = (id) => (id === 'crm-mounted' && !built ? null : app.el(id));
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'contacts-crm.js'), 'utf8'), app.ctx, { filename: 'contacts-crm.js' });
  built = true;
  return app;
}
test('one phone number written in two ways is one person', () => {
  const app = withContacts(), add = (name, phone) => app.run(`OmniContacts.upsert(${JSON.stringify({ name, phone })}).id`);
  const first = add('Mira', '0300 1234567');
  assert.equal(add('Mira', '+92 300 1234567'), first);
  assert.notEqual(add('Other', '+92 300 7654321'), first);
});
test('a user name without @ in a message is a handle, a name of a person is not', () => {
  const app = withContacts(), handle = (n, p) => app.run(`OmniContacts.handleIn(${JSON.stringify(n)},${JSON.stringify(p)})`);
  assert.equal(handle('sana.bakes', 'Instagram'), '@sana.bakes');
  assert.equal(handle('Sana Khan', 'Instagram'), '');
  assert.equal(handle('sana.bakes', 'Email'), '');
});

/* ---------- The pages: what a person sees and presses ---------- */
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
test('every file of the page exists and is kept for work without a connection', () => {
  const html = read('index.html'), kept = read('sw.js');
  for (const [, file] of html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([\w-]+\.(?:js|css))\?v=/g)) {
    assert.ok(fs.existsSync(path.join(ROOT, file)), file);
    assert.ok(kept.includes(`"./${file}`), file + ' is not in sw.js');
  }
  for (const file of ['strips.js', 'ads-mcp.js']) assert.ok(html.includes(`src="${file}?v=`), file);
});
test('the MCP tab names every platform the server offers', () => {
  const page = read('ads-mcp.js'), { PLACES } = require('../src/mcp-places');
  for (const id of Object.keys(PLACES)) assert.match(page, new RegExp(`\\n    ${id}: \\{ icon:`), id);
  assert.match(read('campaigns-ai.js'), /CAMP_TABS = \["ads", "live", "compare", "aidm"\]/);
});
