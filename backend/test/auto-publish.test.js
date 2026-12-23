'use strict';

/* Posts of accounts connected by the platform's own login. The scheduler, the database, the login vault, the media
   storage and the API are the real ones. The platforms are fakes in this file: no address outside is ever called. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const sharp = require('sharp');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');
const { loadKey, encryptToken, decryptToken } = require('../src/crypto-box');
const { createMediaStorageDriver } = require('../src/media-storage');
const { runOnce, publishGuard, karachiNowString } = require('../src/scheduler');
const auto = require('../src/channels/auto-publish');
const { loadApp } = require('./app-sandbox');

const SECRET = randomBytes(32).toString('hex'), KEY = loadKey(null, SECRET), MIN = 60000, HOUR = 60 * MIN;
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...headers } });
const meta = (code, message, more = {}, status = 400) => json({ error: { message, code, ...more } }, status);
const SCOPES = {
  facebook: 'pages_manage_posts pages_read_engagement pages_manage_engagement', instagram: 'instagram_basic instagram_content_publish instagram_manage_comments',
  'instagram-standalone': 'instagram_business_basic instagram_business_content_publish', linkedin: 'w_member_social', 'linkedin-page': 'w_organization_social',
  youtube: 'https://www.googleapis.com/auth/youtube.upload', tiktok: 'video.publish', x: 'tweet.write tweet.read users.read media.write offline.access',
  threads: 'threads_basic threads_content_publish threads_manage_replies', pinterest: 'boards:read pins:read pins:write',
};
const NAMES = { facebook: 'Facebook Page', instagram: 'Instagram', 'instagram-standalone': 'Instagram', linkedin: 'LinkedIn Profile', 'linkedin-page': 'LinkedIn Page',
  youtube: 'YouTube', tiktok: 'TikTok', x: 'X (Twitter)', threads: 'Threads', pinterest: 'Pinterest' };

/* The fake platforms. on('POST', /part of the address/, answer): the newest rule wins. Every call is kept. */
function platforms() {
  const calls = [], rules = [];
  const on = (method, address, answer) => { rules.unshift({ method, address, answer }); };
  const fetchImpl = async (url, init = {}) => {
    const u = new URL(url), method = init.method || 'GET', body = init.body;
    const c = { method, url: u.origin + u.pathname, query: Object.fromEntries(u.searchParams), headers: init.headers || {}, body, at: `${method} ${u.hostname}${u.pathname}`,
      form: typeof body === 'string' && /urlencoded/.test((init.headers || {})['Content-Type'] || '') ? Object.fromEntries(new URLSearchParams(body)) : null,
      json: typeof body === 'string' && /json/.test((init.headers || {})['Content-Type'] || '') ? JSON.parse(body) : null };
    calls.push(c);
    const rule = rules.find((r) => r.method === method && r.address.test(u.hostname + u.pathname));
    if (!rule) throw Object.assign(new Error('No fake answer for ' + c.at), { code: 'ENOTFOUND' });
    const out = typeof rule.answer === 'function' ? await rule.answer(c) : rule.answer;
    if (out instanceof Error) throw out;
    return out instanceof Response ? out.clone() : json(out);
  };
  return { on, calls, fetchImpl, count: (method, re) => calls.filter((c) => c.method === method && re.test(c.url)).length };
}
const timeout = () => Object.assign(new Error('late'), { name: 'TimeoutError' });

