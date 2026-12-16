'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { openDb } = require('../src/db');
const { signToken } = require('../src/auth');
const { createApp } = require('../src/app');

const VIDEO = 'Fixture_123';
const OTHER = 'Fixture_456';
const KEY = 'fixture-key-not-for-google';
const SECRET = 'fixture-youtube-comments-local';
const SETTINGS = {
  OMNI_YOUTUBE_COMMENTS_ENABLED: '1',
  OMNI_YOUTUBE_COMMENTS_USER_ID: '1',
  OMNI_YOUTUBE_COMMENTS_VIDEO_IDS: VIDEO,
  OMNI_YOUTUBE_COMMENTS_KEY: KEY,
};
const item = (videoId = VIDEO, topLevelVideoId = videoId) => ({
  snippet: { videoId, totalReplyCount: 2, topLevelComment: {
    id: 'fixture-comment', snippet: { videoId: topLevelVideoId, authorDisplayName: 'Fixture Author',
      textDisplay: 'One <two> \u05e9\u05dc\u05d5\u05dd', publishedAt: '2026-12-16T12:00:00Z',
      authorChannelUrl: 'https://author.example.invalid/', privateFixture: 'must not leak' },
  } },
});
const page = () => Response.json({ items: [item()], nextPageToken: 'fixture-private-page-token' });
const videoPage = (state = 'public', id = VIDEO) => Response.json({ items: [{id, status:{privacyStatus:state}}] });

async function harness(run, env = SETTINGS) {
  const db = openDb(':memory:');
  for (const n of [1, 2]) db.prepare('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)').run(n, 'fixture'+n+'@example.invalid', 'fixture-hash');
  const calls = [];
  let fixture = page, video = videoPage;
  const app = createApp(db, { jwtSecret: SECRET, schedulerMode: 'off', youtubeCommentsEnv: env,
    youtubeCommentsFetch: async (url, opts) => { calls.push([url, opts]); return url.pathname.endsWith('/videos') ? video() : fixture(); },
  });
  const server = await new Promise(done => { const s = app.listen(0, '127.0.0.1', () => done(s)); });
  const send = (suffix = '?video_id='+VIDEO, user = 1, options = {}) => fetch('http://127.0.0.1:'+server.address().port+'/api/comments/youtube'+suffix, {
    method: options.method || 'GET',
    headers: {...(user ? {Authorization:'Bearer '+signToken({ sub: user }, SECRET)} : {}), ...options.headers},
  });
  try { await run({ send, calls, db, upstream: fn => { fixture = fn; }, visibility: fn => { video = fn; } }); }
  finally { await new Promise(done => server.close(done)); db.close(); }
}

test('disabled or incomplete setup never makes an upstream request', async () => {
  for (const config of [{}, {...SETTINGS, OMNI_YOUTUBE_COMMENTS_VIDEO_IDS: ''}, {...SETTINGS, OMNI_YOUTUBE_COMMENTS_ENABLED: '0'}]) {
    await harness(async ({send,calls}) => {
      const response = await send();
      assert.equal(response.status, 503);
      assert.equal((await response.json()).code, 'youtube_comments_unavailable');
      assert.deepEqual(calls, []);
    }, config);
  }
});

