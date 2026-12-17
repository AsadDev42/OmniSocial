const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { createHash } = require('node:crypto');
const { openDb, MIGRATIONS } = require('../src/db');
const { createApp } = require('../src/app');
const { historicalDb } = require('./historical-db-fixture');

test('existing feedback links and comments survive the additive version migration', t => {
  const folder = mkdtempSync(path.join(tmpdir(), 'omni-review-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const file = path.join(folder, 'story.sqlite');
  const beforeReview=MIGRATIONS.findIndex(sql => sql.includes('ALTER TABLE share_links ADD COLUMN review_binding'));
  assert.ok(beforeReview>0);
  const db=historicalDb(file,beforeReview);
  db.prepare("INSERT INTO users (email,password_hash) VALUES ('fixture@example.invalid','fixture')").run();
  db.prepare("INSERT INTO posts (user_id,platform,text) VALUES (1,'Instagram','Legacy post')").run();
  db.prepare("INSERT INTO share_links (post_id,user_id,token_hash,expires_at,feedback_only) VALUES (1,1,?,'2090-01-01T00:00:00Z',1)")
    .run(createHash('sha256').update('fictional-legacy-link').digest('hex'));
  db.prepare("INSERT INTO share_comments (share_id,body,decision) VALUES (1,'Legacy feedback','comment')").run();
  db.close();
  const opened = openDb(file);
  const link = opened.prepare('SELECT review_binding, feedback_only, post_id, revoked FROM share_links').get();
  assert.equal(link.review_binding, null);
  assert.equal(link.feedback_only, 1);
  assert.equal(link.post_id, 1);
  assert.equal(link.revoked, 0);
  assert.equal(opened.prepare('SELECT body FROM share_comments').get().body, 'Legacy feedback');
  opened.close();
});

test('feedback binds to effective content and Carousel revisions, not queue status', async t => {
  const db = openDb(':memory:');
  const server = await new Promise(resolve => {
    const node = createApp(db, { jwtSecret: 'synthetic-test-only', registrationOpen: true })
      .listen(0, '127.0.0.1', () => resolve(node));
  });
  t.after(() => { server.close(); db.close(); });
  const req = async (method, route, payload, token) => {
    const result = await fetch('http://127.0.0.1:' + server.address().port + route, {
      method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
    });
    return { status: result.status, body: await result.json(), headers: result.headers };
  };
  const session = async name => {
    const result = await req('POST','/api/auth/register',{ email: name+'@example.invalid', password:'fixture-Only-9846!' });
    assert.equal(result.status, 201, JSON.stringify(result.body));
    return result.body.token;
  };
  const owner = await session('fictional-owner'), editor = await session('fictional-editor');
  const workspace = db.prepare('SELECT id FROM workspaces WHERE owner_id=1').get().id;
  db.prepare("INSERT INTO workspace_members (workspace_id,user_id,email,role,status) VALUES (?,2,'fictional-editor@example.invalid','editor','active')").run(workspace);
  const makePost = async fields => {
    const reply = await req('POST','/api/posts',{
      platform:'X (Twitter)', account:'@fictional', workspace_id:workspace, status:'review',
      text:'Original caption', variants:JSON.stringify({'X (Twitter)':'Reviewed text','Threads':'Unused variation'}),
      comment:'First comment', date:'2090-04-15', time:'12:30', timezone:'UTC',
      ...fields,
    },editor);
    assert.equal(reply.status,201,JSON.stringify(reply.body));
    return '/api/posts/' + reply.body.id;
  };
  const post = await makePost();
  const share = async target => {
    const result=await req('POST',target+'/share',{days:1,feedback_only:true},owner);
    assert.equal(result.status,201,JSON.stringify(result.body));
    assert.equal(result.body.review_version,'current');
    assert.equal(result.headers.get('cache-control'),'no-store');
    return { link:'/api/share/'+result.body.token, id:result.body.id };
  };
  const initial = await share(post);
  const inspect = async (expected='Reviewed text') => {
    const result=await req('GET',initial.link);
    assert.equal(result.status,200,JSON.stringify(result.body));
    assert.equal(result.body.post.text,expected);
    assert.equal(result.body.may_change_status,false);
    assert.ok(!JSON.stringify(result.body).includes('review_binding'));
  };
  await inspect();
  const client=await req('POST',initial.link+'/comment',{decision:'approve',body:'Approved prior version'});
  assert.equal(client.body.approved_applied,false);
  assert.equal(client.body.post_status,'review');
  const inlineNote=await req('POST',initial.link+'/comments',{
    anchor_start:0,anchor_end:8,quote_text:'Reviewed',author_name:'Fictional client',
    body:'Exact inline feedback',
  });
  assert.equal(inlineNote.status,201);
  const metadata=(await req('GET','/api/share-links',undefined,owner)).body.share_links.find(l=>l.id===initial.id);
  assert.equal(metadata.comments,1);
  assert.equal(metadata.inline_comments,1);
  assert.ok(!JSON.stringify(metadata).includes('Exact inline feedback'));
  const denied=(await req('GET','/api/share-links/'+initial.id+'/comments',undefined,editor));
  assert.equal(denied.status,404);
  assert.ok(!JSON.stringify(denied.body).includes('Exact inline feedback'));
  const reviewDecisionVersion=(await req('GET','/api/posts?status=review',undefined,owner))
    .body.posts.find(row=>row.id===Number(post.split('/').at(-1))).review_decision_version;
  const approved=await req('POST',post+'/review-decision',{decision:'approve',review_decision_version:reviewDecisionVersion},owner);
  assert.equal(approved.status,200,JSON.stringify(approved.body));
  await inspect();
  // Changes to an unused platform variant and internal result counters do not
  // invalidate the exact deliverable presented on this link.
  const save=async patch=>{
    const result=await req('PUT',post,patch,owner);
    assert.equal(result.status,200,JSON.stringify(result.body));
  };
  await save({variants:JSON.stringify({'Threads':'Different unused variation','X (Twitter)':'Reviewed text'}),result_reach:55});
  await inspect();
  const expiredView=async link=>{
    const stale=await req('GET',link);
    assert.equal(stale.status,409);
    assert.deepEqual(Object.keys(stale.body).sort(),['code','error']);
    assert.equal(stale.body.code,'review_changed');
    const late=await req('POST',link+'/comment',{decision:'changes',body:'Feedback cannot target a changed review'});
    assert.equal(late.status,409);
  };
  await save({variants:JSON.stringify({'X (Twitter)':'Updated destination caption'})});
  await expiredView(initial.link);
  const historical=await req('GET','/api/share-links/'+initial.id+'/comments',undefined,owner);
  assert.equal(historical.body.share_link.review_version,'changed');
  assert.equal(historical.body.share_link.active,false);
  assert.equal(historical.body.share_link.post.text,'');
  assert.deepEqual(historical.body.comments.map(x=>x.body),['Approved prior version']);
  assert.deepEqual(historical.body.inline_comments.map(({body,quote_text,author_name})=>[body,quote_text,author_name]),
    [['Exact inline feedback','Reviewed','Fictional client']]);
  assert.equal(historical.headers.get('cache-control'),'no-store');
  assert.ok(!JSON.stringify(historical.body).includes(initial.link.split('/').at(-1)));
  assert.equal((await req('GET','/api/share-links',undefined,editor)).body.total,0);
  // A version-bound link points to exact content. Restoring the same scalar
  // deliverable makes it match again if the link hasn't expired or been revoked.
  await save({variants:JSON.stringify({'X (Twitter)':'Reviewed text'})});
  await inspect();
  const separate=await share(post);
  const separateHistory=await req('GET','/api/share-links/'+separate.id+'/comments',undefined,owner);
  assert.equal(separateHistory.body.share_link.inline_comments,0);
  assert.deepEqual(separateHistory.body.inline_comments,[]);
  for (const patch of [{date:'2090-04-16',time:'13:45',timezone:'Europe/London'},{media:'https://example.invalid/sample.png'},{comment:'Updated first comment'},{account:'@fictional_other'}]) {
    const previous=await share(post);
    await save(patch);
    await expiredView(previous.link);
  }

  const carousel=await makePost({platform:'Instagram',post_type:'carousel',variants:'{}'});
  const slides=carousel+'/carousel-references';
  const picture={id:'open',name:'Opening',kind:'image',url:'https://example.invalid/open.png'};
  const ending={id:'end',name:'Ending',kind:'video',url:'https://example.invalid/end.webm'};
  const stored=await req('PUT',slides,{version:1,revision:0,items:[picture,ending]},owner);
  assert.equal(stored.status,200,JSON.stringify(stored.body));
  const before=await share(carousel);
  const view=await req('GET',before.link);
  assert.equal(view.body.carousel_slides_private,true);
  assert.ok(!JSON.stringify(view.body).includes(picture.url));
  assert.equal(view.body.may_change_status,false);
  assert.equal((await req('PUT',slides,{version:1,revision:1,items:[ending,picture]},owner)).status,200);
  await expiredView(before.link);

  const legacy=await req('POST',post+'/share',{days:1,feedback_only:false},owner);
  assert.equal(legacy.body.review_version,'legacy');
  await save({variants:JSON.stringify({'X (Twitter)':'Legacy keeps following current content'})});
  const legacyView=await req('GET','/api/share/'+legacy.body.token);
  assert.equal(legacyView.body.review_version,'legacy');
  assert.equal(legacyView.body.post.text,'Legacy keeps following current content');
});
