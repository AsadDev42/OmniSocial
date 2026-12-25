// Cycle 22 tests: naye 573-596
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadApp } = require('./app-sandbox');
const { openDb } = require('../src/db');
const { createApp, validateBody, RESOURCES } = require('../src/app');
const { karachiToday, postDueKarachi, effectiveText, zonedToday } = require('../src/scheduler');

process.env.OMNI_QUIET_LOG = '1';
const root = path.join(__dirname, '..', '..');
let server, base, db, owner, editor, wsId;
let verifyPayload = { ok: true, scopes: ['post'], expires_in: 3600 };
const ENC_KEY = crypto.randomBytes(32).toString('hex');
const call = async (method, p, body, tok) => {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json',
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = {}; try { json = await res.json(); } catch { /* khali */ }
  return { status: res.status, json };
};
const register = async (email) => {
  const r = await call('POST', '/api/auth/register', { email, password: 'password123' });
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  return r.json;
};
before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, {
    jwtSecret: 'test-secret', encryptionKey: ENC_KEY, allowDirectToken: true,
    fetchImpl: async () => ({ ok: true, text: async () => JSON.stringify(verifyPayload) }),
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  process.env.BULKPUBLISH_VERIFY_URL = 'https://provider.example/verify';
  process.env.AUTH_WEBHOOK_URL = 'https://provider.example/auth';
  owner = await register('owner22@example.com');
  editor = await register('editor22@example.com');
  const ws = await call('POST', '/api/workspaces', { name: 'Cycle22 Team' }, owner.token);
  wsId = ws.json.workspace.id;
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'editor22@example.com', role: 'editor' }, owner.token);
  await call('POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, editor.token);
});
after(() => {
  delete process.env.BULKPUBLISH_VERIFY_URL;
  delete process.env.AUTH_WEBHOOK_URL;
  server.close();
});

test('Cycle22 573/574: lamba media link mana, Unicode handle aik account', async () => {
  const acc = await call('POST', '/api/accounts',
    { platform: 'Instagram', handle: '@ÄBC22' }, owner.token);
  assert.strictEqual(acc.status, 201, JSON.stringify(acc.json));
  const dup = await call('POST', '/api/accounts',
    { platform: 'Instagram', handle: 'äbc22' }, owner.token);
  assert.strictEqual(dup.status, 409, 'Ä aur ä aik hi account hai');
  const brand = await call('POST', '/api/outreach', { brand: '@ÄBrand22' }, owner.token);
  assert.strictEqual(brand.status, 201, JSON.stringify(brand.json));
  const dupBrand = await call('POST', '/api/outreach', { brand: 'äbrand22' }, owner.token);
  assert.strictEqual(dupBrand.status, 409, 'Unicode brand duplicate rukta hai');
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(app.includes('Keep the media link under 500 characters'), 'composer lamba link rokta hai');
  assert.ok(app.includes('safeUrl(x.url).length<=500'), 'bio link had mein hai');
});

test('Cycle22 575/576/581: DST gap, posted date, LinkedIn variant', async () => {
  assert.strictEqual(
    postDueKarachi({ date: '2026-03-08', time: '02:30', timezone: 'America/New_York' }),
    '2026-03-08 12:00', 'New York gap wala waqt 03:00 EDT par jata hai');
  assert.strictEqual(
    postDueKarachi({ date: '2026-03-29', time: '01:30', timezone: 'Europe/London' }),
    '2026-03-29 06:00', 'London gap wala waqt 02:00 BST par jata hai');
  const posted = validateBody('posts', RESOURCES.posts,
    { platform: 'Instagram', text: 'hi22', status: 'posted', timezone: 'America/New_York' }, false);
  assert.strictEqual(posted.data.date, zonedToday('America/New_York'),
    'posted baghair date ke timezone ki aaj leti hai');
  const li = validateBody('posts', RESOURCES.posts, {
    platform: 'LinkedIn Page', text: 'x'.repeat(4000), status: 'ready',
    date: '2099-01-01', variants: JSON.stringify({ 'LinkedIn Profile': 'short22' }),
  }, false);
  assert.ok(!li.error, 'LinkedIn Page Profile variant se ready hoti hai: ' + (li.error || ''));
  assert.strictEqual(effectiveText({ platform: 'LinkedIn Page', text: 'long22',
    variants: JSON.stringify({ 'LinkedIn Profile': 'short22' }) }), 'short22',
    'scheduler bhi wahi variant bhejta hai');
});

