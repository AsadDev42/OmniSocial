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

function loadSanitizer() {
  const start = app.indexOf('const EMP_ROLES=');
  const end = app.indexOf('let employees=');
  assert.ok(start > 0 && end > start, 'employee safai ka code mila');
  // eslint-disable-next-line no-new-func
  return new Function(`${app.slice(start, end)}; return {sanitizeEmployees, EMP_LIMIT, cleanPhone};`)();
}

test('Team page par Employee add karo ka button aur form hai', () => {
  assert.match(html, /id="emp-open"[^>]*data-act="toggleEmployeeForm"/);
  for (const id of ['emp-form', 'emp-name', 'emp-job', 'emp-email', 'emp-phone', 'emp-role', 'emp-list', 'emp-save']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.match(html, /<dialog[^>]*id="emp-dialog"/);
});

test('employee actions ACTIONS registry mein hain', () => {
  for (const a of ['toggleEmployeeForm', 'addEmployee', 'removeEmployee',
    'editEmployee', 'filterByEmployee', 'saveWhatsAppUrl', 'checkWhatsApp']) {
    assert.match(app, new RegExp(`const ACTIONS=\\{[^}]*\\b${a}\\b`), a);
  }
});

test('one local assignee role editor; no instant workspace role claim', () => {
  assert.equal((html.match(/id="emp-role"/g) || []).length, 1);
  assert.match(app, /getElementById\("emp-role"\).value/);
  assert.doesNotMatch(app, /changeEmployeeRole/);
  assert.match(app, /Local role: /);
});

test('post employee ko di ja sakti hai: composer, queue filter, card', () => {
  assert.ok(html.includes('id="p-assignee"'));
  assert.ok(html.includes('id="q-assignee"'));
  assert.ok(app.includes('assigneeChip(p)'));
  assert.ok(app.includes('function setAssignee('));
  assert.ok(app.includes('assigneesWith([savedId,...sideIds],assigneeVal)'), 'cross-post bhi usi employee ko');
});

test('queue card mein comment ka matn nahi chhapta', () => {
  const start = app.indexOf('function postHTML(');
  const body = app.slice(start, app.indexOf('function manualOrder()'));
  assert.ok(!/\)\s*\/\*[^*]*\*\/\s*<span/.test(body), 'template ke text mein /* comment */ nahi');
});

test('employee safai: ghalat shakl, duplicate id, had', () => {
  const { sanitizeEmployees, EMP_LIMIT, cleanPhone } = loadSanitizer();
  assert.deepStrictEqual(sanitizeEmployees('x'), []);
  assert.deepStrictEqual(sanitizeEmployees(null), []);
  const out = sanitizeEmployees([
    { id: 1, name: '  Ali Raza  ', job: ' Editor ', email: 'ali@x.com', role: 'admin', added: '2026-12-13T10:00' },
    { id: 1, name: 'Duplicate id', role: 'editor' },
    { id: 2, name: 'Sara', role: 'owner' },
    { id: 3, name: '   ' },
    { id: 'abc', name: 'Bad id' },
    { id: 4, name: 123 },
    null,
  ]);
  assert.strictEqual(out.length, 2);
  assert.deepStrictEqual(out[0], { id: 1, name: 'Ali Raza', job: 'Editor', email: 'ali@x.com', phone: '', role: 'admin', added: '2026-12-13' });
  assert.strictEqual(cleanPhone('+92 300 1234567'), '923001234567');
  assert.strictEqual(cleanPhone('0092 300 1234567'), '923001234567');
  assert.strictEqual(cleanPhone('12'), '');
  assert.strictEqual(cleanPhone('abc'), '');
  assert.strictEqual(sanitizeEmployees([{ id: 9, name: 'Z', phone: '0300-1234567' }])[0].phone, '03001234567');
  assert.strictEqual(out[1].role, 'editor', 'ajeeb role editor ban jata hai, owner nahi');
  const many = Array.from({ length: EMP_LIMIT + 50 }, (_, i) => ({ id: i + 1, name: `E${i}` }));
  assert.strictEqual(sanitizeEmployees(many).length, EMP_LIMIT);
  assert.strictEqual(sanitizeEmployees([{ id: 1, name: 'x'.repeat(500) }])[0].name.length, 80);
});

test('employees backup mein jatay hain aur import par jaanche jatay hain', () => {
  assert.match(app, /employees:sanitizeEmployees\(value\("sm-employees",\[\]\)\),assignees:Object\.fromEntries\(/, 'exports saved employees and assignments');
  assert.ok(app.includes('Object.entries(value("sm-assign",{})).filter(([id])=>localIds.has(id))'), 'backup assignments stay scoped to exported Personal posts');
  assert.ok(app.includes('sanitizeEmployees(d.employees)'), 'import');
  assert.match(app, /okIds\.has\(\+v\)/, 'ghalat employee ki assignment import nahi hoti');
});

test('WhatsApp section: nav, section, palette, sirf http(s) address', () => {
  assert.ok(html.includes('data-s="whatsapp"'));
  assert.ok(html.includes('id="s-whatsapp"'));
  assert.ok(app.includes('["whatsapp","WhatsApp automation"]'));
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
  for (const asset of ['workspace.css', 'workspace.js', 'brand/icon.svg', 'brand/omnisocial.svg', 'brand/omnisocial-dark.svg']) {
    assert.ok(fs.existsSync(path.join(root, asset)), asset);
    assert.ok(read('sw.js').includes('"./' + asset + '"'), asset + ' cached');
  }
});

test('Employee ko WhatsApp par bhejo: action, menu button, wa.me link', () => {
  assert.ok(app.includes('function sendToEmployee('));
  assert.ok(app.includes('data-act="sendToEmployee"'));
  assert.match(app, /https:\/\/wa\.me\/"\+e\.phone/);
});

test('backup: employees atomic save, snapshot, employees-only file pehchani jati hai', () => {
  assert.ok(app.includes('["sm-employees",employees],["sm-assign",assignees]'), 'saveAll mein');
  assert.ok(app.includes('employees:employees,assignees:assignees}));}'), 'snapshotAll mein');
  assert.ok(app.includes('"mediaLinks","inbox","employees"'), 'known array categories');
  assert.ok(!app.includes('store.set("sm-employees",employees);\n      const okIds'), 'import save se pehle nahi likhta');
});

test('template text mein /* comment */ nahi chhapta (queue, calendar, share, outreach, bio, preview)', () => {
  for (const marker of ['</span> /* Cycle', '/* Cycle 39 (943) */</div></div>', '/* Cycle 30 (764) */   </div>', '/* Cycle 20 (537) */${cm', '/* Cycle 30 (758) */</div>`']) {
    assert.ok(!app.includes(marker), marker);
  }
});
