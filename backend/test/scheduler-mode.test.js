const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const { spawn } = require('node:child_process');
const { cpSync, existsSync, mkdtempSync, rmSync, symlinkSync } = require('node:fs');
const { createServer } = require('node:net');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { setTimeout: wait } = require('node:timers/promises');
const { openDb } = require('../src/db');
const { karachiToday } = require('../src/scheduler');

test('production entry point leaves an exact Ready post alone in API-only mode, then processes the same saved post in active mode', { timeout: 115000 }, async () => {
  const sandbox = mkdtempSync(path.join(tmpdir(), 'omni-scheduler-mode-'));
  const source = path.resolve(__dirname, '..');
  const database = path.join(sandbox, 'demo.sqlite');
  const password = randomBytes(18).toString('base64url');
  const jwt = randomBytes(32).toString('hex');
  const key = randomBytes(32).toString('hex');
  let child, done;
  async function start(mode) {
    const s = createServer().listen(0, '127.0.0.1');
    await once(s, 'listening');
    const port = s.address().port;
    await new Promise((resolve, reject) => s.close(e => e ? reject(e) : resolve()));
    const url = 'http://127.0.0.1:' + port;
    let output = '';
    child = spawn(process.execPath, ['src/server.js'], {
      cwd: sandbox,
      env: {
        NODE_ENV:'production', HOST:'127.0.0.1', PORT:String(port),
        DATABASE_PATH:database, JWT_SECRET:jwt, TOKEN_ENCRYPTION_KEY:key, OMNI_QUIET_LOG:'1',
        ...(mode == null ? {} : { OMNI_SCHEDULER_MODE:mode }),
        ...(process.platform==='win32' && process.env.SystemRoot ? {SystemRoot:process.env.SystemRoot} : {}),
      },
      stdio:['ignore','pipe','pipe'],
    });
    done = new Promise(resolve => {
      child.once('error', error => resolve({error}));
      child.once('close', (code, signal) => resolve(signal ? {code, signal} : {code}));
    });
    for (const pipe of [child.stdout,child.stderr]) pipe.on('data', data => { output = (output + data).slice(-2500); });
    const deadline = Date.now() + 28000;
    while (!output.includes(url) && child.exitCode===null && Date.now()<deadline) await wait(50);
    if (mode === 'incorrect') {
      assert.deepEqual(await done,{code:1});
      assert.match(output,/OMNI_SCHEDULER_MODE must be active or off/);
      return;
    }
    assert.ok(output.includes(url), output);
    return url;
  }
  async function stop() {
    if (!child) return;
    let timer;
    if (child.exitCode===null && !child.signalCode) child.kill('SIGTERM');
    const thisChild = child;
    try {
      const result = await Promise.race([done, new Promise(resolve => {
        timer=setTimeout(()=>{thisChild.kill('SIGKILL');resolve({code:null,signal:'SIGKILL'});},12000);
      })]);
      if (process.platform === 'win32') {
        assert.ok(result.code === 0 || result.signal === 'SIGTERM', JSON.stringify(result));
      } else {
        assert.equal(result.code,0);
      }
    } finally { clearTimeout(timer); child=undefined; }
  }
  async function getHealth(url) {
    const res = await fetch(url+'/health', {signal:AbortSignal.timeout(10000)});
    assert.equal(res.status,200);
    return (await res.json()).scheduler;
  }
  try {
    for (const dir of ['src','vendor']) cpSync(path.join(source,dir),path.join(sandbox,dir),{recursive:true});
    symlinkSync(path.join(source,'node_modules'),path.join(sandbox,'node_modules'),process.platform==='win32'?'junction':'dir');
    await start('incorrect');
    child = undefined;
    assert.equal(existsSync(database),false);
    const off = await start('off');
    const register=await fetch(off+'/api/auth/register',{
      method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(10000),
      body:JSON.stringify({name:'Demo owner',email:'owner@example.invalid',password}),
    });
    assert.equal(register.status,201);
    const db=openDb(database);
    const owner=db.prepare("SELECT id FROM users WHERE email='owner@example.invalid'").get();
    const insert=db.prepare("INSERT INTO posts(user_id,platform,account,text,date,time,status,timezone) VALUES(?,?,?,?,?,'00:00','ready','Asia/Karachi')");
    const id=Number(insert.run(owner.id,'Instagram','@fixture','Only a synthetic Ready draft',karachiToday()).lastInsertRowid);
    db.close();
    assert.deepEqual(await getHealth(off),{mode:'off',running:false,started_at:null,last_run_at:null,last_results:null,has_error:false});
    await stop();
    const afterOff=openDb(database);
    assert.equal(afterOff.prepare('SELECT status FROM posts WHERE id=?').get(id).status,'ready');
    assert.equal(afterOff.prepare('SELECT COUNT(*) n FROM publish_queue WHERE post_id=?').get(id).n,0);
    afterOff.close();

    const on=await start(undefined);
    const status=await getHealth(on);
    assert.equal(status.mode,'active');
    assert.ok(status.started_at);
    assert.ok(status.last_run_at);
    assert.equal(status.last_results.copy_paste,1);
    assert.equal(status.last_results.published,0);
    await stop();
    const afterOn=openDb(database);
    assert.equal(afterOn.prepare('SELECT status FROM posts WHERE id=?').get(id).status,'ready');
    assert.deepEqual(afterOn.prepare('SELECT state FROM publish_queue WHERE post_id=?').all(id).map(x=>x.state),['copy_paste']);
    afterOn.close();
  } finally {
    try { await stop(); } finally { rmSync(sandbox,{recursive:true,force:true}); }
  }
});
