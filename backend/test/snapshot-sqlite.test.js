const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const { test } = require('node:test');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { MIGRATIONS, openDb } = require('../src/db');

test('snapshot command preserves committed WAL data and refuses to replace an output', t => {
  const dir = fs.mkdtempSync(path.join(tmpdir(), 'omni-snapshot-test-'));
  const source = path.join(dir, 'owner.sqlite'), out = path.join(dir, 'safe copy.sqlite');
  let input;
  t.after(() => {
    try { input?.close(); } catch { /* already closed */ }
    fs.rmSync(dir, { recursive: true, force: true });
  });
  input = openDb(source);
  input.exec('PRAGMA wal_autocheckpoint=0');
  const user = input.prepare("INSERT INTO users(email,password_hash,name) VALUES('synthetic@example.invalid','dummy','Fixture')").run();
  const post = input.prepare("INSERT INTO posts(user_id,platform,text) VALUES (?,'YouTube',?)");
  post.run(user.lastInsertRowid, 'WAL committed description');
  input.exec('BEGIN');
  post.run(user.lastInsertRowid, 'Not yet committed');
  assert.ok(fs.statSync(source+'-wal').size>0);
  const cli = path.resolve(__dirname, '../scripts/snapshot-sqlite.cjs');
  const run = (src, dest) => spawnSync(process.execPath, [cli,'--source',src,'--out',dest], {encoding:'utf8',timeout:12000});
  const first = run(source, out);
  assert.equal(first.status,0,first.stderr);
  assert.match(first.stdout,new RegExp('schema '+MIGRATIONS.length));
  input.exec('ROLLBACK');
  const check = new DatabaseSync(out,{readOnly:true});
  try {
    assert.deepEqual(check.prepare('SELECT text FROM posts').all().map(r=>r.text),['WAL committed description']);
    assert.equal(check.prepare('PRAGMA user_version').get().user_version,MIGRATIONS.length);
  } finally { check.close(); }
  if (process.platform!=='win32') assert.equal(fs.statSync(out).mode&0o777,0o600);
  const old = fs.readFileSync(out);
  assert.equal(run(source,out).status,1);
  assert.deepEqual(fs.readFileSync(out),old);
  assert.equal(run(source,source).status,1);
  const bad = path.join(dir, 'bad.sqlite');
  const invalidDest = path.join(dir, 'no snapshot.sqlite');
  fs.writeFileSync(bad,'not sqlite');
  assert.equal(run(bad,invalidDest).status,1);
  assert.equal(fs.existsSync(invalidDest),false);
  const missing = path.join(dir,'missing.db');
  assert.equal(run(missing,invalidDest).status,1);
  assert.equal(fs.existsSync(missing),false);
  if(process.platform!=='win32'){
    const link=path.join(dir,'a symlink.sqlite');
    fs.symlinkSync(invalidDest,link);
    assert.equal(run(source,link).status,1);
    assert.equal(fs.existsSync(invalidDest),false);
  }
  assert.ok(fs.readdirSync(dir).every(name=>!name.startsWith('.omni-snapshot-')));
});
