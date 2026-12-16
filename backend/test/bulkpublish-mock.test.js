// BulkPublish mock MCP: poora publish flow asal contract par test.
// Contract docs se confirm hai (bulkpublish.com/integrations/mcp-server,
// @bulkpublish/mcp-server README, schedule-post skill): list_channels se
// channelId, create_post {content, channels:[{channelId,platform}],
// status:'draft', timezone, mediaFileIds, platformSpecific._firstComment},
// phir publish_post {postId}. Asal account wala test Issue 70 par hai;
// ye mock sirf hamari taraf ka flow/contract pakarta hai.
const { test } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const { openDb } = require('../src/db');
const { publishPost, publishGuard, runOnce, karachiToday,
  bulkpublishPlatform } = require('../src/scheduler');

process.env.OMNI_QUIET_LOG = '1';
const KEY = 'bp_mock_key_123';

const rpc = (id, result) => JSON.stringify({ jsonrpc: '2.0', id, result });
const toolJson = (id, obj) => rpc(id, {
  content: [{ type: 'text', text: JSON.stringify(obj) }],
});
const CHANNELS = [
  { channelId: 11, platform: 'instagram', handle: '@pixel_2tech' },
  { channelId: 12, platform: 'instagram', handle: '@asadf_creations' },
  { channelId: 21, platform: 'facebook', handle: 'Pixel2Tech' },
];

