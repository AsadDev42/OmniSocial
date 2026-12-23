#!/usr/bin/env node
// Emulate this Dockerfile's runtime-stage COPY layout, then exercise the actual
// production server. This test requires installed backend dependencies, not Docker.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const {randomBytes} = require('node:crypto');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {setTimeout: delay} = require('node:timers/promises');

const root = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-docker-hosted-'));
let server;
let logs = '';

async function main() {
  const runtime = fs.readFileSync(path.join(root, 'Dockerfile'), 'utf8').split(/^FROM .* AS runtime$/m)[1];
  assert.ok(runtime, 'named Docker runtime stage is required');
  for (const line of runtime.match(/^COPY .*$/gm) ?? []) {
    const sources = line.split(/\s+/).slice(1), target = sources.pop();
    if (sources[0].startsWith('--from=')) {
      assert.deepEqual(sources, ['--from=deps', '/app/backend/node_modules']);
      assert.equal(target, './backend/node_modules');
      fs.mkdirSync(path.join(temp, 'backend'), {recursive: true});
      fs.symlinkSync(path.join(root, 'backend/node_modules'), path.join(temp, 'backend/node_modules'), 'junction');
      continue;
    }
    for (const pattern of sources) {
      const files = fs.globSync(pattern, {cwd: root});
      assert.ok(files.length, 'empty Docker COPY input: '+pattern);
      for (const file of files) {
        const source = path.join(root, file);
        const dest = path.join(temp, target, fs.statSync(source).isDirectory() ? '' : path.basename(file));
        fs.cpSync(source, dest, {recursive: true});
      }
    }
  }
  const ignore = fs.readFileSync(path.join(root, '.dockerignore'), 'utf8');
  for (const pattern of ['**/node_modules', '**/.env', '**/.env.*', '**/data', '**/*.sqlite', '**/*.db']) {
    assert.ok(ignore.split(/\r?\n/).includes(pattern), 'missing Docker context exclusion: '+pattern);
  }
  assert.ok(!fs.existsSync(path.join(temp,'backend/.env')));
  assert.ok(!fs.existsSync(path.join(temp,'backend/data')));
  const compose = fs.readFileSync(path.join(root,'docker-compose.yml'),'utf8');
  assert.match(compose,/^      OMNI_HOSTED_UI:/m);
  assert.match(compose,/^      ALLOW_REGISTRATION:/m);
  assert.ok(compose.includes('${OMNI_CONTAINER_NAME:-omnisocial}'));
  assert.ok(compose.includes('${OMNI_BIND_ADDRESS:-0.0.0.0}:${OMNI_PORT:-3000}:3000'));
  const socket = net.createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  const origin = 'http://127.0.0.1:'+port;
  const entry = JSON.parse(runtime.match(/^CMD (\[.*\])$/m)[1])[1];
  server = spawn(process.execPath, [entry], {
    cwd: temp, env: {PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT,
      NODE_ENV: 'production', NODE_USE_ENV_PROXY:'0', HOST:'127.0.0.1', PORT:String(port),
      DATABASE_PATH: path.join(temp,'fixture.sqlite'), OMNI_HOSTED_UI:'1', OMNI_SCHEDULER_MODE:'off',
      ALLOW_REGISTRATION:'0', OMNI_QUIET_LOG:'1', CORS_ORIGINS:origin,
      JWT_SECRET:randomBytes(32).toString('hex'), TOKEN_ENCRYPTION_KEY:randomBytes(32).toString('hex')
    }, stdio:['ignore','pipe','pipe']});
  for (const stream of [server.stdout,server.stderr]) stream.on('data', d => { logs += d; });
  let health;
  for (let i=0; i<80 && server.exitCode===null; i++) {
    try { health = await (await fetch(origin+'/health', {signal:AbortSignal.timeout(500)})).json(); break; }
    catch { await delay(100); }
  }
  assert.ok(health?.ok && health.db, 'packaged server did not start:\n'+logs);
  assert.equal(health.scheduler.mode,'off');
  const prefix = origin+'/OmniSocial/';
  const app = await fetch(prefix);
  assert.equal(app.status,200);
  assert.match(await app.text(), /<meta name="omni-hosted" content="hosted">/);
  assert.equal((await fetch(prefix+'website/')).status,200);
  const sw = await (await fetch(prefix+'sw.js')).text();
  for (const name of ['SHELL','WEBSITE_PROOF']) {
    const match = sw.match(new RegExp('const '+name+' = (\\[[^\\]]+\\])'));
    if (!match && name !== 'SHELL') continue; // the second list is optional, as in backend/src/hosted.js
    assert.ok(match, 'service worker list '+name);
    const files = JSON.parse(match[1].replace(/,\s*\]$/,']'));
    while (files.length) await Promise.all(files.splice(0,8).map(async f => {
      const res = await fetch(new URL(f,prefix));
      assert.equal(res.status,200,'packaged hosted asset '+f);
      assert.ok((await res.arrayBuffer()).byteLength,'empty packaged asset '+f);
    }));
  }
  const blocked = await fetch(origin+'/api/auth/register', {method:'POST',headers:{'content-type':'application/json'},body:'{}'});
  assert.equal(blocked.status,403);
  assert.equal((await blocked.json()).code,'registration_closed');
  console.log('Packaged runtime: production entry, API health, disabled scheduler/registration, planner, website, and every offline asset passed.');
}
main().catch(error => {console.error(error.message); process.exitCode = 1;}).finally(async () => {
  if (server?.exitCode===null && server?.signalCode===null) { const exited = once(server,'exit'); server.kill(); await exited; }
  fs.rmSync(temp, {recursive:true,force:true});
});
