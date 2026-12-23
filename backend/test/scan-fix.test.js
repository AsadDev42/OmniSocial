'use strict';
// Scan-fix tests (2026-12-12 dobara poora scan): jo naye issue milay
// un ke fix yahan bandhay hain taake dobara na ayen.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { loadEnv } = require('../src/load-env');

const root = path.join(__dirname, '..', '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const ENC_KEY = '883ce2f69864bb4016214a97f76f8e95b8629b59e228ed67006973d96f787ec3';
process.env.OMNI_QUIET_LOG = '1';
const db = openDb(':memory:');
const app = createApp(db, {
  jwtSecret: 'test-secret-scan', encryptionKey: ENC_KEY, allowDirectToken: true,
});
const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => server.close());
async function call(method, p, body, token, contentType) {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': contentType || 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined
      : (typeof body === 'string' ? body : JSON.stringify(body)),
  });
  let json = {};
  try { json = await res.json(); } catch { json = {}; }
  return { status: res.status, json };
}
let owner;
test.before(async () => {
  const reg = await call('POST', '/api/auth/register',
    { name: 'Scan Owner', email: 'scan@x.com', password: 'scan-password-1' });
  assert.strictEqual(reg.status, 201, JSON.stringify(reg.json));
  owner = reg.json;
});

test('Scan 1: har data-act button ACTIONS registry mein hai (showMorePosts dead tha)', () => {
  const appJs = read('app.js');
  const indexHtml = read('index.html');
  const registry = appJs.match(/const ACTIONS=\{([^}]+)\}/);
  assert.ok(registry, 'ACTIONS registry mili');
  const actions = new Set(registry[1].split(',').map((x) => x.trim()));
  const used = new Set();
  for (const src of [appJs, indexHtml]) {
    for (const m of src.matchAll(/data-act2?="([A-Za-z]+)"/g)) used.add(m[1]);
  }
  const dead = [...used].filter((a) => !actions.has(a));
  assert.deepStrictEqual(dead, [], `dead button: ${dead.join(', ')}`);
  assert.ok(actions.has('showMorePosts'), 'Aur 200 dikhao wala button chalta hai');
});

test('Scan 2: http://[::1] backend address 127.0.0.1 banta hai (CSP IPv6 literal rokta hai)', () => {
  const appJs = read('app.js');
  const indexHtml = read('index.html');
  // CSP mein localhost/127.0.0.1 hai, [::1] likha hi nahi ja sakta
  assert.ok(indexHtml.includes('http://localhost:* http://127.0.0.1:*'),
    'CSP local backend ko ijazat deti hai');
  assert.ok(appJs.includes('replace(/^http:\\/\\/\\[::1\\]/i,"http://127.0.0.1")'),
    'input/import/load par [::1] 127.0.0.1 banta hai');
  assert.ok(appJs.includes('Use 127.0.0.1 instead of [::1]'),
    'purana save shuda address saaf wajah deta hai, gumrah kun error nahi');
});

test('Scan 3: add/invite walay khaanon mein Enter bhi wahi kaam karta hai', () => {
  const appJs = read('app.js');
  assert.match(appJs, /\["o-brand","o-issue"[^\]]*\]\.forEach\(k=>onEnter\(k,addOutreach\)\)/, 'o-issue par Enter chalta hai');
  for (const id of ['in-sender', 'in-message', 'team-new-ws',
    'team-email', 'team-accept-ws', 'team-accept-token',
    'media-name', 'media-url', 'slot-times']) {
    assert.ok(appJs.includes(`onEnter("${id}"`), `${id} par Enter chalta hai`);
  }
  // The name of a saved item is a field of a real form, so Enter presses its Save button.
  assert.match(appJs, /<form [^>]*id="lib-item-form"[\s\S]*?<input id="custom-name"[\s\S]*?<button type="submit" class="btn">Save<\/button><\/div><\/form>/, 'custom-name par Enter chalta hai');
  assert.match(appJs, /getElementById\("lib-item-form"\)\.addEventListener\("submit",e=>\{e\.preventDefault\(\);addCustomItem\(\);\}\)/);
  assert.ok(appJs.includes('e.key==="Enter"&&!e.repeat'),
    'Enter dabaye rakhne par double submit nahi hota');
});

