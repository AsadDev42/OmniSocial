'use strict';
// Cycle 41: employees, post assignment, WhatsApp section, missing icons.
// Tool frontend ka static dhancha jaanchte hain aur employee ki safai ka asal
// code chala kar dekhte hain.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const app = read('app.js');
const html = read('index.html');

test('Team page has the Add team member button, the member list and the member dialog', () => {
  // The team page lists members on this device; the add/edit dialog markup is inserted by app.js.
  assert.match(html, /id="emp-add-btn"[^>]*data-act="openEmployee"/);
  for (const id of ['emp-count', 'emp-list']) assert.ok(html.includes(`id="${id}"`), id);
  for (const id of ['emp-form', 'emp-name', 'emp-job', 'emp-email', 'emp-phone', 'emp-role', 'emp-save']) {
    assert.ok(app.includes(`id="${id}"`), id);
  }
  assert.match(app, /<dialog[^>]*id="emp-dialog"/);
});

test('team member dialog validates name, email, phone, duplicate names and the 200 limit', () => {
  for (const message of ['Enter a name.', 'That email does not look right.',
    'Use digits, spaces, + or dashes for the number.', 'Someone with this name is already on the list.',
    'The list is full (200 members).']) {
    assert.ok(app.includes(message), message);
  }
  assert.ok(app.includes('store.get("sm-assignees",[])'), 'members are saved on this device only');
});

test('team member actions are in the ACTIONS registry', () => {
  // openEmployee handles both add and edit; the queue filter is the q-assignee select.
  for (const a of ['openEmployee', 'removeEmployee']) {
    assert.match(app, new RegExp(`const ACTIONS=\\{[^}]*\\b${a}\\b`), a);
  }
});

test('WhatsApp companion address actions are in the ACTIONS registry', () => {
  for (const a of ['saveWhatsAppUrl', 'checkWhatsApp']) {
    assert.match(app, new RegExp(`const ACTIONS=\\{[^}]*\\b${a}\\b`), a);
  }
});

test('one local assignee role editor; no instant workspace role claim', () => {
  assert.equal((app.match(/id="emp-role"/g) || []).length, 1);
  assert.equal((html.match(/id="emp-role"/g) || []).length, 0);
  assert.match(app, /getElementById\("emp-role"\).value/);
  assert.doesNotMatch(app, /changeEmployeeRole/);
  assert.match(app, /Role \(for reference\)/);
  assert.match(app, /Saved in this browser only\. No invitation is sent\./);
});

test('a post can be assigned to a team member: composer, queue filter, card', () => {
  assert.ok(html.includes('id="p-assignee"'));
  assert.ok(app.includes('sel.id="q-assignee"'), 'queue assignee filter is created by app.js');
  assert.ok(app.includes('(af==="none"?!p.assignee:p.assignee===af)'), 'queue filters by assignee or unassigned');
  assert.ok(app.includes('Assigned to ${esc(memberName(p.assignee))}'), 'queue card shows the assignee');
  assert.ok(app.includes('assignee:(document.getElementById("p-assignee")||{}).value||""'), 'composer saves the assignee');
  assert.ok(app.includes('posts.push(Object.assign(clonePost(data),{id:uid()'), 'cross-posted copies keep the same assignee');
  assert.ok(app.includes('if(p.assignee===id)p.assignee=""'), 'removing a member unassigns their posts');
});

test('queue card mein comment ka matn nahi chhapta', () => {
  const start = app.indexOf('function postHTML(');
  const body = app.slice(start, app.indexOf('function manualOrder()'));
  assert.ok(!/\)\s*\/\*[^*]*\*\/\s*<span/.test(body), 'template ke text mein /* comment */ nahi');
});

test('employees backup mein jatay hain aur import par jaanche jatay hain', () => {
  assert.ok(app.includes('employees:members,'), 'exports saved team members');
  assert.ok(app.includes('members=sanitizeMembers(d.employees)'), 'import cleans the members before saving');
  const start = app.indexOf('function sanitizeMembers(');
  const { sanitizeMembers } = new Function(`${app.slice(start, app.indexOf('var members=', start))}; return {sanitizeMembers};`)();
  const clean = sanitizeMembers([
    { id: 'a1', name: '  Ayesha   Khan ', email: 'bad', phone: '+92 300 1234567', role: 'owner' },
    { id: 'a1', name: 'Duplicate id' }, { id: '', name: 'No id' }, { id: 'b2', name: '' }, null, 'x',
    { id: 'c<3>', name: 'Bilal', email: 'bilal@example.com', role: 'viewer' }]);
  assert.deepEqual(clean.map(m => m.id), ['a1', 'c3']);
  assert.equal(clean[0].name, 'Ayesha Khan');
  assert.equal(clean[0].email, '');
  assert.equal(clean[0].role, 'editor');
  assert.equal(clean[1].role, 'viewer');
  assert.equal(sanitizeMembers(Array.from({ length: 300 }, (_, i) => ({ id: 'm' + i, name: 'N' + i }))).length, 200);
});

