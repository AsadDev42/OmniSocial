const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {createHash, randomBytes} = require('node:crypto');
const {openDb} = require('../src/db');
const {createApp} = require('../src/app');

let db, server, origin, token, other, providerRequests = 0;
const endpoint = '/api/analytics/export.md';
const filter = 'platform=Instagram&from=2024-02-28&to=2024-02-29&account=Equipe&q=equip&sort=reach';
const expected = [
  ['2024-02-28','Instagram','@Equipe',10,0,null,1,'manual'],
  ['2024-02-29','Instagram','@Equipe',15,null,0,null,'manual'],
];
const digest = createHash('sha256').update(JSON.stringify(expected)).digest('hex');
const request = (query, bearer=token) => fetch(origin+endpoint+'?'+query, {
  headers: bearer ? {Authorization:'Bearer '+bearer} : {}
});
async function post(path, body, bearer){
  const r = await fetch(origin+path, {method:'POST',body:JSON.stringify(body),headers:{
    'Content-Type':'application/json', ...(bearer ? {Authorization:'Bearer '+bearer} : {})
  }});
  assert.equal(r.status,201);
  return r.json();
}
before(async()=>{
  db = openDb(':memory:');
  const app = createApp(db, {jwtSecret:randomBytes(32).toString('hex'),
    fetchImpl:async()=>{providerRequests++;throw Error('Unexpected provider request');}});
  await new Promise(resolve=>{server=app.listen(0,'127.0.0.1',resolve);});
  origin='http://127.0.0.1:'+server.address().port;
  const signUp = email=>post('/api/auth/register',{email,password:'synthetic-report-123'});
  ({token}=await signUp('report@example.invalid'));
  ({token:other}=await signUp('other-report@example.invalid'));
  for(const [date,platform,account,followers,reach,engagement,posts_count] of [
    ...expected,
    ['2024-02-27','Instagram','@Equipe',8001,null,null,null],
    ['2024-03-01','Instagram','@Equipe',8002,null,null,null],
    ['2024-02-29','Instagram','@EquipeStudio',25,10,0,5],
    ['2024-02-29','Instagram','',4000,4000,4000,4000],
    ['2024-02-29','TikTok','@Equipe',8003,null,null,null],
  ]) await post('/api/analytics',{date,platform,account,followers,reach,engagement,posts_count},token);
  await post('/api/analytics',{date:'2024-02-29',platform:'Instagram',account:'@Equipe',followers:9999},other);
});
after(async()=>{
  await new Promise(resolve=>server.close(resolve));db.close();
  assert.equal(providerRequests,0);
});

test('Markdown is authenticated, scoped to Personal, and preflights as GET only',async()=>{
  assert.equal((await request(filter,null)).status,401);
  const preflight=method=>fetch(origin+endpoint,{method:'OPTIONS',headers:{
    Origin:'http://localhost:3000','Access-Control-Request-Method':method,
    'Access-Control-Request-Headers':'authorization,content-type'
  }});
  assert.equal((await preflight('GET')).status,204);
  assert.equal((await preflight('POST')).status,405);
  const text=await (await request(filter,other)).text();
  assert.match(text,/9999/);
  assert.doesNotMatch(text,/2024-02-28 \| Instagram/);
  for(const q of ['user_id=1','workspace_id=1','sort=a','account=a&account=b',
    'from=2024-02-30','from=2024-03-01&to=2024-02-29','snapshot=abc','account[]=a']){
    assert.equal((await request(q)).status,400,q);
  }
});

test('Markdown preserves exact dated observations, source, zeros and blanks without changing CSV',async()=>{
  const r=await request(filter+'&snapshot='+digest);
  assert.equal(r.status,200);
  assert.match(r.headers.get('content-type'),/^text\/markdown; charset=utf-8$/i);
  assert.equal(r.headers.get('content-disposition'),'attachment; filename="omnisocial-analytics.md"');
  assert.equal(r.headers.get('cache-control'),'no-store');
  assert.equal(r.headers.get('x-content-type-options'),'nosniff');
  const md=await r.text();
  assert.match(md,/2024-02-28 to 2024-02-29/);
  assert.match(md,/Karachi/);
  assert.doesNotMatch(md,/9999|800[123]|EquipeStudio|TikTok|4000|example\.invalid|user_id/);
  assert.deepEqual(md.split('\n').filter(line=>line.startsWith('| 2024-')),[
    '| 2024-02-28 | Instagram | @Equipe | 10 | 0 | — | 1 | manual |',
    '| 2024-02-29 | Instagram | @Equipe | 15 | — | 0 | — | manual |',
  ]);
  const csv=await fetch(origin+'/api/analytics/export.csv?'+filter,{headers:{Authorization:'Bearer '+token}});
  assert.equal(await csv.text(),"date,platform,account,followers,reach,engagement,posts,source\n2024-02-28,Instagram,'@Equipe,10,0,,1,manual\n2024-02-29,Instagram,'@Equipe,15,,0,,manual\n");
});

