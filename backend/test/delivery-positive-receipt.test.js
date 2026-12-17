'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');
const { loadKey, encryptToken } = require('../src/crypto-box');
const { runOnce, VERIFY_DELIVERY_PREFIX } = require('../src/scheduler');

async function fixture(t, answer) {
  const db = openDb(':memory:');
  const secret = 'strictly-local-delivery-receipt-fixture';
  const tokenKey = loadKey(randomBytes(32).toString('hex'), secret);
  db.exec("INSERT INTO users(id,email,password_hash) VALUES(1,'queue-fixture@example.invalid','fixture'),(2,'outsider@example.invalid','fixture');"
    + "INSERT INTO workspaces(id,name,owner_id) VALUES(1,'Synthetic recovery',1);"
    + "INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES(1,1,'queue-fixture@example.invalid','owner','active');");
  const config = { botToken: '123456789:fixture_only_channel_token_12345', chatId: '@queue_fixture' };
  db.prepare("INSERT INTO social_connections(workspace_id,connected_by,provider,platform,handle,status,access_token_enc,external_account_id) VALUES(1,1,'direct','Telegram Channel','@queue_fixture','connected',?,?)")
    .run(encryptToken(JSON.stringify(config), tokenKey), '7');
  const calls = [];
  let inFlightReceipt;
  const upstream = async (raw, init) => {
    assert.equal(new URL(raw).hostname, 'api.telegram.org');
    assert.equal(new URL(raw).pathname.endsWith('/sendMessage'), true);
    assert.equal(init.method, 'POST');
    calls.push(JSON.parse(init.body).text);
    // Node 22.13 lacks db.isTransaction. SQLite rejects nested BEGIN, so
    // this empty transaction can only run after the scheduler leaves its own.
    db.exec('BEGIN; ROLLBACK;');
    inFlightReceipt = db.prepare("SELECT q.id, q.detail, r.revision_sha256 FROM publish_queue q LEFT JOIN publish_delivery_receipts r ON r.queue_id = q.id WHERE q.state = 'queued'").get();
    if (answer) return answer(JSON.parse(init.body));
    throw Object.assign(Error('Synthetic timeout after provider handoff'), { name: 'TimeoutError' });
  };
  const app = createApp(db, { jwtSecret: secret, fetchImpl: upstream });
  const server = await new Promise(resolve => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  t.after(async () => { await new Promise(done => server.close(done)); db.close(); });
  const base = 'http://127.0.0.1:' + server.address().port;
  const http = (method, url, body, user = 1) => fetch(base + url, {
    method, headers: { Authorization: 'Bearer ' + signToken({ sub:user }, secret), 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const now = new Date();
  const due = new Date(now.getTime() - 5*60000).toISOString();
  const tick = () => runOnce(db, {}, now, { tokenKey, fetchImpl: upstream,
    lookupImpl: async () => [{ address: '149.154.167.220', family: 4 }], processPlugs: false,
    processAutomations: false, processWorkflows: false, pollRss: false, processDigests: false,
  });
  const post = id => db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
  const held = id => db.prepare('SELECT * FROM publish_queue WHERE post_id = ? ORDER BY id DESC LIMIT 1').get(id);
  const make = async (text, fields={}) => {
    const res = await http('POST', '/api/posts', {
      platform:'Telegram Channel', account:'@queue_fixture', text, status:'ready',
      date:due.slice(0,10), time:due.slice(11,16), timezone:'UTC', ...fields,
    });
    assert.equal(res.status, 201, await res.clone().text());
    return (await res.json()).id;
  };
  const attempt = async text => {
    const id = await make(text);
    const result = await tick();
    assert.equal(result.find(row => row.postId === id)?.state, 'failed', JSON.stringify(result));
    assert.match(held(id).detail, /^delivery-verification-required:/);
    assert.ok(inFlightReceipt, 'expected a committed queue row at provider handoff');
    assert.equal(inFlightReceipt.id, held(id).id);
    assert.ok(inFlightReceipt.detail.startsWith(VERIFY_DELIVERY_PREFIX));
    assert.match(inFlightReceipt.revision_sha256, /^[a-f0-9]{64}$/);
    return id;
  };
  const confirm = (id, fields={}, user=1) => http('POST', '/api/queue/'+id+'/resolve-hold', {
    resolution:'confirmed_published', note:'Fixture saw the submitted post', ...fields,
  }, user);
  return { db, calls, http, tick, post, held, make, attempt, confirm };
}

test('positive receipt is committed before handoff, stays private and settles only its unchanged revision', async t => {
  const f = await fixture(t);
  const id = await f.attempt('Original fictional caption');
  const row = f.held(id);
  const tokenBefore = f.db.prepare('SELECT sync_version FROM users WHERE id=1').get().sync_version;
  const queue = await f.http('GET', '/api/queue?post_id='+id).then(r => r.json());
  assert.equal(queue.queue[0].can_resolve_hold, true);
  assert.equal(queue.queue[0].can_confirm_published, true);
  assert.equal(Object.hasOwn(queue.queue[0], 'revision_sha256'), false);
  const general = await f.http('GET', '/api/queue').then(r => r.json());
  assert.equal(Object.hasOwn(general.queue[0], 'can_confirm_published'), false);
  const unauthorized = await f.http('GET', '/api/queue?post_id='+id, undefined, 2).then(r => r.json());
  assert.deepEqual(unauthorized.queue, []);
  const exported = await f.http('GET', '/api/auth/export').then(r => r.json());
  assert.equal(Object.hasOwn(exported.publish_queue[0], 'revision_sha256'), false);
  assert.equal((await f.confirm(id,{expected_hold_id:row.id},2)).status,404);
  const response = await f.confirm(id,{expected_hold_id:row.id});
  assert.equal(response.status, 200, await response.clone().text());
  assert.equal((await response.json()).post_status, 'posted');
  assert.equal(f.post(id).status, 'posted');
  assert.equal(f.held(id).state, 'published');
  assert.ok(f.db.prepare('SELECT sync_version FROM users WHERE id=1').get().sync_version > tokenBefore);
  assert.deepEqual(await f.tick(), []);
  assert.deepEqual(f.calls,['Original fictional caption'], 'confirmation must not send again');
});

test('edited Ready revision cannot be marked Posted even with its original update timestamp', async t => {
  const f = await fixture(t);
  const id = await f.attempt('Old submitted fictional caption');
  const originalVersion = f.post(id).updated_at;
  const row = f.held(id);
  const changed = await f.http('PUT','/api/posts/'+id,{text:'New unsent fictional caption'});
  assert.equal(changed.status,200,await changed.clone().text());
  if (f.post(id).updated_at !== originalVersion) {
    f.db.prepare('UPDATE posts SET updated_at = ? WHERE id = ?').run(originalVersion,id);
  }
  assert.equal(f.post(id).updated_at,originalVersion);
  const queue = await f.http('GET', '/api/queue?post_id='+id).then(r => r.json());
  assert.equal(queue.queue[0].can_confirm_published,false);
  const response = await f.confirm(id,{expected_hold_id:row.id});
  assert.equal(response.status,409,await response.clone().text());
  assert.equal((await response.json()).code,'DELIVERY_REVISION_CHANGED');
  assert.equal(f.post(id).status,'ready');
  assert.equal(f.post(id).text,'New unsent fictional caption');
  assert.equal(f.held(id).detail,row.detail);
  assert.equal((await f.http('POST','/api/queue/'+id+'/retry',{})).status,409);
  assert.deepEqual(await f.tick(),[]);
  assert.deepEqual(f.calls,['Old submitted fictional caption']);
});

test('older or ambiguous attempts remain held without invented positive receipts', async t => {
  const f = await fixture(t);
  const id = await f.attempt('One fictional submitted revision');
  const insertLegacy = f.db.prepare("INSERT INTO publish_queue (user_id,post_id,due_at,state,detail) VALUES(1,?,?,'failed',?)");
  const sibling = insertLegacy.run(id,f.held(id).due_at,VERIFY_DELIVERY_PREFIX+' Old attempt without receipt').lastInsertRowid;
  const ambiguous = await f.confirm(id);
  assert.equal(ambiguous.status,409);
  assert.equal((await ambiguous.json()).code,'DELIVERY_HOLD_CHANGED');
  const ambiguousQueue = await f.http('GET', '/api/queue?post_id='+id).then(r => r.json());
  assert.equal(ambiguousQueue.queue.length,2);
  assert.ok(ambiguousQueue.queue.every(attempt => attempt.can_confirm_published === false));
  assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM publish_queue WHERE post_id=? AND state=\'failed\'').get(id).n,2);
  const legacyId = await f.make('Legacy hold without recorded receipt');
  const legacy = insertLegacy.run(legacyId,f.held(id).due_at,VERIFY_DELIVERY_PREFIX+' Old delivery').lastInsertRowid;
  const old = await f.confirm(legacyId,{expected_hold_id:Number(legacy)});
  assert.equal(old.status,409);
  assert.equal((await old.json()).code,'DELIVERY_RECEIPT_UNAVAILABLE');
  const legacyQueue = await f.http('GET', '/api/queue?post_id='+legacyId).then(r => r.json());
  assert.equal(legacyQueue.queue[0].can_confirm_published,false);
  assert.equal(f.post(legacyId).status,'ready');
  assert.equal(f.held(legacyId).state,'failed');
  assert.deepEqual(await f.tick(),[]);
  assert.deepEqual(f.calls,['One fictional submitted revision']);
  assert.equal(f.held(id).id,Number(sibling));
});


test('exact review advertises operator confirmation only for a matching settled team hold and active manager', async t => {
  const f = await fixture(t);
  f.db.exec("INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES(1,2,'outsider@example.invalid','editor','active');");
  const id = await f.make('Exact team fictional caption',{workspace_id:1});
  const result = await f.tick();
  assert.equal(result.find(r=>r.postId===id)?.state,'failed');
  const held = f.held(id);
  const review = user => f.http('GET','/api/queue?post_id='+id,undefined,user).then(r=>r.json());
  assert.equal((await review(1)).queue[0].can_confirm_published,true);
  assert.equal((await review(2)).queue[0].can_confirm_published,false);
  f.db.exec("UPDATE workspace_members SET role='admin' WHERE user_id=2;");
  assert.equal((await review(2)).queue[0].can_confirm_published,true);
  const live = f.db.prepare("INSERT INTO publish_queue (user_id,post_id,due_at,state,detail) VALUES (1,?,?,'queued','Attempt in progress')").run(id,held.due_at);
  assert.equal((await review(2)).queue.find(q=>q.id===held.id).can_confirm_published,false);
  assert.equal((await f.confirm(id,{expected_hold_id:held.id},2)).status,409);
  f.db.prepare('DELETE FROM publish_queue WHERE id=?').run(live.lastInsertRowid);
  assert.equal((await review(2)).queue[0].can_confirm_published,true);
  assert.equal(f.post(id).status,'ready');
  assert.deepEqual(f.calls,['Exact team fictional caption']);
});

for (const change of [
  { name:'platform options', fields:{platform_meta:{disable_web_page_preview:true}} },
  { name:'alt texts', fields:{alt_texts:['Unsaved to provider caption']} },
  { name:'thread items', fields:{thread_items:['A changed follow-up that must not be queued from the prior revision']} },
]) {
  test('provider success never marks the revised '+change.name+' Posted', async t => {
    let id;
    const f = await fixture(t, async payload => {
      if (change.fields.platform_meta) assert.equal(payload.disable_web_page_preview, undefined);
      const edit = await f.http('PUT','/api/posts/'+id,change.fields);
      assert.equal(edit.status,200,await edit.clone().text());
      return Response.json({ok:true,result:{message_id:88112}});
    });
    id = await f.make('Caption from before the synthetic provider handoff');
    const results = await f.tick();
    assert.equal(results.find(result=>result.postId===id)?.state,'published');
    assert.equal(f.held(id).state,'published','historical provider outcome remains true');
    assert.match(f.held(id).detail,/An earlier revision was published/);
    assert.equal(f.post(id).status,'ready','edited content has no publish receipt');
    for (const field of Object.keys(change.fields)) {
      assert.deepEqual(JSON.parse(f.post(id)[field]),change.fields[field]);
    }
    assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM workflow_jobs').get().n,0);
    assert.deepEqual(f.calls,['Caption from before the synthetic provider handoff']);
  });
}

test('provider success still marks the exact unchanged receipt Posted', async t => {
  const f = await fixture(t,async () => Response.json({ok:true,result:{message_id:88113}}));
  const id = await f.make('Unchanged fictional caption');
  assert.equal((await f.tick()).find(result=>result.postId===id)?.state,'published');
  assert.equal(f.post(id).status,'posted');
  assert.doesNotMatch(f.held(id).detail,/earlier revision|not marked Posted/);
  assert.deepEqual(await f.tick(),[]);
  assert.deepEqual(f.calls,['Unchanged fictional caption']);
});

test('sort and reporting edits during success do not make an unchanged payload eligible twice', async t => {
  let id;
  const f = await fixture(t,async () => {
    const edit = await f.http('PUT','/api/posts/'+id,{sort_order:47,result_reach:123});
    assert.equal(edit.status,200,await edit.clone().text());
    return Response.json({ok:true,result:{message_id:88114}});
  });
  id = await f.make('Fictional report with matching delivered content');
  assert.equal((await f.tick()).find(result=>result.postId===id)?.state,'published');
  assert.equal(f.post(id).sort_order,47);
  assert.equal(f.post(id).result_reach,123);
  assert.equal(f.post(id).status,'posted');
  assert.deepEqual(await f.tick(),[]);
  assert.equal(f.calls.length,1);
});

test('Team reassignment during success does not make unchanged content eligible twice', async t => {
  let id;
  let memberId;
  const f = await fixture(t,async () => {
    const edit = await f.http('PUT','/api/posts/'+id,{assignee_member_id:memberId});
    assert.equal(edit.status,200,await edit.clone().text());
    return Response.json({ok:true,result:{message_id:88115}});
  });
  memberId = Number(f.db.prepare("INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES(1,2,'outsider@example.invalid','editor','active')").run().lastInsertRowid);
  id = await f.make('Fictional Team post with matching delivered content',{workspace_id:1});
  assert.equal((await f.tick()).find(result=>result.postId===id)?.state,'published');
  assert.equal(f.post(id).assignee_member_id,memberId);
  assert.equal(f.post(id).status,'posted');
  assert.deepEqual(await f.tick(),[]);
  assert.equal(f.calls.length,1);
});