async function world(t, { base = 'https://media.example.com' } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-auto-')), file = path.join(dir, 'a.db');
  const env = { JWT_SECRET: SECRET, ...(base ? { MEDIA_PUBLIC_BASE_URL: base } : {}) };
  for (const p of ['FACEBOOK', 'INSTAGRAM', 'INSTAGRAM_STANDALONE', 'LINKEDIN', 'YOUTUBE', 'TIKTOK', 'X', 'THREADS', 'PINTEREST']) Object.assign(env, { [`OMNI_OAUTH_${p}_CLIENT_ID`]: 'fake-app', [`OMNI_OAUTH_${p}_CLIENT_SECRET`]: 'fake-app-secret' });
  const storage = createMediaStorageDriver({ env, mediaDir: path.join(dir, 'media'), signingSecret: SECRET });
  const p = platforms(), servers = [];
  const w = { db: openDb(file), env, storage, ...p, now: Date.now() };
  t.after(() => { for (const s of servers) { s.closeAllConnections(); s.close(); } w.db.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  for (const n of ['owner', 'editor', 'stranger']) w.db.prepare("INSERT INTO users (email,password_hash) VALUES (?,'no-login')").run(n + '@example.invalid');
  w.db.exec(`INSERT INTO workspaces (name,owner_id) VALUES ('Team',1);
    INSERT INTO workspace_members (workspace_id,user_id,email,role,status) VALUES (1,1,'owner@example.invalid','owner','active'),(1,2,'editor@example.invalid','editor','active')`);
  w.connect = (provider, more = {}) => {
    const v = { external_account_id: '900', handle: 'studio', token_expires_at: null, scopes: SCOPES[provider], status: 'connected', refresh: 'refresh-token-1', token: 'login-token-1', connected_by: 1, ...more };
    return Number(w.db.prepare(`INSERT INTO social_connections (workspace_id,connected_by,platform,handle,status,external_account_id,provider,access_token_enc,refresh_token_enc,scopes,token_expires_at,connected_at)
      VALUES (1,?,?,?,?,?,?,?,?,?,?,?)`).run(v.connected_by, NAMES[provider], v.handle, v.status, v.external_account_id, provider, encryptToken(v.token, KEY), v.refresh ? encryptToken(v.refresh, KEY) : null, v.scopes, v.token_expires_at, v.connected_at || '2026-01-01 00:00:00').lastInsertRowid);
  };
  w.post = (platform, more = {}) => {
    const [date, time] = karachiNowString(new Date(w.now)).split(' ');
    const v = { workspace_id: 1, user_id: 1, platform, account: 'studio', text: 'Fresh bread at seven', status: 'ready', date, time, ...more };
    for (const k of ['media_files', 'platform_meta', 'thread_items']) if (v[k] && typeof v[k] !== 'string') v[k] = JSON.stringify(v[k]);
    const cols = Object.keys(v);
    return Number(w.db.prepare(`INSERT INTO posts (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`).run(...cols.map((c) => v[c])).lastInsertRowid);
  };
  /* A file in the media library, with real bytes. */
  w.file = async (kind = 'image', { mime = kind === 'image' ? 'image/jpeg' : 'video/mp4', bytes, seconds = 10 } = {}) => {
    const id = 'med_' + randomBytes(9).toString('hex'), data = bytes || (kind === 'image' ? await sharp({ create: { width: 40, height: 40, channels: 3, background: '#c33' } }).toFormat(mime.split('/')[1]).toBuffer() : randomBytes(2048));
    const key = `ws_1/${id}`;
    await storage.put(key, data, { contentType: mime, maxBytes: 64 * 1024 * 1024 });
    w.db.prepare(`INSERT INTO media_assets (id,workspace_id,user_id,filename,mime_type,media_kind,size_bytes,sha256,duration_ms,object_key) VALUES (?,1,1,'f',?,?,?,'x',?,?)`)
      .run(id, mime, kind, data.length, kind === 'video' ? seconds * 1000 : null, key);
    return { asset_id: id, kind, name: 'f', alt: '' };
  };
  w.opts = (more = {}) => ({ key: KEY, mediaStorage: storage, fetchImpl: p.fetchImpl, sleep: async () => {}, processPlugs: false, ...more });
  w.tick = (ms = 0, more = {}) => { w.now += ms; return runOnce(w.db, env, new Date(w.now), w.opts(more)); };
  w.row = (id) => w.db.prepare('SELECT * FROM posts WHERE id=?').get(id);
  w.queue = (id) => w.db.prepare('SELECT * FROM publish_queue WHERE post_id=? ORDER BY id').all(id);
  w.result = (id) => w.db.prepare('SELECT * FROM publish_results WHERE post_id=? ORDER BY queue_id DESC').get(id);
  w.run = (id) => w.db.prepare('SELECT * FROM auto_publish_runs WHERE post_id=?').get(id);
  w.serve = async () => {
    const s = http.createServer(createApp(w.db, { jwtSecret: SECRET, env, mediaStorage: storage, fetchImpl: p.fetchImpl }));
    await new Promise((r) => s.listen(0, '127.0.0.1', r)); servers.push(s);
    const at = 'http://127.0.0.1:' + s.address().port;
    w.api = async (route, { method = 'GET', body, uid = 1 } = {}) => {
      const res = await fetch(at + route, { method, headers: { 'Content-Type': 'application/json', ...(uid ? { Authorization: 'Bearer ' + signToken({ sub: uid }, SECRET) } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: res.status, data: await res.json() };
    };
    w.at = at;
  };
  w.reopen = () => { w.db.close(); w.db = openDb(file); };
  return w;
}

const instagram = (w) => {
  let n = 0;
  w.on('GET', /content_publishing_limit$/, { data: [{ quota_usage: 1, config: { quota_total: 100 } }] });
  w.on('POST', /\/900\/media$/, () => ({ id: `box${++n}` }));
  w.on('GET', /\/box\d+$/, { status_code: 'FINISHED' });
  w.on('POST', /\/900\/media_publish$/, { id: 'ig777' });
  w.on('GET', /\/ig777$/, { permalink: 'https://www.instagram.com/p/abc/' });
  w.on('POST', /\/ig777\/comments$/, { id: 'c1' });
};
const text = (w) => { // a Facebook text post, the shortest way
  w.on('POST', /\/900\/feed$/, { id: '900_55' });
  w.on('GET', /\/900_55$/, { permalink_url: '/studio/posts/55' });
  w.on('POST', /\/900_55\/comments$/, { id: '55_1' });
};

test('Facebook Page: text goes out with the login, then the first comment. Link, number and time are saved', async (t) => {
  const w = await world(t); text(w); w.connect('facebook');
  const id = w.post('Facebook Page', { comment: 'Book here' });
  assert.equal((await w.tick())[0].state, 'published');
  assert.equal(w.row(id).status, 'posted');
  const r = w.result(id);
  assert.deepEqual([r.live_url, r.provider_post_id, r.published_at, r.comment_state, r.comment_id], ['https://www.facebook.com/studio/posts/55', '900_55', new Date(w.now).toISOString(), 'posted', '55_1']);
  const sent = w.calls.find((c) => /\/feed$/.test(c.url));
  assert.match(sent.url, /\/v27\.0\/900\/feed$/);
  assert.equal(sent.headers.Authorization, 'Bearer login-token-1');
  assert.equal(sent.form.message, 'Fresh bread at seven');
  assert.ok(w.calls.every((c) => !JSON.stringify([c.url, c.query]).includes('login-token')), 'the login is never in an address');
  await w.tick(HOUR);
  assert.equal(w.count('POST', /feed$/), 1, 'one post only');
  await w.serve();
  const q = (await w.api('/api/queue')).data.queue[0];
  assert.deepEqual([q.state, q.live_url, q.provider_post_id, q.code, q.reason, q.first_comment], ['published', r.live_url, '900_55', '', '', { state: 'posted', reason: '' }]);
});

test('Instagram: a carousel of a PNG and a video uses public signed addresses, a JPEG copy, and waits for the video', async (t) => {
  const w = await world(t); instagram(w); w.connect('instagram');
  let ready = false;
  w.on('GET', /\/box2$/, () => ({ status_code: ready ? 'FINISHED' : 'IN_PROGRESS' }));
  const png = await w.file('image', { mime: 'image/png' }), film = await w.file('video');
  const id = w.post('Instagram', { post_type: 'carousel', media_files: [{ ...png, alt: 'Bread' }, film] });
  const [first] = await w.tick();
  assert.equal(first.state, 'waiting');
  assert.equal(w.queue(id).length, 0, 'the claim is free while Instagram works on the video');
  assert.equal(w.run(id).stage, 'waiting');
  const [a, b] = w.calls.filter((c) => c.method === 'POST' && /\/media$/.test(c.url)).map((c) => c.form);
  assert.deepEqual([a.is_carousel_item, a.alt_text, b.media_type], ['true', 'Bread', 'VIDEO']);
  assert.match(a.image_url, /^https:\/\/media\.example\.com\/api\/media\/med_[a-f0-9]{18}\/blob\?/);
  assert.deepEqual(await w.tick(20000), [], 'not before the next try');
  await w.serve(); // the address Instagram got opens the JPEG copy without a login
  const picture = await fetch(a.image_url.replace('https://media.example.com', w.at));
  assert.deepEqual([picture.status, picture.headers.get('content-type')], [200, 'image/jpeg']);
  const wait = (await w.api('/api/queue')).data.waiting[0];
  assert.deepEqual([wait.post_id, wait.stage, wait.reason], [id, 'waiting', 'Instagram is still working on the file.']);
  ready = true;
  assert.equal((await w.tick(60000))[0].state, 'published');
  assert.equal(w.count('POST', /\/900\/media$/), 3, 'two files and one around them, nothing twice');
  assert.equal(w.result(id).live_url, 'https://www.instagram.com/p/abc/');
});

test('LinkedIn: person with a photo and page with a video, in the current version of the interface', async (t) => {
  const w = await world(t); w.connect('linkedin', { external_account_id: 'abc' }); w.connect('linkedin-page', { external_account_id: '42' });
  w.on('POST', /\/rest\/images$/, { value: { image: 'urn:li:image:1', uploadUrl: 'https://www.linkedin.com/dms-uploads/one' } });
  w.on('PUT', /dms-uploads\/one$/, () => new Response(null, { status: 201 }));
  w.on('PUT', /dms-uploads\/v\d$/, (c) => new Response(null, { status: 200, headers: { etag: `"part-${c.url.slice(-1)}"` } }));
  w.on('POST', /\/rest\/videos$/, (c) => (c.query.action === 'initializeUpload' ? { value: { video: 'urn:li:video:9', uploadToken: '', uploadInstructions: [{ uploadUrl: 'https://www.linkedin.com/dms-uploads/v1', firstByte: 0, lastByte: 1023 }, { uploadUrl: 'https://www.linkedin.com/dms-uploads/v2', firstByte: 1024, lastByte: 2047 }] } } : {}));
  w.on('GET', /\/rest\/videos\//, { status: 'AVAILABLE' });
  let n = 0;
  w.on('POST', /\/rest\/posts$/, () => json({}, 201, { 'x-restli-id': `urn:li:share:${++n}` }));
  w.on('POST', /\/comments$/, () => json({}, 201, { 'x-restli-id': '77' }));
  const person = w.post('LinkedIn Profile', { text: 'New (bread) #food', media_files: [await w.file()], comment: 'Order' });
  const page = w.post('LinkedIn Page', { media_files: [await w.file('video')] });
  assert.deepEqual((await w.tick()).map((r) => r.state), ['published', 'published']);
  const [a, b] = w.calls.filter((c) => /\/rest\/posts$/.test(c.url));
  assert.deepEqual([a.json.author, a.json.commentary, a.json.content.media.id], ['urn:li:person:abc', 'New \\(bread\\) #food', 'urn:li:image:1']);
  assert.deepEqual([b.json.author, b.json.content.media.id], ['urn:li:organization:42', 'urn:li:video:9']);
  assert.ok(Number(a.headers['Linkedin-Version']) >= 202601 && a.headers['Linkedin-Version'] !== '202411', a.headers['Linkedin-Version']);
  assert.deepEqual(w.calls.find((c) => c.query.action === 'finalizeUpload').json.finalizeUploadRequest.uploadedPartIds, ['part-1', 'part-2']);
  assert.equal(w.result(person).live_url, 'https://www.linkedin.com/feed/update/urn:li:share:1/');
  assert.equal(w.result(person).comment_state, 'posted');
  assert.equal(w.result(page).provider_post_id, 'urn:li:share:2');
});

test('YouTube: a large video goes up in parts, and the first comment is left for a person', async (t) => {
  const w = await world(t); w.connect('youtube');
  const size = 9 * 1024 * 1024;
  w.on('POST', /\/upload\/youtube\/v3\/videos$/, () => new Response(null, { status: 200, headers: { location: 'https://www.googleapis.com/upload/youtube/v3/videos?upload_id=s1' } }));
  w.on('PUT', /\/upload\/youtube\/v3\/videos$/, (c) => (/-(\d+)\//.exec(c.headers['Content-Range'])[1] === String(size - 1) ? json({ id: 'yt1' }) : new Response(null, { status: 308, headers: { range: 'bytes=0-8388607' } })));
  const id = w.post('YouTube', { workspace_id: null, post_type: 'video', youtube_title: 'Bread in one hour', comment: 'Recipe', media_files: [await w.file('video', { bytes: Buffer.alloc(size, 1) })] });
  assert.equal((await w.tick())[0].state, 'published');
  assert.deepEqual(w.calls.filter((c) => c.method === 'PUT').map((c) => c.headers['Content-Range']), [`bytes 0-8388607/${size}`, `bytes 8388608-${size - 1}/${size}`]);
  assert.equal(w.calls[0].json.snippet.title, 'Bread in one hour');
  const r = w.result(id);
  assert.deepEqual([r.live_url, r.comment_state], ['https://www.youtube.com/watch?v=yt1', 'by_hand']);
  assert.match(r.comment_reason, /by hand/);
});

test('TikTok: the account is asked first, the post counts as posted only when TikTok says so', async (t) => {
  const w = await world(t); w.connect('tiktok');
  let status = 'PROCESSING_UPLOAD';
  w.on('POST', /creator_info\/query\/$/, { data: { privacy_level_options: ['PUBLIC_TO_EVERYONE', 'SELF_ONLY'], max_video_post_duration_sec: 600 }, error: { code: 'ok' } });
  w.on('POST', /video\/init\/$/, { data: { publish_id: 'v1', upload_url: 'https://open-upload.tiktokapis.com/video/?id=1' }, error: { code: 'ok' } });
  w.on('PUT', /open-upload/, () => new Response(null, { status: 201 }));
  w.on('POST', /status\/fetch\/$/, () => json({ data: { status, publicaly_available_post_id: status === 'PUBLISH_COMPLETE' ? ['7001'] : [] }, error: { code: 'ok' } }));
  const id = w.post('TikTok', { media_files: [await w.file('video')] });
  assert.equal((await w.tick())[0].state, 'sent');
  assert.equal(w.row(id).status, 'ready');
  await w.serve();
  let d = (await w.api('/api/queue')).data;
  assert.deepEqual([d.queue[0].verification_required, d.delivery_holds, d.queue[0].reason], [false, [], 'TikTok has the post and is still working on it.'], 'this is not an unclear delivery');
  await w.tick(MIN); assert.equal(w.row(id).status, 'ready');
  status = 'PUBLISH_COMPLETE';
  assert.equal((await w.tick(3 * MIN))[0].state, 'published');
  assert.equal(w.row(id).status, 'posted');
  assert.equal(w.result(id).live_url, 'https://www.tiktok.com/@studio/video/7001');
  assert.equal(w.count('PUT', /open-upload/), 1);
});

test('X, Threads and Pinterest publish too, and a comment on X is an answer to the post', async (t) => {
  const w = await world(t); w.connect('x'); w.connect('threads', { token_expires_at: '2027-12-01 00:00:00' }); w.connect('pinterest');
  w.on('POST', /\/2\/media\/upload$/, { data: { id: 'm1' } });
  w.on('POST', /\/2\/tweets$/, (c) => json({ data: { id: c.json.reply ? '12' : '11' } }, 201));
  w.on('GET', /threads_publishing_limit$/, { data: [{ quota_usage: 0, config: { quota_total: 250 } }] });
  w.on('POST', /\/900\/threads$/, { id: 'tbox' }); w.on('GET', /\/tbox$/, { status: 'FINISHED' });
  w.on('POST', /threads_publish$/, { id: 't9' }); w.on('GET', /\/t9$/, { permalink: 'https://www.threads.net/@studio/post/t9' });
  w.on('POST', /\/v5\/pins$/, { id: '555' });
  const photo = await w.file();
  const a = w.post('X (Twitter)', { media_files: [photo], comment: 'More' }), b = w.post('Threads'), c = w.post('Pinterest', { media_files: [photo], platform_meta: { board_id: '321' } });
  assert.deepEqual((await w.tick()).map((r) => r.state), ['published', 'published', 'published']);
  const tweets = w.calls.filter((x) => /tweets$/.test(x.url));
  assert.deepEqual([tweets[0].json.media.media_ids, tweets[1].json.reply.in_reply_to_tweet_id], [['m1'], '11']);
  assert.deepEqual([a, b, c].map((id) => w.result(id).live_url), ['https://x.com/studio/status/11', 'https://www.threads.net/@studio/post/t9', 'https://www.pinterest.com/pin/555/']);
});

test('A login near its end is renewed first, and a login the platform ended early is renewed once', async (t) => {
  const w = await world(t);
  const soon = new Date(w.now + 2 * MIN).toISOString().slice(0, 19).replace('T', ' ');
  const x = w.connect('x', { token_expires_at: soon });
  let n = 1;
  w.on('POST', /oauth2\/token$/, () => json({ access_token: `login-token-${++n}`, refresh_token: `refresh-token-${n}`, expires_in: 7200, scope: SCOPES.x }));
  w.on('POST', /\/2\/tweets$/, (c) => (c.headers.Authorization === `Bearer login-token-${n}` ? json({ data: { id: '11' } }, 201) : json({ title: 'Unauthorized' }, 401)));
  w.post('X (Twitter)');
  assert.equal((await w.tick())[0].state, 'published');
  assert.equal(n, 2);
  assert.equal(decryptToken(w.db.prepare('SELECT access_token_enc a FROM social_connections WHERE id=?').get(x).a, KEY), 'login-token-2');
  // Refused while a photo goes up: nothing is public yet, so the renewed login goes on.
  w.on('POST', /\/2\/media\/upload$/, (c) => (c.headers.Authorization === 'Bearer login-token-3' ? json({ data: { id: 'm1' } }) : json({ title: 'Unauthorized' }, 401)));
  w.post('X (Twitter)', { text: 'Second', media_files: [await w.file()] });
  assert.equal((await w.tick(MIN))[0].state, 'published');
  assert.equal(n, 3);
});

test('A login the person took back stops the post with a clear reason, and connecting again lets Retry send it', async (t) => {
  const w = await world(t); text(w); const c = w.connect('facebook', { refresh: null });
  w.on('POST', /\/900\/feed$/, meta(190, 'Error validating access token: The user has not authorized application.', { error_subcode: 458 }, 401));
  const id = w.post('Facebook Page');
  const [r] = await w.tick();
  assert.deepEqual([r.state, r.code, r.reason.startsWith('The login of this account has ended.')], ['failed', 'login_ended', true]);
  assert.equal(w.db.prepare('SELECT status FROM social_connections WHERE id=?').get(c).status, 'reconnect_needed');
  await w.serve();
  const q = (await w.api('/api/queue')).data.queue[0];
  assert.deepEqual([q.state, q.verification_required, q.code, q.help], ['failed', false, 'login_ended', 'Connect the account again, then send the post again from Queue.']);
  await w.tick(2 * HOUR); assert.equal(w.count('POST', /feed$/), 1);
  w.db.prepare("UPDATE social_connections SET status='connected' WHERE id=?").run(c); text(w);
  assert.equal((await w.api(`/api/queue/${id}/retry`, { method: 'POST', body: {} })).status, 200);
  assert.equal((await w.tick(MIN)).at(-1).state, 'published');
});

test('A refused or too long text is not tried again until the post is changed', async (t) => {
  const w = await world(t); w.connect('x');
  w.on('POST', /\/2\/tweets$/, json({ detail: 'You are not allowed to create a Tweet with duplicate content.' }, 403));
  const id = w.post('X (Twitter)'), long = w.post('X (Twitter)', { text: 'a'.repeat(300) });
  const [a, b] = await w.tick();
  assert.deepEqual([a.state, a.code, a.held], ['failed', 'duplicate', undefined]);
  assert.match(a.reason, /X says: "You are not allowed/);
  assert.deepEqual([b.code, b.help], ['text_too_long', 'Shorten the text to 280 characters. It has 300.']);
  assert.equal(w.count('POST', /tweets$/), 1, 'a text that is too long is not sent at all');
  // Accounts connected with a key are tried again after an hour. Here that would send the same refused text again.
  w.db.exec("UPDATE posts SET updated_at=datetime('now','-9 hours'); UPDATE publish_queue SET created_at=datetime('now','-3 hours'), processed_at=datetime('now','-3 hours')");
  await w.tick(3 * HOUR); await w.tick(3 * HOUR);
  assert.equal(w.count('POST', /tweets$/), 1);
  w.on('POST', /\/2\/tweets$/, () => json({ data: { id: '11' } }, 201));
  w.db.prepare("UPDATE posts SET text='A new text', updated_at=strftime('%Y-%m-%d %H:%M:%f','now','+1 second') WHERE id=?").run(id);
  await w.tick(MIN);
  assert.equal(w.row(id).status, 'posted'); assert.equal(w.row(long).status, 'ready');
});

test('Missing files and a server without a public address say what is missing', async (t) => {
  const w = await world(t, { base: '' }); instagram(w); w.connect('instagram');
  const gone = w.post('Instagram', { media_files: [{ asset_id: 'med_' + '0'.repeat(18), kind: 'image' }] });
  const local = w.post('Instagram', { media_files: [{ asset_id: null, kind: 'image' }] });
  const none = w.post('Instagram'), inside = w.post('Instagram', { media_files: [await w.file()] });
  const out = Object.fromEntries((await w.tick()).map((r) => [r.postId, r]));
  assert.deepEqual([gone, local, none, inside].map((id) => out[id].code), ['media_missing', 'media_missing', 'media_missing', 'no_public_address']);
  assert.match(out[local].help, /only in the browser where you picked them/);
  assert.match(out[none].help, /Add a photo or video/);
  assert.match(out[inside].help, /MEDIA_PUBLIC_BASE_URL/);
  assert.equal(w.calls.length, 0);
});

test('A platform that is down is asked again with growing pauses, and not forever', async (t) => {
  const w = await world(t); instagram(w); w.connect('instagram');
  w.on('POST', /\/900\/media$/, meta(2, 'Service temporarily unavailable', { is_transient: true }, 503));
  const id = w.post('Instagram', { media_files: [await w.file()] }), pauses = [];
  for (let i = 0; i < 12; i++) {
    const [r] = await w.tick();
    if (r.state === 'failed') { assert.equal(r.code, 'platform_down'); break; }
    const pause = Date.parse(r.next_try_at) - w.now;
    pauses.push(pause / MIN); w.now += pause;
  }
  assert.deepEqual(pauses, [2, 10, 30, 120, 360]);
  assert.equal(w.queue(id).at(-1).state, 'failed');
  assert.equal(w.count('POST', /\/900\/media$/), 6);
});

test('Daily limit: nothing is sent when the platform or our own count says it is reached, and it goes on later', async (t) => {
  const w = await world(t); instagram(w); const c = w.connect('instagram');
  let used = 100;
  w.on('GET', /content_publishing_limit$/, () => ({ data: [{ quota_usage: used, config: { quota_total: 100 } }] }));
  const photo = await w.file(), id = w.post('Instagram', { media_files: [photo] });
  const [r] = await w.tick();
  assert.deepEqual([r.state, r.code, r.help], ['waiting', 'limit_reached', 'OmniSocial tries again by itself.']);
  assert.equal(w.count('POST', /media/), 0);
  used = 3; assert.equal((await w.tick(61 * MIN))[0].state, 'published');
  assert.equal(w.row(id).status, 'posted');
  const add = w.db.prepare("INSERT INTO publish_results (queue_id,post_id,connection_id,provider,published_at,updated_at) VALUES (?,?,?,'instagram',?,?)"), at = new Date(w.now - HOUR).toISOString();
  w.db.exec('PRAGMA foreign_keys=OFF'); for (let i = 0; i < 99; i++) add.run(10000 + i, id, c, at, at); w.db.exec('PRAGMA foreign_keys=ON');
  const next = w.post('Instagram', { media_files: [photo] });
  const [again] = await w.tick();
  assert.deepEqual([again.postId, again.code], [next, 'limit_reached']);
  assert.equal(w.count('POST', /media_publish$/), 1);
});

test('Two workers at the same moment send one post', async (t) => {
  const w = await world(t); text(w); w.connect('facebook');
  w.on('POST', /\/900\/feed$/, async () => { await new Promise((r) => setTimeout(r, 30)); return { id: '900_55' }; });
  const id = w.post('Facebook Page');
  await Promise.all([w.tick(), w.tick(), w.tick()]);
  assert.equal(w.count('POST', /feed$/), 1);
  assert.equal(w.row(id).status, 'posted');
});

test('A worker with an old list does not take a post that another worker has just refused or given back', async (t) => {
  const w = await world(t); text(w); instagram(w); w.connect('facebook'); w.connect('instagram'); w.connect('x');
  let go; const slow = new Promise((r) => { go = r; });
  w.on('POST', /\/900\/feed$/, async () => { await slow; return { id: '900_55' }; });
  w.on('GET', /\/box\d+$/, { status_code: 'IN_PROGRESS' });
  w.on('POST', /\/2\/tweets$/, json({ detail: 'You are not allowed to create a Tweet with duplicate content.' }, 403));
  w.post('Facebook Page'); w.post('X (Twitter)'); w.post('Instagram', { media_files: [await w.file('video')] });
  const old = w.tick(); // it has all three on its list and is busy with the first
  while (!w.count('POST', /feed$/)) await new Promise((r) => setTimeout(r, 5));
  assert.deepEqual((await w.tick()).map((r) => [r.state, r.code]).sort(), [['failed', 'duplicate'], ['waiting', 'processing']]);
  go(); await old;
  assert.deepEqual([w.count('POST', /tweets$/), w.count('GET', /\/box\d+$/), w.count('POST', /feed$/)], [1, 1, 1]);
});

test('Restart in the middle: an upload goes on, and a post that was already handed over is never sent again', async (t) => {
  const w = await world(t); instagram(w); w.connect('instagram');
  w.on('GET', /\/box\d+$/, { status_code: 'IN_PROGRESS' });
  const id = w.post('Instagram', { media_files: [await w.file('video')] });
  await w.tick(); w.reopen();
  w.on('GET', /\/box\d+$/, { status_code: 'FINISHED' });
  let stop; const hang = new Promise((r) => { stop = r; });
  w.on('POST', /media_publish$/, () => hang);
  void w.tick(2 * MIN).catch(() => {}); // this worker dies while Instagram answers
  while (!w.count('POST', /media_publish$/)) await new Promise((r) => setTimeout(r, 5));
  assert.equal(w.count('POST', /\/900\/media$/), 1, 'the upload was not repeated');
  assert.equal(w.queue(id)[0].state, 'queued');
  const asked = w.count('GET', /\/box\d+$/);
  await w.tick(MIN); assert.equal(w.count('POST', /media_publish$/), 1);
  assert.deepEqual([w.count('GET', /\/box\d+$/), w.run(id).stage, w.queue(id)[0].state], [asked, 'sending', 'queued'], 'the call may still be running, so nobody judges it yet');
  w.on('GET', /\/box\d+$/, { status_code: 'PUBLISHED' });
  w.on('GET', /\/900\/media$/, () => ({ data: [{ id: 'ig777', caption: 'Fresh bread at seven', timestamp: new Date(w.now).toISOString() }] }));
  assert.equal((await w.tick(11 * MIN))[0].state, 'published', 'Instagram says it is there');
  assert.equal(w.row(id).status, 'posted'); assert.equal(w.result(id).provider_post_id, 'ig777');
  stop({ id: 'ig777' }); await new Promise((r) => setTimeout(r, 30));
  assert.equal(w.count('POST', /media_publish$/), 1);
  assert.equal(w.queue(id).filter((q) => q.state === 'published').length, 1);
});

test('Unknown outcome: the hold fills the fields of the settle button, and both answers of a person are kept', async (t) => {
  const w = await world(t); w.connect('x'); w.on('POST', /\/2\/tweets$/, () => timeout());
  const yes = w.post('X (Twitter)'), no = w.post('X (Twitter)', { text: 'Another one' });
  assert.deepEqual((await w.tick()).map((r) => [r.state, r.code]), [['failed', 'unknown_outcome'], ['failed', 'unknown_outcome']]);
  await w.serve();
  const d = (await w.api('/api/queue')).data;
  assert.deepEqual(d.delivery_holds.sort(), [yes, no]);
  for (const q of d.queue) {
    assert.deepEqual([q.verification_required, q.state, q.can_resolve_hold, q.can_retry], [true, 'failed', true, false]);
    assert.match(q.detail, /^delivery-verification-required: Check X \(Twitter\) \(studio\).*response timeout/);
    assert.match(q.help, /not sent again by itself/);
  }
  for (let i = 0; i < 4; i++) await w.tick(5 * HOUR);
  assert.equal(w.count('POST', /tweets$/), 2, 'never sent again by itself');
  assert.equal((await w.api(`/api/queue/${yes}/retry`, { method: 'POST', body: {} })).status, 409);
  const hold = async (id) => (await w.api('/api/queue?post_id=' + id)).data.queue.find((q) => q.verification_required);
  const settle = async (id, resolution, more = {}, uid = 1) => w.api(`/api/queue/${id}/resolve-hold`, { method: 'POST', uid, body: { resolution, expected_hold_id: (await hold(id)).id, ...more } });
  assert.equal((await hold(yes)).can_confirm_published, true);
  assert.equal((await settle(yes, 'confirmed_published', {}, 2)).status, 403, 'an editor cannot settle it');
  const a = await settle(yes, 'confirmed_published', { provider_post_url: 'https://x.com/studio/status/11' });
  assert.deepEqual([a.status, a.data.post_status], [200, 'posted']);
  const b = await settle(no, 'confirmed_not_published');
  assert.deepEqual([b.status, b.data.post_status, b.data.can_retry], [200, 'ready', true]);
  w.on('POST', /\/2\/tweets$/, () => json({ data: { id: '12' } }, 201));
  for (let i = 0; i < 3; i++) await w.tick(HOUR);
  assert.equal(w.count('POST', /tweets$/), 2, 'after "not there" it still waits for a person');
  assert.equal((await w.api(`/api/queue/${no}/retry`, { method: 'POST', body: {} })).status, 200);
  await w.tick(MIN);
  assert.equal(w.count('POST', /tweets$/), 3); assert.equal(w.row(no).status, 'posted');
  await w.tick(HOUR); assert.equal(w.count('POST', /tweets$/), 3);
});

test('A hold of a platform that can be asked is settled by its answer, but a person who was faster wins', async (t) => {
  const w = await world(t); instagram(w); w.connect('instagram');
  w.on('POST', /media_publish$/, () => timeout());
  const a = w.post('Instagram', { media_files: [await w.file()] });
  assert.equal((await w.tick())[0].held, true);
  await w.tick(2 * MIN); assert.equal(w.row(a).status, 'ready', 'still finished, not published: nobody knows');
  w.on('GET', /\/box\d+$/, { status_code: 'PUBLISHED' }); w.on('GET', /\/900\/media$/, { data: [] });
  await w.tick(6 * MIN);
  assert.equal(w.row(a).status, 'posted'); assert.equal(w.count('POST', /media_publish$/), 1);

  w.on('GET', /\/box\d+$/, { status_code: 'FINISHED' });
  const b = w.post('Instagram', { text: 'Second', media_files: [await w.file()] });
  await w.tick(MIN); await w.serve();
  w.on('GET', /\/box\d+$/, async () => { // the person answers while the server asks
    await w.api(`/api/queue/${b}/resolve-hold`, { method: 'POST', body: { resolution: 'confirmed_not_published' } });
    return { status_code: 'PUBLISHED' };
  });
  await w.tick(2 * MIN);
  assert.equal(w.row(b).status, 'ready');
  assert.match(w.queue(b).at(-1).detail, /Operator confirmed not published/);
});

test('A clear no from the platform is not a hold, and a broken connection before the call can be tried again', async (t) => {
  const w = await world(t); text(w); w.connect('facebook');
  w.on('POST', /\/900\/feed$/, Object.assign(new Error('refused'), { code: 'ECONNREFUSED' }));
  const id = w.post('Facebook Page'), [r] = await w.tick();
  assert.deepEqual([r.state, r.code, w.queue(id).length], ['waiting', 'not_reached', 0]);
  text(w); assert.equal((await w.tick(3 * MIN))[0].state, 'published');
  w.on('POST', /\/900\/feed$/, meta(1, 'Unknown error', {}, 500));
  const other = w.post('Facebook Page', { text: 'Other' });
  assert.equal((await w.tick(MIN))[0].held, true, 'after a server error Facebook may have posted it');
  assert.equal(w.row(other).status, 'ready');
  w.on('POST', /\/900\/feed$/, Object.assign(new Error('reset'), { code: 'ECONNRESET' }));
  w.post('Facebook Page', { text: 'Third' });
  assert.equal((await w.tick(MIN))[0].held, true, 'the connection broke after the post was handed over');
  const sent = w.count('POST', /feed$/); await w.tick(9 * HOUR); assert.equal(w.count('POST', /feed$/), sent);
});

test('The post must be approved, and pausing the channel stops a login account too', async (t) => {
  const w = await world(t); text(w); const c = w.connect('facebook'), id = w.post('Facebook Page');
  w.db.exec('UPDATE workspaces SET requires_two_reviewers=1 WHERE id=1');
  assert.deepEqual(await w.tick(), []); assert.equal(publishGuard(w.db, w.row(id), w.env, w.opts()).code, 'approval');
  w.db.exec('UPDATE workspaces SET requires_two_reviewers=0 WHERE id=1');
  await w.serve();
  assert.equal((await w.api(`/api/connections/${c}/publishing`, { method: 'POST', body: { workspace_id: 1, paused: true, revision: 0 } })).status, 200);
  await w.tick(MIN); assert.equal(w.calls.length, 0);
});

test('GET /api/auto-publish: one answer for every account and every Ready post, for members only', async (t) => {
  const w = await world(t, { base: '' }); await w.serve();
  const past = '2026-01-02 00:00:00';
  const ids = { facebook: w.connect('facebook'), noScope: w.connect('linkedin', { scopes: 'openid profile' }), ended: w.connect('x', { token_expires_at: past, refresh: null }), renew: w.connect('youtube', { token_expires_at: past }), instagram: w.connect('instagram'), tiktok: w.connect('tiktok') };
  const good = w.post('Facebook Page'), long = w.post('Facebook Page', { platform_meta: { poll: { question: 'A' } } });
  const { status, data } = await w.api('/api/auto-publish?workspace_id=1');
  assert.equal(status, 200); assert.equal(data.auto_publish_schema, 1);
  const by = Object.fromEntries(data.accounts.map((a) => [a.connection_id, a]));
  assert.deepEqual(Object.values(ids).map((i) => [by[i].can_publish, by[i].code]), [[true, ''], [false, 'permission_missing'], [false, 'login_ended'], [true, ''], [false, 'no_public_address'], [true, '']]);
  assert.equal(by[ids.noScope].step, 'Connect the account again and allow posting.');
  assert.match(by[ids.tiktok].media.step, /^Videos work\. For photos:/);
  assert.deepEqual([by[ids.facebook].first_comment, by[ids.tiktok].comment_step], [true, 'TikTok has no way for an app to add a comment. Add it by hand.']);
  assert.deepEqual(data.posts[good], { can_publish: true, code: '', step: '' });
  assert.match(data.posts[long].step, /The setting "poll" cannot be sent to Facebook/);
  assert.ok(!JSON.stringify(data).includes('token-1'));
  assert.equal((await w.api('/api/auto-publish?workspace_id=1', { uid: 3 })).status, 404);
  assert.deepEqual((await w.api('/api/auto-publish', { uid: 3 })).data.accounts, []);
  assert.equal((await w.api('/api/auto-publish', { uid: 0 })).status, 401);
  const list = (await w.api('/api/connections?workspace_id=1')).data.connections;
  assert.equal(list.find((c) => c.id === ids.facebook).auto_publish.can_publish, true);
  const ask = (body) => w.api('/api/auto-publish/check', { method: 'POST', body: { workspace_id: 1, account: 'studio', text: 'Hi', ...body } });
  assert.equal((await ask({ platform: 'Facebook Page' })).data.can_publish, true);
  assert.equal((await ask({ platform: 'YouTube' })).data.step, 'Add a video.');
  assert.equal((await ask({ platform: 'Medium' })).data.can_publish, false);
  assert.equal((await ask({ platform: 'Facebook Page', nonsense: 1 })).status, 400);
  assert.equal(w.calls.length, 0, 'the answer never calls a platform');
});

test('media_files is checked, saved, and kept by a repeat; a video in it makes a reel ready', async (t) => {
  const w = await world(t); text(w); await w.serve(); w.connect('facebook');
  const film = await w.file('video'), [date, time] = karachiNowString(new Date(w.now + HOUR)).split(' ');
  const make = (more) => w.api('/api/posts', { method: 'POST', body: { workspace_id: 1, platform: 'Facebook Page', account: 'studio', text: 'Reel', date, time, status: 'ready', ...more } });
  assert.equal((await make({ post_type: 'reel' })).status, 400);
  assert.equal((await make({ media_files: [{ asset_id: '../x', kind: 'image' }] })).status, 400);
  const made = await make({ post_type: 'reel', media_files: [film] });
  assert.equal(made.status, 201, JSON.stringify(made.data));
  assert.equal(JSON.parse(made.data.media_files)[0].asset_id, film.asset_id);
  assert.equal((await w.api('/health', { uid: 0 })).data.post_media_files_schema, 1);
  const id = w.post('Facebook Page', { recycle: 7, media_files: [await w.file()] });
  w.on('POST', /\/900\/photos$/, { id: '1', post_id: '900_55' });
  assert.equal((await w.tick())[0].state, 'published');
  const copy = w.db.prepare("SELECT media_files FROM posts WHERE status='draft'").get();
  assert.equal(copy.media_files, w.row(id).media_files);
});

test('A Threads login of one hour is exchanged for a long one, and the address with the login is never kept', async (t) => {
  const w = await world(t);
  const at = (ms) => new Date(w.now + ms).toISOString().slice(0, 19).replace('T', ' ');
  const id = w.connect('threads', { refresh: null, token_expires_at: at(HOUR), connected_at: at(0) });
  w.on('GET', /graph\.threads\.net\/access_token$/, (c) => (c.query.grant_type === 'th_exchange_token' ? { access_token: 'long-login-token', expires_in: 5184000 } : json({}, 400)));
  assert.equal(await auto.renewLongLogins(w.db, w.opts({ env: w.env, now: new Date(w.now + MIN) })), 1);
  const row = w.db.prepare('SELECT * FROM social_connections WHERE id=?').get(id);
  assert.equal(decryptToken(row.access_token_enc, KEY), 'long-login-token');
  assert.ok(Date.parse(row.token_expires_at.replace(' ', 'T') + 'Z') - w.now > 59 * 24 * HOUR);
  assert.equal(await auto.renewLongLogins(w.db, w.opts({ env: w.env, now: new Date(w.now + 2 * MIN) })), 0, 'not again');
});

/* From here on the real app.js talks to the real server of this test. */
async function browser(w, t, posts = []) {
  const app = loadApp({ fetch: (url, init) => { assert.ok(String(url).startsWith(w.at), 'only the test server'); return fetch(url, init); }, now: w.now });
  app.el('be-url').value = w.at;
  app.run(`backend.url=${JSON.stringify(w.at)};backend.token=${JSON.stringify(signToken({ sub: 1 }, SECRET))};backend.email="owner@example.invalid";setLocalOwner();posts=${JSON.stringify(posts)};`);
  return app;
}
const place = (now) => { const [date, time] = karachiNowString(new Date(now)).split(' '); return { date, time, timezone: 'Asia/Karachi' }; };

test('In the browser: a post is sent to the server with its photo, goes out on its own, and comes back as posted with its link', async (t) => {
  const w = await world(t); await w.serve(); w.connect('facebook');
  const photo = await w.file();
  const app = await browser(w, t, [{ id: 1, order: 1, platform: 'Facebook Page', account: '@studio', text: 'From the browser', status: 'ready', ...place(w.now), files: [{ id: 'file-one', name: 'a.jpg', kind: 'image' }] },
    { id: 2, order: 2, platform: 'Facebook Page', account: 'studio', text: 'Draft', status: 'draft', files: [{ id: 'file-two', name: 'b.jpg', kind: 'image' }] }]);
  const files = () => w.db.prepare("SELECT media_files FROM posts WHERE status='draft'").get().media_files;
  app.ctx.__asset = photo.asset_id;
  app.run('window.OmniMedia={toServer:async(list,at)=>{list.forEach(p=>p.files.forEach(f=>{f.asset=__asset;f.asset_at=at(p);}));return 0;}}');
  await app.run('loadConnections()');
  assert.deepEqual(app.run('autoState("Facebook Page","studio")'), { can: true, step: '' });
  assert.deepEqual(app.run('autoState(posts[0].platform,posts[0].account,posts[0])'), { can: false, step: 'Send it to your server: Settings, Send data to server.' }, 'the server does not know this post yet');
  await app.run('backendPushInner()'); await app.run('loadAuto()');
  assert.equal(app.run('goesOutByItself(posts[0])'), true);
  assert.equal(JSON.parse(files())[0].name, 'b.jpg');
  app.run('delete posts[1].files;posts[1].files_gone=true;posts[0].text="Changed later"'); assert.equal(app.run('goesOutByItself(posts[0])'), false, 'the server has the old text');
  await app.run('backendPushInner()'); await app.run('loadAuto()'); assert.equal(app.run('goesOutByItself(posts[0])'), true);
  assert.equal(files(), null, 'a photo that was taken away is taken away on the server too');
  w.on('POST', /\/900\/photos$/, { id: '1', post_id: '900_55' }); w.on('GET', /\/900_55$/, { permalink_url: 'https://www.facebook.com/900/posts/55' });
  assert.equal((await w.tick())[0].state, 'published');
  await app.run('loadPublishQueue()');
  assert.deepEqual(app.run('[posts[0].status,/facebook\\.com/.test(posts[0].live_url),onServerAsIs(posts[0])]'), ['posted', true, true]);
});

test('In the browser: "goes out on its own" is said only when the server says so, otherwise the one step that is missing', async (t) => {
  const w = await world(t); await w.serve();
  w.connect('linkedin', { scopes: 'openid profile' }); w.connect('facebook'); const app = await browser(w, t);
  await app.run('loadConnections()');
  const say = (code) => app.run(code);
  assert.deepEqual(say('autoState("LinkedIn Profile","studio")'), { can: false, step: 'Connect the account again and allow posting.' });
  assert.deepEqual(say('autoState("Pinterest","studio")'), { can: false, step: 'Connect this Pinterest account in Accounts.' });
  assert.equal(say('connHowPosts(connections.find(c=>c.provider==="facebook"||c.platform==="Facebook Page"))'), 'Scheduled posts for it go out on their own.');
  assert.equal(say('connHowPosts(connections.find(c=>c.platform!=="Facebook Page"))'), 'You still publish its posts by hand from the queue. To change that: Connect the account again and allow posting.');
  const id = w.post('Facebook Page', { platform_meta: { poll: { question: 'A' } } }); await app.run('loadAuto()');
  assert.match(say(`autoState("Facebook Page","studio",{server_id:${id},workspace_id:1}).step`), /The setting "poll" cannot be sent to Facebook/);
  // A server without this answer: only a working publishing queue counts, as before.
  say('autoInfo=null;connections=[{platform:"Instagram",handle:"studio",status:"connected"},{platform:"Bluesky",handle:"studio",status:"connected",publishing_queue:{paused:false}}]');
  assert.deepEqual([say('autoPosts("Instagram","studio")'), say('autoPosts("Bluesky","studio")')], [false, true]);
  say('backend.token=""'); assert.equal(say('autoState("Bluesky","studio").step'), 'Log in to your server in Settings.');
});

test('In the browser: a failed post shows the reason and what helps, and a post that was changed here since is not marked as posted', async (t) => {
  const w = await world(t); await w.serve(); w.connect('facebook');
  const app = await browser(w, t, [{ id: 1, order: 1, platform: 'Facebook Page', account: 'studio', text: 'One', status: 'ready', ...place(w.now) }]);
  await app.run('backendPushInner()');
  w.on('POST', /\/900\/feed$/, meta(190, 'Error validating access token'));
  assert.equal((await w.tick())[0].code, 'login_ended');
  await app.run('loadPublishQueue()');
  assert.match(app.el('publish-queue').innerHTML, /The login of this account has ended\.[^<]*Connect the account again, then send the post again from Queue\./); assert.equal(app.run('posts[0].status'), 'ready');
  const w2 = await world(t); await w2.serve(); w2.connect('facebook'); text(w2);
  const b = await browser(w2, t, [{ id: 1, order: 1, platform: 'Facebook Page', account: 'studio', text: 'Two', status: 'ready', ...place(w2.now) }]);
  await b.run('backendPushInner()');
  assert.equal((await w2.tick(MIN))[0].state, 'published');
  b.run('posts[0].text="Two, changed here"'); await b.run('loadPublishQueue()');
  assert.equal(b.run('posts[0].status'), 'ready');
});

test('a draft goes out only after the client approved it through the link, and one time', async (t) => {
  const w = await world(t); text(w); w.connect('facebook'); await w.serve();
  const yes = w.post('Facebook Page', { status: 'draft' }), no = w.post('Facebook Page', { status: 'draft', text: 'Not yet' });
  await w.tick();
  assert.equal(w.count('POST', /feed$/), 0, 'a draft waits for the client');
  const made = await w.api('/api/share-sets', { method: 'POST', body: { name: 'Plan', days: 7, post_ids: [yes, no] } });
  assert.equal(made.status, 201, JSON.stringify(made.data));
  const seen = (await w.api(`/api/share-set/${made.data.token}/open`, { method: 'POST', body: {}, uid: 0 })).data;
  const answer = (id, body) => w.api(`/api/share-set/${made.data.token}/answer`, { method: 'POST', uid: 0, body: { name: 'Sara', posts: [{ id, version: seen.posts.find((p) => p.id === id).version }], ...body } });
  assert.equal((await answer(yes, { decision: 'approve' })).status, 201);
  assert.equal((await answer(no, { decision: 'changes', body: 'Shorter please' })).status, 201);
  await w.tick(MIN); await w.tick(MIN);
  assert.equal(w.count('POST', /feed$/), 1);
  assert.deepEqual([w.row(yes).status, w.row(no).status], ['posted', 'draft']);
});