test('Markdown excludes overlapping totals, supports explicit totals and rejects missing or stale records',async()=>{
  const scope='platform=Instagram&from=2024-02-29&to=2024-02-29';
  const all=await (await request(scope)).text();
  assert.match(all,/\| Followers \| 40 \| 2 of 2 \|/);
  assert.match(all,/\| 2024-02-29 \| Instagram \| Platform total \| 4000/);
  const totals=await (await request(scope+'&account=')).text();
  assert.match(totals,/\| Followers \| 4000 \| 1 of 1 \|/);
  assert.doesNotMatch(totals,/Equipe/);
  const none=await request(scope+'&account=absent');
  assert.equal(none.status,404);
  assert.equal(none.headers.get('content-disposition'),null);
  const stale=await request(filter+'&snapshot='+digest,other);
  assert.equal(stale.status,409);
  assert.equal(stale.headers.get('content-disposition'),null);
  assert.equal((await stale.json()).code,'report_changed');
});

test('Markdown treats legacy account values as data, never HTML, images or table syntax',async()=>{
  const id=db.prepare('SELECT id FROM users WHERE email=?').get('report@example.invalid').id;
  db.prepare('INSERT INTO stats(user_id,platform,date,account,followers) VALUES(?,?,?,?,?)')
    .run(id,'Threads','2024-02-29','![x](https://example.invalid) | <b>Text</b>\n# X',3);
  const r=await request('platform=Threads');
  assert.equal(r.status,200);
  const text=await r.text();
  assert.match(text,/Text/);
  assert.doesNotMatch(text,/!\[|https:|<b>|\n# X/);
  const row=text.split('\n').find(s=>s.startsWith('| 2024-02-29 |'));
  assert.equal(row.split('|').length,10);
});

test('an @handle query keeps decorated and bare spellings in the same exact dated report',async()=>{
  const observations = [
    ['2024-02-28','Instagram','ÉditFixture',10,null,null,null,'manual'],
    ['2024-02-29','Instagram','@ÉDITFIXTURE',20,0,null,null,'manual'],
  ];
  for(const [date,platform,account,followers,reach,engagement,posts_count] of [
    ...observations,
    ['2024-02-27','Instagram','EditFixture',701,null,null,null],
    ['2024-02-29','Instagram','@ÉditFixture_North',702,null,null,null],
    ['2024-02-29','Threads','@ÉditFixture',703,null,null,null],
  ]) await post('/api/analytics',{date,platform,account,followers,reach,engagement,posts_count},token);
  const selected = new URLSearchParams({
    platform:'Instagram',account:'ÉDITFIXTURE',
    from:'2024-02-28',to:'2024-02-29',sort:'reach'
  });
  const headers = {Authorization:'Bearer '+token};
  const csv = async filters => {
    const response = await fetch(origin+'/api/analytics/export.csv?'+filters,{headers});
    assert.equal(response.status,200);
    return (await response.text()).trimEnd().split('\n').slice(1);
  };
  const matching = [
    "2024-02-29,Instagram,'@ÉDITFIXTURE,20,0,,,manual",
    "2024-02-28,Instagram,ÉditFixture,10,,,,manual",
  ];
  for(const query of ['@EDITFIXTURE','＠éditfixture']){
    selected.set('q',query);
    assert.deepEqual(await csv(selected),matching);
    const hash = createHash('sha256').update(JSON.stringify(observations.slice().reverse())).digest('hex');
    const response = await request(selected+'&snapshot='+hash);
    assert.equal(response.status,200);
    const report = await response.text();
    assert.match(report,/\| Followers \| 20 \| 1 of 1 \|/);
    assert.match(report,/\| 2024-02-28 \| Instagram \| ÉditFixture \| 10 /);
    assert.doesNotMatch(report,/70[123]|_North|Threads/);
  }
  selected.set('q','@');
  assert.deepEqual(await csv(selected), matching.slice(0,1));
  selected.set('q','manual record');
  assert.deepEqual(await csv(selected), matching);
});
