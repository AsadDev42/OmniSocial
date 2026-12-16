const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const JSZip=require('jszip');
const {openDb}=require('../src/db');
const {createApp}=require('../src/app');
const {snapshotDigest}=require('../src/analytics-report');

let db, server, base, token, other, providerCalls=0;
const selected=[
  ['2024-02-29','Threads','@selected-account',20,200,null,5,'manual'],
  ['2024-02-29','Instagram','@selected-account',45,0,5,3,'manual'],
  ['2024-02-28','Instagram','selected-account',10,null,null,null,'manual'],
].map(([date,platform,account,followers,reach,engagement,posts_count,source])=>
  ({date,platform,account,followers,reach,engagement,posts_count,source}));
const query=patch=>new URLSearchParams({from:'2024-02-28',to:'2024-02-29',sort:'new',
  accounts:JSON.stringify([['Instagram','SELECTED-ACCOUNT'],['Threads','@selected-account']]),...patch});
const request=(ext,q,actor=token)=>fetch(base+'/api/analytics/export.'+ext+'?'+q,
  {headers:actor?{Authorization:'Bearer '+actor}:{}});
const contentLines=async response=>(await response.text()).trimEnd().split('\n').slice(1);

before(async()=>{
  db=openDb(':memory:');
  const app=createApp(db,{jwtSecret:'synthetic-multi-account-tests',
    fetchImpl:async()=>{providerCalls++;throw Error('Provider calls are not allowed in this test');}});
  await new Promise(resolve=>{server=app.listen(0,'127.0.0.1',resolve);});
  base='http://127.0.0.1:'+server.address().port;
  async function register(name){
    const res=await fetch(base+'/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({email:name+'@example.invalid',password:'synthetic-account-run-123'})});
    assert.equal(res.status,201);return res.json();
  }
  const owner=await register('scope-batch'), outsider=await register('scope-other');
  token=owner.token;other=outsider.token;
  const save=db.prepare('INSERT INTO stats(user_id,date,platform,account,followers,reach,engagement,posts_count,source) VALUES(?,?,?,?,?,?,?,?,?)');
  for(const row of selected.slice().reverse())save.run(owner.user.id,...Object.values(row));
  for(const [date,platform,account,followers] of [
    ['2024-02-29','Instagram','',9000],
    ['2024-02-29','Instagram','@selected-account-north',9001],
    ['2024-02-29','Bluesky','@selected-account',9002],
    ['2024-02-27','Instagram','@selected-account',9003],
    ['2024-03-01','Threads','@selected-account',9004],
  ]) save.run(owner.user.id,date,platform,account,followers,null,null,null,'manual');
  save.run(outsider.user.id,'2024-02-29','Threads','@selected-account',9010,null,null,null,'manual');
});
after(async()=>{
  await new Promise(resolve=>server.close(resolve));db.close();
  assert.equal(providerCalls,0);
});

test('CSV: exact Personal scope across same-handle networks, same-day order and null vs zero',async()=>{
  const csv=await request('csv',query());
  assert.equal(csv.status,200);
  assert.deepEqual(await contentLines(csv),[
    "2024-02-29,Threads,'@selected-account,20,200,,5,manual",
    "2024-02-29,Instagram,'@selected-account,45,0,5,3,manual",
    "2024-02-28,Instagram,selected-account,10,,,,manual",
  ]);
  const within=await contentLines(await request('csv',query({platform:'Instagram',q:'@SELECTED-ACCOUNT',sort:'reach'})));
  assert.deepEqual(within,[
    "2024-02-29,Instagram,'@selected-account,45,0,5,3,manual",
    "2024-02-28,Instagram,selected-account,10,,,,manual",
  ]);
  const empty=await contentLines(await request('csv',query({platform:'Bluesky'})));
  assert.deepEqual(empty,[]);
  assert.deepEqual(await contentLines(await request('csv',query(),other)),[
    "2024-02-29,Threads,'@selected-account,9010,,,,manual",
  ]);
  assert.equal((await request('csv',query(),null)).status,401);
});

test('Markdown, PowerPoint and Excel retain subset scope and reviewed digest; no wrong-account attachment',async()=>{
  const filters=query({snapshot:snapshotDigest(selected)});
  const md=await request('md',filters);
  assert.equal(md.status,200);
  const document=await md.text();
  assert.match(document,/Platform: Selected networks/);
  assert.match(document,/Account: 2 selected accounts/);
  assert.match(document,/\| Followers \| 65 \| 2 of 2 \|/);
  assert.deepEqual(document.split('\n').filter(line=>line.startsWith('| 2024-')),[
    '| 2024-02-29 | Threads | @selected-account | 20 | 200 | — | 5 | manual |',
    '| 2024-02-29 | Instagram | @selected-account | 45 | 0 | 5 | 3 | manual |',
    '| 2024-02-28 | Instagram | selected-account | 10 | — | — | — | manual |',
  ]);
  const deck=await request('pptx',filters);
  assert.equal(deck.status,200);
  const pptx=await JSZip.loadAsync(await deck.arrayBuffer());
  const firstSlide=await pptx.file('ppt/slides/slide1.xml').async('string');
  assert.match(firstSlide,/Selected networks · 2 selected accounts/);
  const secondSlide=await pptx.file('ppt/slides/slide2.xml').async('string');
  assert.match(secondSlide,/Threads/);
  assert.match(secondSlide,/Instagram/);
  assert.doesNotMatch(secondSlide,/900[0-4]|9010|Bluesky|account-north/);
  const spreadsheet=await request('xlsx',filters);
  assert.equal(spreadsheet.status,200);
  const book=await JSZip.loadAsync(await spreadsheet.arrayBuffer());
  assert.match(await book.file('xl/worksheets/sheet1.xml').async('string'),/2 selected accounts/);
  const sheet=await book.file('xl/worksheets/sheet2.xml').async('string');
  assert.match(sheet,/<c r="E3"[^>]* t="n"><v>0<\/v><\/c>/);
  assert.doesNotMatch(sheet,/<c r="E4"[^>]* t="n"|900[0-4]|9010|Bluesky|account-north/);
  for(const ext of ['md','pptx','xlsx']){
    const changed=await request(ext,query({snapshot:'a'.repeat(64)}));
    assert.equal(changed.status,409);
    assert.equal(changed.headers.get('content-disposition'),null);
    const wrongOwner=await request(ext,filters,other);
    assert.equal(wrongOwner.status,409);
    assert.equal(wrongOwner.headers.get('content-disposition'),null);
  }
});

test('Subset input uses a bounded distinct named scope and never replaces the legacy explicit total',async()=>{
  for(const accounts of [
    'invalid', '[["Threads",""]]', '[["Instagram","a"],["Threads",""]]',
    '[["Instagram","a"],["instagram","@A"]]',
    '[["Instagram","a"],["Unknown network","a"]]',
    JSON.stringify(Array.from({length:11},(_,n)=>['Instagram','acct-'+n])),
  ]) assert.equal((await request('csv',query({accounts}))).status,400);
  assert.equal((await request('csv',query({account:'@selected-account'}))).status,400);
  assert.equal((await request('csv',query()+'&accounts=%5B%5D')).status,400);
  const total=await contentLines(await request('csv',
    'platform=Instagram&account=&from=2024-02-29&to=2024-02-29'));
  assert.deepEqual(total,["2024-02-29,Instagram,,9000,,,,manual"]);
});