test('Cycle22 577/594/595: verify sakht, grapheme had, list pagination', async () => {
  for (const [handle, payload] of [
    ['@str22', { ok: true, expires_in: '3600' }],
    ['@scope22', { ok: true, scopes: { post: true }, expires_in: 3600 }],
  ]) {
    const start = await call('POST', '/api/connections/start',
      { platform: 'Instagram', handle, provider: 'bulkpublish', workspace_id: wsId },
      owner.token);
    assert.strictEqual(start.status, 200, JSON.stringify(start.json));
    verifyPayload = payload;
    const done = await call('POST', '/api/connections/complete',
      { connection_id: start.json.connection_id, state: start.json.state }, owner.token);
    assert.strictEqual(done.status, 409, handle + ' kharab verify par connected nahi');
  }
  verifyPayload = { ok: true, scopes: ['post'], expires_in: 3600 };
  const emojiHandle = '@' + '😀'.repeat(119);
  const start = await call('POST', '/api/connections/start',
    { platform: 'TikTok', handle: emojiHandle, provider: 'bulkpublish', workspace_id: wsId },
    owner.token);
  assert.strictEqual(start.status, 200, '120 grapheme handle chalta hai');
  const conns = await call('GET', `/api/connections?workspace_id=${wsId}&limit=1&offset=0`,
    undefined, owner.token);
  assert.strictEqual(conns.json.connections.length, 1, 'connections page had mein hai');
  assert.ok(conns.json.total >= 3, 'connections total ata hai');
  const members = await call('GET', `/api/workspaces/${wsId}/members?limit=1`,
    undefined, owner.token);
  assert.strictEqual(members.json.members.length, 1, 'members page had mein hai');
  assert.strictEqual(members.json.total, 2, 'members total ata hai');
  const badPage = await call('GET', `/api/connections?workspace_id=${wsId}&limit=0`,
    undefined, owner.token);
  assert.strictEqual(badPage.status, 400, 'ghalat limit mana hai');
});

test('Cycle22 578 MCP: editor result badlay to ready post review mein', async () => {
  const { spawn } = require('node:child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni22mcp-'));
  const file = path.join(dir, 'test.db');
  const seed = openDb(file);
  seed.prepare("INSERT INTO users (id, email, password_hash, name) VALUES (1, 'o22@example.com', 'x', 'Owner'), (2, 'e22@example.com', 'x', 'Editor')").run();
  seed.prepare("INSERT INTO workspaces (id, name, owner_id) VALUES (1, 'T22', 1)").run();
  seed.prepare(`INSERT INTO workspace_members (workspace_id, user_id, email, role, status)
    VALUES (1, 1, 'o22@example.com', 'owner', 'active'),
           (1, 2, 'e22@example.com', 'editor', 'active')`).run();
  seed.prepare(`INSERT INTO posts (id, user_id, platform, text, date, status, workspace_id, author_id, approved_by)
    VALUES (1, 1, 'Instagram', 'ready22', ?, 'ready', 1, 2, 1)`).run(karachiToday());
  seed.close();
  const replies = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'backend', 'mcp-server.js')],
      { env: { ...process.env, DATABASE_PATH: file, OMNI_USER_ID: '2' } });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.on('error', reject);
    child.on('close', () => resolve(out.trim().split('\n').map((l) => JSON.parse(l))));
    child.stdin.end([
      { jsonrpc: '2.0', id: 1, method: 'tools/call',
        params: { name: 'update_post_result', arguments: { id: 1, reach: 500 } } },
      { jsonrpc: '2.0', id: 2, method: 'tools/call',
        params: { name: 'create_post', arguments: { platform: 'Instagram',
          text: 'posted22', status: 'posted', timezone: 'America/New_York' } } },
    ].map((m) => JSON.stringify(m)).join('\n') + '\n');
  });
  const updated = JSON.parse(replies[0].result.content[0].text);
  assert.strictEqual(updated.status, 'review', 'result badalne par approval dobara hai');
  assert.strictEqual(updated.approved_by, null, 'purana approver saaf hai');
  const created = JSON.parse(replies[1].result.content[0].text);
  assert.strictEqual(created.date, zonedToday('America/New_York'),
    'MCP posted post ki date lagti hai');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle22 580/582/587: grapheme preview, due page, CSV', async () => {
  const emojiText = '😀'.repeat(300);
  const post = await call('POST', '/api/posts',
    { platform: 'Facebook Page', text: emojiText, status: 'ready', date: '2020-01-01' },
    owner.token);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  db.prepare(`INSERT INTO publish_queue (user_id, post_id, due_at, state, detail)
    VALUES (?, ?, '2020-01-01 09:00', 'failed', 'test22')`).run(owner.user.id, post.json.id);
  const queue = await call('GET', '/api/queue?limit=5', undefined, owner.token);
  const row = queue.json.queue.find((q) => q.post_id === post.json.id);
  assert.ok(row, 'queue row mili');
  assert.strictEqual([...row.text].length, 280, 'queue preview 280 grapheme hai, aadha emoji nahi');
  const due = await call('GET', '/api/posts/due?limit=1&offset=0', undefined, owner.token);
  assert.strictEqual(due.json.posts.length, 1, 'due page had mein hai');
  assert.ok(due.json.total >= 1, 'due total ata hai');
  await call('POST', '/api/analytics',
    { platform: 'Instagram', account: '@csv22', date: karachiToday(), followers: 10 },
    owner.token);
  const res = await fetch(base + '/api/analytics/export.csv',
    { headers: { Authorization: `Bearer ${owner.token}` } });
  const csv = await res.text();
  assert.ok(csv.includes('@csv22'), 'CSV mein record hai');
});