// Mock MCP server: handlers tool naam par, har request record hoti hai.
// Handler string (raw body), {status, body} ya function de sakta hai.
async function mockMcp(handlers) {
  const requests = [];
  const srv = http.createServer((req, res) => {
    let buf = '';
    req.on('data', (c) => { buf += c; });
    req.on('end', async () => {
      let body = null;
      try { body = JSON.parse(buf); } catch { /* kharab body */ }
      requests.push({ headers: req.headers, body });
      const name = body && body.params && body.params.name;
      const h = handlers[name];
      const out = typeof h === 'function' ? await h(body) : h;
      if (out && out.delay) await new Promise((r) => setTimeout(r, out.delay));
      if (res.destroyed) return;
      const status = (out && out.status) || 200;
      const text = typeof out === 'string' ? out
        : (out && out.body) || rpc(body && body.id, { ok: true });
      res.writeHead(status, { 'Content-Type': (out && out.ctype) || 'application/json' });
      res.end(text);
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return {
    requests,
    env: { BULKPUBLISH_API_KEY: KEY,
      BULKPUBLISH_API_URL: `http://127.0.0.1:${srv.address().port}/mcp` },
    close: () => new Promise((r) => { srv.closeAllConnections(); srv.close(r); }),
    tools: () => requests.map((q) => q.body.params.name),
    argsOf: (name) => requests.find((q) => q.body.params.name === name).body.params.arguments,
  };
}
const happyHandlers = (over = {}) => ({
  list_channels: (b) => toolJson(b.id, CHANNELS),
  upload_media: (b) => toolJson(b.id, { id: 777 }),
  create_post: (b) => toolJson(b.id, { id: 555, status: 'draft', approvalStatus: 'none' }),
  publish_post: (b) => toolJson(b.id, { id: 555, status: 'published' }),
  ...over,
});
const duePost = (over = {}) => ({
  id: 1, user_id: 1, platform: 'Instagram', account: '@pixel_2tech',
  text: 'Assalam o alaikum', comment: '#pixel2tech', media: '',
  date: '2020-01-01', time: '09:00', timezone: 'Asia/Karachi',
  post_type: 'post', variants: '{}', ...over,
});

test('BulkPublish mock: poora success flow, asal contract args ke saath', async () => {
  const m = await mockMcp(happyHandlers());
  try {
    const out = await publishPost(duePost({ post_type: 'reel', media: 'https://example.com/reel.mp4' }), m.env,
      { connection: { handle: '@pixel_2tech', external_account_id: '' } });
    assert.strictEqual(out.state, 'published', JSON.stringify(out));
    assert.strictEqual(out.provider_post_id, '555');
    assert.deepStrictEqual(m.tools(), ['list_channels', 'upload_media', 'create_post', 'publish_post']);
    // Headers: Bearer key + Streamable HTTP Accept
    assert.strictEqual(m.requests[0].headers.authorization, `Bearer ${KEY}`);
    assert.match(m.requests[0].headers.accept, /text\/event-stream/);
    assert.strictEqual(m.requests[0].body.method, 'tools/call');
    const args = m.argsOf('create_post');
    assert.strictEqual(args.content, 'Assalam o alaikum');
    // Handle match se sahi channel (11), doosra IG account (12) nahi
    assert.deepStrictEqual(args.channels, [{ channelId: 11, platform: 'instagram' }]);
    assert.strictEqual(args.status, 'draft');
    assert.strictEqual(args.timezone, 'Asia/Karachi');
    assert.deepStrictEqual(args.platformSpecific, { _firstComment: '#pixel2tech' });
    assert.strictEqual(args.postFormat, 'reel');
    assert.deepStrictEqual(args.postTypeOverrides, { instagram: 'reel' });
    // Purane andaza field bilkul nahi jatay
    for (const old of ['text', 'account', 'external_account_id', 'post_type',
      'first_comment', 'media', 'scheduled_at', 'scheduledAt',
      'publish_immediately', 'idempotency_key', 'platform']) {
      assert.strictEqual(args[old], undefined, `purana field ${old} nahi jana chahiye`);
    }
    assert.deepStrictEqual(m.argsOf('publish_post'), { postId: 555 });
  } finally { await m.close(); }
});

test('BulkPublish mock: media pehle upload, phir mediaFileIds', async () => {
  const m = await mockMcp(happyHandlers());
  try {
    const out = await publishPost(
      duePost({ post_type: 'reel', media: 'https://example.com/reel.mp4', comment: '' }), m.env, {});
    assert.strictEqual(out.state, 'published', JSON.stringify(out));
    assert.deepStrictEqual(m.tools(),
      ['list_channels', 'upload_media', 'create_post', 'publish_post']);
    assert.deepStrictEqual(m.argsOf('upload_media'), { url: 'https://example.com/reel.mp4' });
    assert.deepStrictEqual(m.argsOf('create_post').mediaFileIds, [777]);
    assert.strictEqual(m.argsOf('create_post').platformSpecific, undefined);
  } finally { await m.close(); }
});

test('BulkPublish mock: media URL na ho ya upload fail ho to text-only publish nahi', async () => {
  const m = await mockMcp(happyHandlers({
    upload_media: (b) => rpc(b.id, { isError: true, content: [{ type: 'text', text: 'media reject' }] }),
  }));
  try {
    const bad = await publishPost(duePost({ media: 'local-file.jpg' }), m.env, {});
    assert.strictEqual(bad.state, 'failed');
    assert.ok(!m.tools().includes('create_post'), 'kharab media par create nahi');
    const rej = await publishPost(duePost({ media: 'https://example.com/x.jpg' }), m.env, {});
    assert.strictEqual(rej.state, 'failed');
    assert.match(rej.detail, /media reject/);
    assert.ok(!m.tools().includes('create_post'), 'upload fail par create nahi');
  } finally { await m.close(); }
});

test('BulkPublish mock: JSON-RPC error, isError, khali jawab, HTTP error', async () => {
  const cases = [
    ['rpc error create par', happyHandlers({
      create_post: (b) => JSON.stringify({ jsonrpc: '2.0', id: b.id,
        error: { code: -32602, message: 'channels required' } }) }), /channels required/],
    ['isError publish par', happyHandlers({
      publish_post: (b) => rpc(b.id, { isError: true,
        content: [{ type: 'text', text: 'limit khatam' }] }) }), /limit khatam/],
    ['khali jawab list par', happyHandlers({ list_channels: '' }), /empty response/],
    ['samajh na anay wala jawab', happyHandlers({ list_channels: 'not json at all' }), /Could not read/],
    ['HTTP 401', happyHandlers({ list_channels: { status: 401, body: 'unauthorized' } }), /401/],
    ['HTTP 500 publish par', happyHandlers({
      publish_post: { status: 500, body: 'server gaya' } }), /500/],
  ];
  for (const [name, handlers, re] of cases) {
    const m = await mockMcp(handlers);
    try {
      const out = await publishPost(duePost(), m.env, {});
      assert.strictEqual(out.state, 'failed', name);
      assert.match(out.detail, re, name);
      assert.ok(!out.detail.includes(KEY), `${name}: key detail mein nahi`);
    } finally { await m.close(); }
  }
});

test('BulkPublish mock: ghalat status published nahi mana jata', async () => {
  for (const status of ['scheduled', 'processing', 'partial', 'failed',
    'draft', 'publishing', 'awaiting_review']) {
    const m = await mockMcp(happyHandlers({
      publish_post: (b) => toolJson(b.id, { id: 555, status }),
    }));
    try {
      const out = await publishPost(duePost(), m.env, {});
      assert.strictEqual(out.state, 'failed', status);
      assert.match(out.detail, /provider_post_id: 555/, `${status}: provider id detail mein`);
    } finally { await m.close(); }
  }
  // approval pending: publish_post call hi nahi hoti
  const m = await mockMcp(happyHandlers({
    create_post: (b) => toolJson(b.id, { id: 556, status: 'scheduled', approvalStatus: 'pending' }),
  }));
  try {
    const out = await publishPost(duePost(), m.env, {});
    assert.strictEqual(out.state, 'failed');
    assert.match(out.detail, /approval/);
    assert.ok(!m.tools().includes('publish_post'));
  } finally { await m.close(); }
  // create se id na mile to publish nahi
  const m2 = await mockMcp(happyHandlers({
    create_post: (b) => toolJson(b.id, { status: 'draft' }),
  }));
  try {
    const out = await publishPost(duePost(), m2.env, {});
    assert.strictEqual(out.state, 'failed');
    assert.ok(!m2.tools().includes('publish_post'));
  } finally { await m2.close(); }
});

test('BulkPublish mock: timeout aur bara jawab', async () => {
  const slow = await mockMcp(happyHandlers({
    list_channels: { delay: 600, body: toolJson(1, CHANNELS) },
  }));
  try {
    const out = await publishPost(duePost(),
      { ...slow.env, BULKPUBLISH_TIMEOUT_MS: '100' }, {});
    assert.strictEqual(out.state, 'failed');
    assert.match(out.detail, /timeout/);
  } finally { await slow.close(); }
  const big = await mockMcp(happyHandlers({
    list_channels: 'x'.repeat(1100000),
  }));
  try {
    const out = await publishPost(duePost(), big.env, {});
    assert.strictEqual(out.state, 'failed');
    assert.match(out.detail, /too large/);
  } finally { await big.close(); }
});

test('BulkPublish mock: http URL reject, key nahi jati; SSE jawab chalta hai', async () => {
  const out = await publishPost(duePost(),
    { BULKPUBLISH_API_KEY: KEY, BULKPUBLISH_API_URL: 'http://example.com/mcp' }, {});
  assert.strictEqual(out.state, 'failed');
  assert.match(out.detail, /https/);
  const sse = (obj) => (b) => ({
    ctype: 'text/event-stream',
    body: `event: message\ndata: ${toolJson(b.id, obj)}\n\n`,
  });
  const m = await mockMcp({
    list_channels: sse(CHANNELS),
    create_post: sse({ id: 555, status: 'draft' }),
    publish_post: sse({ id: 555, status: 'published' }),
  });
  try {
    const ok = await publishPost(duePost(), m.env, {});
    assert.strictEqual(ok.state, 'published', JSON.stringify(ok));
  } finally { await m.close(); }
});

test('BulkPublish mock: channel match — ghalat account par kabhi nahi', async () => {
  const m = await mockMcp(happyHandlers());
  try {
    // Chuna hua handle BulkPublish mein hai hi nahi
    const miss = await publishPost(duePost({ account: '@koi_aur' }), m.env, {});
    assert.strictEqual(miss.state, 'failed');
    assert.ok(!m.tools().includes('create_post'));
    // Numeric external_account_id channelId se match
    const byId = await publishPost(duePost({ account: '' }), m.env,
      { connection: { handle: '', external_account_id: '12' } });
    assert.strictEqual(byId.state, 'published', JSON.stringify(byId));
    assert.deepStrictEqual(m.argsOf('create_post').channels,
      [{ channelId: 12, platform: 'instagram' }]);
  } finally { await m.close(); }
  // Platform ka channel hi nahi
  const m2 = await mockMcp(happyHandlers({
    list_channels: (b) => toolJson(b.id, [{ channelId: 21, platform: 'facebook' }]),
  }));
  try {
    const out = await publishPost(duePost(), m2.env, {});
    assert.strictEqual(out.state, 'failed');
    assert.match(out.detail, /No BulkPublish channel found/);
  } finally { await m2.close(); }
});

test('BulkPublish mock: single channel without exact identity never reaches submission', async () => {
  for (const [channel, account] of [
    [{ channelId: 11, platform: 'instagram' }, '@selected'],
    [{ channelId: 11, platform: 'instagram', displayName: '@other' }, '@selected'],
    [{ channelId: 11, platform: 'instagram', handle: '@other', displayName: '@selected' }, '@selected'],
    [{ channelId: 11, platform: 'instagram', handle: '@other' }, ''],
  ]) {
    const m = await mockMcp(happyHandlers({ list_channels: b => toolJson(b.id, [channel]) }));
    try {
      const out = await publishPost(duePost({ account }), m.env, {});
      assert.strictEqual(out.state, 'failed');
      assert.match(out.detail, /No post was sent/);
      assert.deepStrictEqual(m.tools(), ['list_channels']);
    } finally { await m.close(); }
  }
});

test('BulkPublish mock: mustaqbil post aur unsupported platform copy-paste, koi call nahi', async () => {
  const m = await mockMcp(happyHandlers());
  try {
    const future = await publishPost(
      duePost({ date: '2999-01-01' }), m.env, {});
    assert.strictEqual(future.state, 'copy_paste');
    for (const platform of ['Facebook Group', 'WhatsApp Business', 'Reddit']) {
      const out = await publishPost(duePost({ platform }), m.env, {});
      assert.strictEqual(out.state, 'copy_paste', platform);
      if (platform === 'WhatsApp Business') assert.match(out.detail, /No feed post was sent/);
    }
    assert.strictEqual(m.requests.length, 0, 'provider ko koi call nahi gayi');
  } finally { await m.close(); }
});

test('BulkPublish platform mapping docs wali keys par hai', () => {
  assert.strictEqual(bulkpublishPlatform('Instagram'), 'instagram');
  assert.strictEqual(bulkpublishPlatform('Facebook Page'), 'facebook');
  assert.strictEqual(bulkpublishPlatform('LinkedIn Page'), 'linkedin');
  assert.strictEqual(bulkpublishPlatform('X (Twitter)'), 'x');
  assert.strictEqual(bulkpublishPlatform('Google Business Profile'), 'gmb');
  assert.strictEqual(bulkpublishPlatform('Telegram Channel'), 'telegram');
  assert.strictEqual(bulkpublishPlatform('Facebook Group'), null);
  assert.strictEqual(bulkpublishPlatform('Reddit'), null);
});

function guardDb() {
  const db = openDb(':memory:');
  db.prepare("INSERT INTO users (id,email,password_hash,name) VALUES (1,'o@x.com','x','O'),(2,'d@x.com','x','D')").run();
  db.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'Team',1)").run();
  return db;
}

test('BulkPublish guard: owner aur connection dono lazmi', () => {
  const db = guardDb();
  const post = { id: 1, user_id: 1, workspace_id: 1, platform: 'Instagram', account: '@pixel_2tech' };
  const env = { BULKPUBLISH_API_KEY: KEY, BULKPUBLISH_OWNER_USER_ID: '1' };
  assert.strictEqual(publishGuard(db, post, { BULKPUBLISH_API_KEY: KEY }).ok, false, 'owner set nahi');
  assert.strictEqual(publishGuard(db, post, { ...env, BULKPUBLISH_OWNER_USER_ID: '2' }).ok, false, 'ghalat owner');
  assert.strictEqual(publishGuard(db, post, env).ok, false, 'connection nahi hai');
  db.prepare(`INSERT INTO social_connections (workspace_id,connected_by,provider,platform,handle,status)
    VALUES (1,1,'bulkpublish','Instagram','@pixel_2tech','disconnected')`).run();
  assert.strictEqual(publishGuard(db, post, env).ok, false, 'disconnected connection');
  db.prepare("UPDATE social_connections SET status = 'connected'").run();
  assert.strictEqual(publishGuard(db, post, env).ok, true, 'connected owner account');
  assert.strictEqual(publishGuard(db, { ...post, account: '@koi_aur' }, env).ok, false, 'chuna account connected nahi');
  assert.strictEqual(publishGuard(db, { ...post, platform: 'Reddit' }, env).ok, false, 'unsupported platform');
  // Doosray user ki personal post owner ki key se nahi jati
  assert.strictEqual(publishGuard(db,
    { id: 2, user_id: 2, workspace_id: null, platform: 'Instagram', account: '@pixel_2tech' },
    env).ok, false, 'doosray user ki post');
  db.close();
});

test('BulkPublish mock: runOnce end-to-end — published par posted, fail par ready rehti hai', async () => {
  const db = guardDb();
  db.prepare(`INSERT INTO social_connections (workspace_id,connected_by,provider,platform,handle,status)
    VALUES (1,1,'bulkpublish','Instagram','@pixel_2tech','connected')`).run();
  const ins = db.prepare(`INSERT INTO posts (user_id,workspace_id,platform,account,text,date,time,status)
    VALUES (1,1,'Instagram','@pixel_2tech',?,?, '00:01','ready')`);
  const okId = Number(ins.run('mock wali post', karachiToday()).lastInsertRowid);
  const m = await mockMcp(happyHandlers());
  try {
    const env = { ...m.env, BULKPUBLISH_OWNER_USER_ID: '1' };
    const results = await runOnce(db, env);
    assert.strictEqual(results[0].state, 'published', JSON.stringify(results));
    assert.strictEqual(db.prepare('SELECT status FROM posts WHERE id = ?').get(okId).status, 'posted');
    const q = db.prepare('SELECT state, detail FROM publish_queue WHERE post_id = ?').get(okId);
    assert.strictEqual(q.state, 'published');
    assert.match(q.detail, /provider_post_id: 555/);
  } finally { await m.close(); }
  const failId = Number(ins.run('fail wali post', karachiToday()).lastInsertRowid);
  const m2 = await mockMcp(happyHandlers({
    publish_post: (b) => rpc(b.id, { isError: true, content: [{ type: 'text', text: 'platform down' }] }),
  }));
  try {
    const results = await runOnce(db, { ...m2.env, BULKPUBLISH_OWNER_USER_ID: '1' });
    assert.strictEqual(results[0].state, 'failed', JSON.stringify(results));
    assert.strictEqual(db.prepare('SELECT status FROM posts WHERE id = ?').get(failId).status, 'ready');
  } finally { await m2.close(); db.close(); }
});

test('BulkPublish mock: chhoti key jawab ke lafz kharab nahi karti', async () => {
  // Key 'k' ho to har 'k' redact karne se tiktok/facebook channel
  // pehchanay nahi jatay thay; asal bp_ key lambi hoti hai
  const m = await mockMcp(happyHandlers({
    list_channels: (b) => toolJson(b.id, [
      { channelId: 31, platform: 'tiktok', handle: '@pixel_2tech' }]),
  }));
  try {
    const out = await publishPost(duePost({ platform: 'TikTok' }),
      { ...m.env, BULKPUBLISH_API_KEY: 'k' }, {});
    assert.strictEqual(out.state, 'published', JSON.stringify(out));
  } finally { await m.close(); }
});