test('only the configured user and exact allowlisted video can reach the read path', async () => {
  await harness(async ({ send, calls }) => {
    assert.equal((await send(undefined, null)).status, 401);
    assert.equal((await send(undefined, 2)).status, 403);
    assert.equal((await send('?video_id='+OTHER)).status, 404);
    for (const query of ['', '?video_id='+VIDEO+'&video_id='+OTHER, '?video_id='+VIDEO+'&pageToken=123', '?video_id=https%3A%2F%2Fexample.invalid']) {
      assert.equal((await send(query)).status, 400);
    }
    for (const method of ['POST','PUT','DELETE','HEAD']) assert.equal((await send(undefined, 1, {method})).status, 405);
    const preflight = await send(undefined, null, {method:'OPTIONS', headers:{
      Origin:'http://localhost:3000', 'Access-Control-Request-Method':'GET', 'Access-Control-Request-Headers':'authorization',
    }});
    assert.equal(preflight.status, 204);
    assert.deepEqual(calls, []);
    const response = await send();
    assert.equal(response.status,200);
    assert.equal(response.headers.get('cache-control'),'no-store');
    const json = await response.json();
    assert.equal(json.source,'youtube_data_api');
    assert.equal(json.scope,'public_top_level_video_comments');
    assert.equal(json.video_id,VIDEO);
    assert.equal(json.video_url,'https://www.youtube.com/watch?v='+VIDEO);
    assert.ok(Number.isFinite(Date.parse(json.fetched_at)));
    assert.equal(json.more_available,true);
    assert.deepEqual(json.comments,[{id:'fixture-comment',author:'Fixture Author',text:'One <two> \u05e9\u05dc\u05d5\u05dd',published_at:'2026-12-16T12:00:00Z',reply_count:2}]);
    assert.equal(JSON.stringify(json).includes(KEY),false);
    assert.equal(JSON.stringify(json).includes('fixture-private-page-token'),false);
    const [[videoUrl,videoOpts],[url,options]] = calls;
    assert.equal(videoUrl.origin, 'https://youtube.googleapis.com');
    assert.equal(videoUrl.pathname, '/youtube/v3/videos');
    assert.equal(videoUrl.searchParams.get('id'), VIDEO);
    assert.equal(videoUrl.searchParams.get('part'), 'status');
    assert.equal(videoOpts.headers['X-Goog-Api-Key'], KEY);
    assert.equal(url.origin,'https://youtube.googleapis.com');
    assert.equal(url.pathname,'/youtube/v3/commentThreads');
    assert.equal(url.searchParams.get('videoId'),VIDEO);
    assert.equal(url.searchParams.get('textFormat'),'plainText');
    assert.equal(url.searchParams.get('moderationStatus'),'published');
    assert.equal(url.searchParams.get('order'),'time');
    assert.equal(url.searchParams.get('maxResults'),'25');
    assert.equal(url.searchParams.has('key'),false);
    assert.equal(options.headers['X-Goog-Api-Key'],KEY);
    assert.equal(options.method,'GET');
    assert.equal(options.redirect,'error');
  });
});

test('empty, disabled video, quota and transient provider failures are different outcomes', async () => {
  await harness(async ({send,upstream}) => {
    upstream(() => Response.json({items:[]}));
    const empty = await send();
    assert.equal(empty.status,200);
    assert.deepEqual((await empty.json()).comments,[]);
  });
  for (const [reason,status,expected] of [
    ['commentsDisabled',403,'youtube_comments_disabled'],
    ['quotaExceeded',429,'youtube_comments_quota'],
    ['refused',503,'youtube_comments_setup'],
    ['videoNotFound',404,'youtube_video_unavailable'],
  ]) await harness(async ({send,upstream}) => {
    upstream(() => Response.json({error:{message:'do not relay '+KEY,errors:[{reason}]}},{
      status:reason==='videoNotFound'?404:403
    }));
    const result = await send();
    assert.equal(result.status,status);
    const json = await result.json();
    assert.equal(json.code,expected);
    assert.equal(JSON.stringify(json).includes(KEY),false);
  });
  await harness(async ({send,upstream}) => {
    upstream(() => { throw new DOMException('unknown '+KEY, 'TimeoutError'); });
    const response=await send();
    assert.equal(response.status,504);
    assert.equal((await response.json()).code,'youtube_comments_timeout');
    upstream(() => new Response('x'.repeat(2 * 1024 * 1024 + 1), {headers:{'Content-Type':'application/json'}}));
    assert.equal((await send()).status,502);
  });
});

test('mismatched upstream data and logout during a read do not leak comments', async () => {
  await harness(async ({send,upstream}) => {
    for (const items of [[item(OTHER)],[item(VIDEO,OTHER)],[item(),item()]]) {
      upstream(() => Response.json({items}));
      assert.equal((await send()).status,502);
    }
  });
  await harness(async ({send,upstream,db}) => {
    upstream(() => {
      db.prepare('UPDATE users SET token_version=1 WHERE id=1').run();
      return page();
    });
    const revoked = await send();
    assert.equal(revoked.status,401);
    assert.equal((await revoked.text()).includes('fixture-comment'),false);
  });
});

test('YouTube must identify the exact video as public before the comments request', async () => {
  await harness(async ({send,calls,visibility}) => {
    for (const status of ['unlisted','private']) {
      visibility(() => videoPage(status));
      const r = await send();
      assert.equal(r.status,404);
      assert.equal((await r.json()).code,'youtube_video_unavailable');
    }
    visibility(() => videoPage('public', OTHER));
    assert.equal((await send()).status,502);
    assert.equal(calls.length,3);
    assert.ok(calls.every(([url])=>url.pathname.endsWith('/videos')));
  });
});

test('a small account-wide limit stops excess quota use', async () => {
  await harness(async ({send,calls}) => {
    for (let n=0;n<3;n++) assert.equal((await send()).status,200);
    assert.equal((await send()).status,429);
    assert.equal(calls.length,6);
  });
});