test('Scan 4: .env mein "abc\\n"junk wali value bhi asal newline rakhti hai', () => {
  const file = path.join(os.tmpdir(), `omni-scan-env-${process.pid}.env`);
  fs.writeFileSync(file, 'OMNI_SCAN_A="line1\\nline2"junk\nOMNI_SCAN_B="line1\\nline2"\n');
  try {
    delete process.env.OMNI_SCAN_A;
    delete process.env.OMNI_SCAN_B;
    loadEnv._fromFile.delete('OMNI_SCAN_A');
    loadEnv._fromFile.delete('OMNI_SCAN_B');
    assert.strictEqual(loadEnv(file), true);
    assert.strictEqual(process.env.OMNI_SCAN_A, 'line1\nline2');
    assert.strictEqual(process.env.OMNI_SCAN_B, 'line1\nline2');
  } finally {
    fs.rmSync(file, { force: true });
    delete process.env.OMNI_SCAN_A;
    delete process.env.OMNI_SCAN_B;
    loadEnv._fromFile.delete('OMNI_SCAN_A');
    loadEnv._fromFile.delete('OMNI_SCAN_B');
  }
});

test('Scan 5: JSON ke ilawa Content-Type par saaf 415, asal JSON waisa hi chalta hai', async () => {
  const plain = await call('POST', '/api/posts',
    JSON.stringify({ platform: 'Instagram', text: 'plain ct' }),
    owner.token, 'text/plain');
  assert.strictEqual(plain.status, 415, JSON.stringify(plain.json));
  assert.ok(/Content-Type application\/json/.test(plain.json.error),
    'wajah saaf hai, "platform lazmi" wala gumrah jawab nahi');
  const vendor = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'vendor json' },
    owner.token, 'application/vnd.api+json');
  assert.strictEqual(vendor.status, 201, JSON.stringify(vendor.json));
  const normal = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'normal json' }, owner.token);
  assert.strictEqual(normal.status, 201, JSON.stringify(normal.json));
  // Baghair body wali request par rok nahi hai
  const noBody = await fetch(base + '/api/auth/logout', {
    method: 'POST', headers: { Authorization: `Bearer ${owner.token}` },
  });
  assert.strictEqual(noBody.status, 200, 'logout baghair body ke chalta hai');
});

test('Scan 6: service worker shell ki har file asal mein hai, cache naya hai', () => {
  const sw = read('sw.js');
  assert.ok(/"omnisocial-v\d+(?:-r\d+)?"/.test(sw), 'cache ka version naam hai');
  const shell = sw.match(/const SHELL = \[([^\]]+)\]/);
  assert.ok(shell, 'SHELL list mili');
  for (const m of shell[1].matchAll(/"\.\/([^"]+)"/g)) {
    assert.ok(fs.existsSync(path.join(root, m[1])), `shell file hai: ${m[1]}`);
  }
});

function assertPublishingStatusContract(layers) {
  const allowed = ['draft', 'review', 'ready', 'posted'].sort();
  for (const [name, statuses] of Object.entries(layers)) {
    assert.deepStrictEqual([...statuses].sort(), allowed, name + ' publishing status vocabulary');
  }
}

test('OpenSpec: Compose, posts API, and SQLite share the publishing status contract', () => {
  const ui = read('index.html');
  const compose = /<select id="p-status">([\s\S]*?)<\/select>/.exec(ui)?.[1];
  const api = /status:\s*\[\s*'enum'\s*,\s*\[([^\]]+)\]\s*\]/.exec(read('backend/src/app.js'))?.[1];
  const sqlite = /CHECK\s*\(status IN \(([^)]+)\)\)/.exec(read('backend/src/db.js'))?.[1];
  const quoted = source => [...(source || '').matchAll(/'([a-z]+)'/g)].map(match => match[1]);
  const layers = {
    Compose: [...(compose || '').matchAll(/value="([a-z]+)"/g)].map(match => match[1]),
    API: quoted(api),
    SQLite: quoted(sqlite),
  };
  assertPublishingStatusContract(layers);
  assert.match(ui, /id="s-queue"[\s\S]+?Ready does not mean published\./);
  for (const layer of Object.keys(layers)) {
    const drift = { ...layers, [layer]: layers[layer].filter(status => status !== 'review') };
    assert.throws(() => assertPublishingStatusContract(drift), new RegExp(layer + ' publishing status vocabulary'));
  }
});