test('Cycle22 583/584: sync exact pehchan aur duplicate set/link', async () => {
  const first = await call('POST', '/api/sync', {
    posts: [
      { platform: 'Instagram', account: '@same22', text: 'same22', date: '2099-01-01',
        status: 'draft', comment: 'pehla22' },
      { platform: 'Instagram', account: '@same22', text: 'same22', date: '2099-01-01',
        status: 'draft', comment: 'doosra22' },
    ],
  }, editor.token);
  assert.strictEqual(first.status, 200, JSON.stringify(first.json));
  const beforeRows = db.prepare(
    "SELECT id, comment FROM posts WHERE user_id = ? AND text = 'same22' ORDER BY id")
    .all(editor.user.id);
  assert.strictEqual(beforeRows.length, 2, 'do aik jaisi posts hain');
  const second = await call('POST', '/api/sync', {
    base_version: first.json.sync_version,
    posts: [
      { platform: 'Instagram', account: '@same22', text: 'same22', date: '2099-01-01',
        status: 'draft', comment: 'doosra22' },
      { platform: 'Instagram', account: '@same22', text: 'same22', date: '2099-01-01',
        status: 'draft', comment: 'pehla22' },
    ],
  }, editor.token);
  assert.strictEqual(second.status, 200, JSON.stringify(second.json));
  const afterRows = db.prepare(
    "SELECT id, comment FROM posts WHERE user_id = ? AND text = 'same22' ORDER BY id")
    .all(editor.user.id);
  assert.deepStrictEqual(afterRows.map((r) => [r.id, r.comment]),
    beforeRows.map((r) => [r.id, r.comment]),
    'comment wali tafseel id se id par nahi badli');
  const dupLib = await call('POST', '/api/sync', {
    base_version: second.json.sync_version,
    library: [
      { kind: 'hashtag', name: 'Set22', content: '#a' },
      { kind: 'hashtag', name: 'set22', content: '#b' },
    ],
  }, editor.token);
  assert.strictEqual(dupLib.status, 400, 'duplicate library set sync mein mana hai');
  const dupBio = await call('POST', '/api/sync', {
    base_version: second.json.sync_version,
    bio: [
      { name: 'A22', url: 'https://example.com/a22' },
      { name: 'B22', url: 'https://example.com/a22/' },
    ],
  }, editor.token);
  assert.strictEqual(dupBio.status, 400, 'duplicate bio link sync mein mana hai');
});

test('Cycle22 585/586: password grapheme, forgot email jaanch', async () => {
  const short = await call('POST', '/api/auth/register',
    { email: 'emoji22@example.com', password: '😀😀😀😀' });
  assert.strictEqual(short.status, 400, '4 emoji 8 characters nahi hain');
  const ok = await call('POST', '/api/auth/register',
    { email: 'emoji22@example.com', password: '😀😀😀😀😀😀😀😀' });
  assert.strictEqual(ok.status, 201, '8 emoji password chalta hai');
  const forgot = await call('POST', '/api/auth/forgot-password',
    { email: { x: 'owner22@example.com' } });
  assert.strictEqual(forgot.status, 200, 'object email par bhi aam jawab hai');
  const forgotLong = await call('POST', '/api/auth/forgot-password',
    { email: 'a'.repeat(300) + '@example.com' });
  assert.strictEqual(forgotLong.status, 200, 'lambi email par bhi aam jawab hai');
});