test('WhatsApp section: nav, section and palette entry', () => {
  assert.ok(html.includes('data-s="whatsapp"'));
  assert.ok(html.includes('id="s-whatsapp"'));
  assert.ok(app.includes('["whatsapp","WhatsApp"]'));
});

test('WhatsApp companion address accepts only a clean http(s) address', () => {
  const start = app.indexOf('function cleanWaUrl(');
  // eslint-disable-next-line no-new-func
  const { cleanWaUrl } = new Function(`${app.slice(start, app.indexOf('function waUrl('))}; return {cleanWaUrl};`)();
  assert.strictEqual(cleanWaUrl('http://localhost:4000/path?x=1'), '');
  assert.strictEqual(cleanWaUrl('https://bot.example.com/path#ready'), '');
  assert.strictEqual(cleanWaUrl('https://bot.example.com/companion/'), 'https://bot.example.com/companion');
  assert.strictEqual(cleanWaUrl('http://[::1]:4000'), '');
  assert.strictEqual(cleanWaUrl('http://127.0.0.1:4000/api'), 'http://127.0.0.1:4000/api');
  assert.strictEqual(cleanWaUrl('https://bot.example.com'), 'https://bot.example.com');
  assert.strictEqual(cleanWaUrl('javascript:alert(1)'), '');
  assert.strictEqual(cleanWaUrl('ftp://x.com'), '');
  assert.strictEqual(cleanWaUrl('https://user:pass@x.com'), '');
  assert.strictEqual(cleanWaUrl('nonsense'), '');
  assert.strictEqual(cleanWaUrl('http://192.168.1.5:4000'), '', 'CSP non-local http rokti hai');
});

test('whatsapp-tool: sirf tracked source, koi .env ya secret nahi', () => {
  const dir = path.join(root, 'whatsapp-tool');
  assert.ok(fs.existsSync(path.join(dir, 'package.json')));
  assert.ok(fs.existsSync(path.join(dir, 'apps', 'api', 'src', 'lib', 'status-cors.ts')));
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    if (e.name === 'node_modules' || e.name === 'dist') return [];
    const p = path.join(d, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
  const bad = walk(dir).filter((p) => /(^|[\\/])\.env($|\.(?!example))/.test(p) || /\.(pem|key)$/.test(p));
  assert.deepStrictEqual(bad, []);
});

test('icons aur og images asal mein hain (service worker shell inhi par tikta hai)', () => {
  for (const f of ['icon-192.png', 'icon-512.png', 'website/og.png', 'privacy-og.png']) {
    assert.ok(fs.existsSync(path.join(root, f)), f);
  }
  const sw = read('sw.js');
  for (const asset of ['brand/icon-light.svg', 'brand/icon-dark.svg', 'favicon.svg']) {
    assert.ok(fs.existsSync(path.join(root, asset)), asset);
    assert.ok(sw.includes('"./' + asset + '"'), asset + ' cached');
  }
  // Every file the service worker precaches must exist, or cache.addAll fails and the shell never installs.
  const shell = [...sw.slice(sw.indexOf('const SHELL'), sw.indexOf('self.addEventListener')).matchAll(/"\.\/([^"]+)"/g)].map((m) => m[1]);
  assert.ok(shell.length > 10, 'SHELL list found');
  for (const asset of shell) assert.ok(fs.existsSync(path.join(root, asset)), asset + ' in SHELL exists');
});

test('Team member card links to WhatsApp only when the number has a country code', () => {
  const start = app.indexOf('function waLink(');
  const { waLink } = new Function('esc', `${app.slice(start, app.indexOf('function renderEmployees('))}; return {waLink};`)(String);
  assert.match(waLink('+92 300 1234567'), /href="https:\/\/wa\.me\/923001234567"/);
  assert.match(waLink('0092 300 1234567'), /wa\.me\/923001234567/);
  assert.strictEqual(waLink('0300 1234567'), '', 'no country is guessed');
  assert.strictEqual(waLink(''), '');
  assert.match(waLink('+923001234567'), /rel="noopener noreferrer"/);
});

test('backup: team members are saved on their own key and exported with the backup', () => {
  assert.ok(app.includes('store.set("sm-assignees",members)'), 'members saved under sm-assignees');
  assert.ok(app.includes('employees:members,'), 'backup export');
  assert.ok(app.includes('Array.isArray(d.employees)'), 'import only touches members when the file has them');
});

test('template text mein /* comment */ nahi chhapta (queue, calendar, share, outreach, bio, preview)', () => {
  for (const marker of ['</span> /* Cycle', '/* Cycle 39 (943) */</div></div>', '/* Cycle 30 (764) */   </div>', '/* Cycle 20 (537) */${cm', '/* Cycle 30 (758) */</div>`']) {
    assert.ok(!app.includes(marker), marker);
  }
});
