// Disposable release check. Never reads a developer .env, uses a real account or contacts a provider.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { cpSync, mkdtempSync, rmSync, symlinkSync } = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { once } = require('node:events');
const { DatabaseSync } = require('node:sqlite');
const sharp = require('sharp');

const source = path.resolve(__dirname, '..');
const sandbox = mkdtempSync(path.join(os.tmpdir(), 'omnisocial-release-'));
const originalDb = path.join(sandbox, 'original.sqlite');
const restoredDb = path.join(sandbox, 'restored.sqlite');
const site = 'https://omnisocial-smoke.example.invalid';
const jwt = randomBytes(32).toString('hex');
const key = randomBytes(32).toString('hex');
const pass = randomBytes(18).toString('base64url');
let server, exited, url;

async function portForLoopback() {
  const reservation = net.createServer().listen(0, '127.0.0.1');
  await once(reservation, 'listening');
  const port = reservation.address().port;
  await new Promise((resolve, reject) => reservation.close(error => error ? reject(error) : resolve()));
  return port;
}

async function boot(db) {
  const port = await portForLoopback();
  url = 'http://127.0.0.1:' + port;
  // Run the production entry point from an isolated app tree. A DB/Webhook/API key
  // in the checkout or caller environment cannot be picked up from this process.
  const env = {
    NODE_ENV: 'production', HOST: '127.0.0.1', PORT: String(port),
    DATABASE_PATH: db, JWT_SECRET: jwt, TOKEN_ENCRYPTION_KEY: key,
    CORS_ORIGINS: site, OMNI_QUIET_LOG: '1', OMNI_SCHEDULER_MODE: 'off',
    ...(process.platform === 'win32' && process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
  };
  server = spawn(process.execPath, ['src/server.js'], { cwd: sandbox, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let logs = '';
  for (const stream of [server.stdout, server.stderr]) stream.on('data', chunk => { logs = (logs + chunk).slice(-2000); });
  exited = new Promise(resolve => {
    server.once('error', error => resolve({ error }));
    server.once('close', (code, signal) => resolve({ code, signal }));
  });
  // Wait for this process to announce its listener, not an unrelated server.
  for (const deadline = Date.now()+30000; Date.now()<deadline;) {
    if (server.exitCode !== null || server.signalCode || !server.pid) break;
    if (logs.includes(url)) {
      const health = await call(200, 'GET', '/health');
      assert.equal((await health.json()).ok, true);
      return;
    }
    await delay(50);
  }
  throw new Error('Isolated production entry point did not start: ' + logs);
}

async function stop() {
  if (!server) return;
  if (server.exitCode === null && !server.signalCode) server.kill('SIGTERM');
  let timer;
  try {
    const status = await Promise.race([
      exited,
      new Promise(resolve => { timer = setTimeout(() => { server.kill('SIGKILL'); resolve(null); }, 11000); }),
    ]);
    assert.ok(status && !status.error, 'The smoke server failed to shut down');
    if (process.platform !== 'win32') assert.equal(status.code, 0, 'The server must shut down cleanly');
  } finally {
    clearTimeout(timer);
    if (server.exitCode === null && !server.signalCode && server.pid) await exited;
    server = undefined;
  }
}

async function call(status, method, route, body, token, headers) {
  const res = await fetch(url + route, {
    method, redirect: 'error', signal: AbortSignal.timeout(3000),
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: 'Bearer ' + token } : {}), ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  assert.equal(res.status, status, method + ' ' + route);
  return res;
}
const json = async (...args) => (await call(...args)).json();

async function run() {
  for (const dir of ['src', 'vendor']) cpSync(path.join(source, dir), path.join(sandbox, dir), { recursive: true });
  symlinkSync(path.join(source, 'node_modules'), path.join(sandbox, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
  await boot(originalDb);

  const owner = await json(201, 'POST', '/api/auth/register', { name: 'Test owner', email: 'owner@example.invalid', password: pass });
  const viewer = await json(201, 'POST', '/api/auth/register', { name: 'Test viewer', email: 'viewer@example.invalid', password: pass });
  const outsider = await json(201, 'POST', '/api/auth/register', { name: 'Test outsider', email: 'outsider@example.invalid', password: pass });
  assert.equal(owner.email_service_configured, false);
  const workspaces = await json(200, 'GET', '/api/workspaces', undefined, owner.token);
  const ws = workspaces.workspaces.find(w => w.role === 'owner').id;
  const invite = await json(201, 'POST', '/api/workspaces/' + ws + '/invite', { email: viewer.user.email, role: 'viewer' }, owner.token);
  await call(200, 'POST', '/api/workspaces/' + ws + '/accept', { token: invite.invite_token }, viewer.token);
  const post = await json(201, 'POST', '/api/posts', {
    workspace_id: ws, platform: 'Instagram', account: '@example', text: 'Release smoke',
    status: 'draft', post_type: 'carousel', date: '2090-12-12', time: '12:30', timezone: 'UTC',
  }, owner.token);
  const postRoute = '/api/posts/' + post.id;
  const manifest = postRoute + '/carousel-references';
  const preflight = await call(204, 'OPTIONS', manifest, undefined, undefined, {
    Origin: site, 'Access-Control-Request-Method': 'PUT',
  });
  assert.equal(preflight.headers.get('access-control-allow-origin'), site);
  const art = await Promise.all(['#9146ff','#fb840b'].map(background =>
    sharp({ create: { width: 48, height: 36, channels: 3, background } }).png().toBuffer()));
  const items = art.map((bytes, i) => ({
    id: 'slide' + (i+1), kind: 'image', name: 'slide' + (i+1) + '.png',
    original: { content_type: 'image/png', data_base64: bytes.toString('base64') },
  })).reverse();
  const uploaded = await json(200, 'PUT', manifest, { version: 1, revision: 0, items }, owner.token);
  assert.equal(uploaded.revision, 1);
  assert.deepEqual(uploaded.items.map(s => s.id), ['slide2','slide1']);
  await stop();

  // A consistent snapshot into a different path; never restore over an active database.
  const { snapshot } = require('./snapshot-sqlite.cjs');
  const backup = snapshot(originalDb, restoredDb);
  assert.ok(backup.version > 0 && backup.bytes > 0);

  async function verify(dbPath) {
    await boot(dbPath);
    const member = await json(200, 'POST', '/api/auth/login', { email: viewer.user.email, password: pass });
    assert.deepEqual(await json(200, 'GET', manifest, undefined, member.token), uploaded);
    await call(403, 'PUT', manifest, { version: 1, revision: 1, items: [] }, member.token);
    await call(404, 'GET', manifest, undefined, outsider.token);
    for (const [id, bytes] of [['slide2', art[1]], ['slide1', art[0]]]) {
      const endpoint = manifest + '/' + id + '/original';
      const download = await call(200, 'GET', endpoint, undefined, member.token, { Origin: site });
      assert.equal(download.headers.get('content-type'), 'image/png');
      assert.equal(download.headers.get('cache-control'), 'private, no-store');
      assert.equal(download.headers.get('access-control-allow-origin'), site);
      assert.deepEqual(Buffer.from(await download.arrayBuffer()), bytes);
      await call(401, 'GET', endpoint);
    }
    const gate = await json(409, 'PUT', postRoute, { status: 'ready' }, owner.token);
    assert.match(gate.error, /saved carousel slides/i);
    const posts = await json(200, 'GET', '/api/posts', undefined, owner.token);
    assert.equal(posts.posts.find(p => p.id === post.id).status, 'draft');
    await stop();
  }
  await verify(originalDb);
  await verify(restoredDb);
  console.log('Release smoke passed: production entry point, same-disk restart, SQLite restore, exact slide bytes and order, CORS and team access. No deployed host or provider tested.');
}

run().catch(error => { console.error(error); process.exitCode = 1; })
  .finally(async () => {
    try { await stop(); }
    finally { rmSync(sandbox, { recursive: true, force: true, maxRetries: 4, retryDelay: 100 }); }
  }).catch(error => { console.error(error); process.exitCode = 1; });