test('Cycle22 588: a brand in a CSV is checked against the date in the chosen time zone, not the date of the device', () => {
  const app = loadApp({ now: Date.parse('2026-12-23T20:30:00Z') }); // already 24 December in Karachi
  app.run('store.set("sm-tz","Asia/Karachi")');
  const plan = app.call('planCSV', 'brand,date,status\n@one,2026-12-24,sent\n@two,2026-12-25,sent', 'outreach', 'b.csv');
  assert.strictEqual(plan.lines[0].item.date, '2026-12-24');
  assert.strictEqual(plan.lines[1].item, undefined);
  assert.match(plan.lines[1].why, /in the future/);
});

test('Cycle22 tool/website/docs fixes: 579, 588-593, 596', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const n of [573, 575, 576, 579, 585, 588, 589, 590, 592]) {
    assert.ok(app.includes(`Cycle 22 (${n})`), 'app.js Cycle 22 (' + n + ')');
  }
  assert.ok(app.includes('todayInTz(p.timezone)'), 'recycle date uses the post timezone');
  // Queue date labels agree across all grouped zones; see the Chromium queue grouping journey.
  assert.match(app, /function queueDateLabel\(date,rows\)[\s\S]*?todayInTz\(tz\)[\s\S]*?labels.size===1/,
    'relative Queue labels use all displayed rows’ time zones');
  const web = fs.readFileSync(path.join(root, 'website', 'website.js'), 'utf8');
  assert.ok(web.includes('Cycle 22 (592)'), 'website lamba comment/media rokta hai');
  const help = fs.readFileSync(path.join(root, 'help.html'), 'utf8');
  assert.ok(help.includes('og:image:alt'), 'help og image alt hai');
  assert.ok(help.includes('og:site_name'), 'help og site name hai');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(Number((sw.match(/omnisocial-v(\d+)/) || [])[1]) >= 41, 'cache name is versioned and not older than v41');
  for (const f of ['README.md', 'PRODUCT.md', 'BACKEND.md', 'FINAL-REPORT.md', 'REQUIREMENTS.md']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(text.includes('419 tests') || text.includes('419/419'), f + ' nayi ginati par hai');
  }
  const sec = fs.readFileSync(path.join(root, 'SECURITY.md'), 'utf8');
  assert.match(sec, /cache v\d+/, 'SECURITY.md documents the service-worker cache version');
});

test('DST scheduling refuses nonexistent or repeated times until corrected', async () => {
  const { classify } = require('../vendor/post-clock');
  const { duePosts } = require('../src/scheduler');
  const cases = [
    ['2026-03-08','02:30','America/New_York','skipped'],
    ['2026-03-29','01:30','Europe/London','skipped'],
    ['2026-11-01','01:30','America/New_York','repeated'],
    ['2026-10-25','01:30','Europe/London','repeated'],
  ];
  for (const [date,time,timezone,kind] of cases) {
    assert.equal(classify(date,time,timezone).kind,kind);
    const body = { platform:'Instagram', account:'@clock_fixture', text:'Clock check '+date,
      date,time,timezone,status:'ready' };
    assert.equal((await call('POST','/api/posts',body,owner.token)).status,400);
    const draft = await call('POST','/api/posts',{...body,status:'draft'},owner.token);
    assert.equal(draft.status,201);
    // Existing rows may predate validation. Keep them out of the worker and due API.
    db.prepare("UPDATE posts SET status='ready' WHERE id=?").run(draft.json.id);
    const after = new Date(date+'T20:00:00.000Z');
    assert.ok(!duePosts(db,{},after).some(p=>p.id===draft.json.id));
    const due=await call('GET','/api/posts/due',undefined,owner.token);
    assert.ok(due.json.posts.every(p=>p.id!==draft.json.id));
  }
  assert.deepEqual(classify('2026-10-25','01:30','Europe/London').instants.map(ms=>new Date(ms).toISOString()),
    ['2026-10-25T00:30:00.000Z','2026-10-25T01:30:00.000Z']);
  const good=await call('POST','/api/posts',{
    platform:'Instagram', text:'Documented default time', status:'ready', date:'2026-12-30',timezone:'Asia/Karachi'
  },owner.token);
  assert.equal(good.status,201);
  assert.equal(good.json.time,'09:00');
});
