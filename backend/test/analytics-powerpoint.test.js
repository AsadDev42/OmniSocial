const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {createHash, randomBytes} = require('node:crypto');
const JSZip = require('jszip');
const {openDb} = require('../src/db');
const {createApp} = require('../src/app');

const mime = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const endpoint = '/api/analytics/export.pptx';
const expected = [
  ['2024-02-28','Instagram','@Équipe',10,0,null,1,'manual'],
  ['2024-02-29','Instagram','@Équipe',15,null,0,null,'api'],
];
let db, server, base, owner, other, insert, providerRequests = 0;
const snapshot = rows => createHash('sha256').update(JSON.stringify(rows)).digest('hex');
const query = (filters, rows) => new URLSearchParams({...filters,snapshot:snapshot(rows)});
const filters = {platform:'Instagram',account:'e\u0301quipe',q:'quipe',from:'2024-02-28',to:'2024-02-29',sort:'reach'};
const request = (params, bearer=owner.token) => fetch(base+endpoint+'?'+params, {
  headers: bearer ? {Authorization:'Bearer '+bearer} : {}
});
async function register(email) {
  const result = await fetch(base+'/api/auth/register',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({email,password:'synthetic-powerpoint-321'})
  });
  assert.equal(result.status,201);
  return await result.json();
}
const xmlText = xml => [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map(m=>m[1]);
async function unzipReport(result) {
  assert.equal(result.status,200);
  assert.equal(result.headers.get('content-type'),mime);
  assert.equal(result.headers.get('content-disposition'),'attachment; filename="omnisocial-analytics.pptx"');
  assert.equal(result.headers.get('cache-control'),'no-store');
  assert.equal(result.headers.get('x-content-type-options'),'nosniff');
  const zip = await JSZip.loadAsync(await result.arrayBuffer(), {checkCRC32:true});
  const manifest = await zip.file('[Content_Types].xml').async('string');
  assert.match(manifest,/presentationml\.presentation\.main\+xml/);
  const files = Object.values(zip.files).filter(entry=>!entry.dir).map(entry=>entry.name);
  assert.ok(files.every(f=>!/(?:vbaProject|activeX|embeddings|ppt\/media)/i.test(f)));
  for(const f of files.filter(x=>x.endsWith('.rels'))) {
    assert.doesNotMatch(await zip.file(f).async('string'),/TargetMode="External"|relationships\/hyperlink/);
  }
  const paths = files.filter(f=>/^ppt\/slides\/slide\d+\.xml$/.test(f))
    .sort((a,b)=>Number(a.match(/(\d+)\.xml/)[1])-Number(b.match(/(\d+)\.xml/)[1]));
  return await Promise.all(paths.map(path=>zip.file(path).async('string')));
}
const observationHeader = ['Date','Platform','Account','Followers','Reach','Engagement','Posts','Source'];
function tableRows(xml) {
  const table=xml.match(/<a:tbl>(.*?)<\/a:tbl>/s);
  assert.ok(table,'Expected an editable PowerPoint table');
  return [...table[1].matchAll(/<a:tr [^>]*>(.*?)<\/a:tr>/gs)].map(m=>xmlText(m[1]));
}

before(async()=>{
  db=openDb(':memory:');
  const app=createApp(db,{jwtSecret:randomBytes(32).toString('hex'),fetchImpl:async()=>{
    providerRequests++;throw Error('Unexpected provider request');
  }});
  await new Promise(resolve=>{server=app.listen(0,'127.0.0.1',resolve);});
  base='http://127.0.0.1:'+server.address().port;
  owner=await register('presentation-owner@example.invalid');
  other=await register('presentation-other@example.invalid');
  insert=db.prepare('INSERT INTO stats(user_id,date,platform,account,followers,reach,engagement,posts_count,source) VALUES(?,?,?,?,?,?,?,?,?)');
  for(const tuple of [
    ...expected,
    ['2024-02-27','Instagram','@Équipe',8055,null,null,null,'manual'],
    ['2024-02-29','Instagram','@ÉquipeStudio',40,30,20,10,'manual'],
    ['2024-02-29','Instagram','',4090,390,10,4,'manual'],
    ['2024-02-29','TikTok','@Équipe',8066,null,null,null,'manual'],
    ['2024-03-01','Instagram','@Équipe',8077,null,null,null,'manual'],
  ]) insert.run(owner.user.id,...tuple);
  insert.run(other.user.id,'2024-02-29','Instagram','@Équipe',8099,12,13,14,'manual');
});
after(async()=>{
  await new Promise(resolve=>server.close(resolve));db.close();
  assert.equal(providerRequests,0);
});

test('PowerPoint accepts only owner-bound exact scope and an explicit preview digest',async()=>{
  assert.equal((await request(query(filters,expected),null)).status,401);
  for(const suffix of ['user_id=1','workspace_id=2','account=a&account=b','snapshot=invalid',
    'snapshot='+snapshot(expected)+'&days=7&from=2024-02-28']) {
    assert.equal((await request(suffix)).status,400,suffix);
  }
  assert.equal((await request(new URLSearchParams(filters))).status,400);
  const missing=await request(query({platform:'TikTok',account:'no-such-handle'},[]));
  assert.equal(missing.status,404);
  assert.equal(missing.headers.get('content-disposition'),null);
  const stale=await request(query(filters,expected),other.token);
  assert.equal(stale.status,409);
  assert.equal(stale.headers.get('content-disposition'),null);
  assert.equal((await stale.json()).code,'report_changed');
  const preflight=verb=>fetch(base+endpoint,{method:'OPTIONS',headers:{
    Origin:'http://localhost:3000','Access-Control-Request-Method':verb,
    'Access-Control-Request-Headers':'authorization,content-type'
  }});
  assert.equal((await preflight('GET')).status,204);
  assert.equal((await preflight('POST')).status,405);
});

test('PowerPoint preserves selected dates, stable sort, exact numbers, provenance and editability',async()=>{
  const [summary,observations,...rest]=await unzipReport(await request(query(filters,expected)));
  assert.equal(rest.length,0);
  assert.match(summary,/2024-02-28 to 2024-02-29/);
  assert.match(summary,/Karachi time/);
  assert.match(summary,/7-day snapshots/);
  assert.match(observations,/No provider was refreshed or verified/);
  assert.doesNotMatch(summary+observations,/8055|8066|8077|8099|4090|Studio|example\.invalid|TikTok/);
  assert.deepEqual(tableRows(observations),[
    observationHeader,
    ['2024-02-28','Instagram','@Équipe','10','0','—','1','Manual record'],
    ['2024-02-29','Instagram','@Équipe','15','—','0','—','Provider record'],
  ]);
  assert.deepEqual(tableRows(summary).slice(1),[
    ['Followers','15','1 of 1'],['Reach','—','0 of 1'],['Engagement','0','1 of 1'],['Posts','—','0 of 1'],
  ]);
});

test('PowerPoint keeps platform totals as observations without double-counting named accounts',async()=>{
  const day='2024-02-29',rows=[
    [day,'Instagram','',4090,390,10,4,'manual'],
    [day,'Instagram','@ÉquipeStudio',40,30,20,10,'manual'],
    expected[1],
  ];
  const [sum,table]=await unzipReport(await request(query({platform:'Instagram',from:day,to:day},rows)));
  assert.deepEqual(tableRows(sum)[1],['Followers','55','2 of 2']);
  assert.match(sum,/excluded from the summary/);
  assert.deepEqual(tableRows(table)[1],[day,'Instagram','Platform total','4090','390','10','4','Manual record']);
  const [only]=await unzipReport(await request(query({platform:'Instagram',account:'',from:day,to:day},rows.slice(0,1))));
  assert.deepEqual(tableRows(only)[1],['Followers','4090','1 of 1']);
});

test('PowerPoint paginates all observations and returns a useful limit without silent truncation',async()=>{
  const handle='Long account '+ 'W'.repeat(107);
  const inert='Studio <design> & https://example.invalid/';
  const rows=[];
  for(let d=1;d<=18;d++) {
    const row=['2025-02-'+String(d).padStart(2,'0'),'Threads',d===4?inert:handle,100+d,0,null,5,'manual'];
    insert.run(owner.user.id,...row);rows.unshift(row);
  }
  const [, ...pages]=await unzipReport(await request(query({platform:'Threads'},rows)));
  assert.ok(pages.length>1);
  const data=pages.flatMap(xml=>{
    assert.deepEqual(tableRows(xml)[0],observationHeader);
    return tableRows(xml).slice(1);
  });
  assert.deepEqual(data.map(r=>[r[0],r[3]]),rows.map(r=>[r[0],String(r[3])]));
  assert.match(pages.join(''),/Studio &lt;design&gt; &amp; https:\/\/example\.invalid\//);
  for(let i=0;i<241;i++) {
    const date=new Date(Date.UTC(2023,0,i+1)).toISOString().slice(0,10);
    insert.run(owner.user.id,date,'Mastodon','@many',i,0,null,null,'manual');
  }
  const large=await request(query({platform:'Mastodon'},[]));
  assert.equal(large.status,413);
  assert.equal(large.headers.get('content-disposition'),null);
  assert.equal((await large.json()).code,'report_too_large');
});


test('PowerPoint reserves slide space for wrapped platform labels even with short handles',async()=>{
  const rows=[];
  for(let day=1;day<=12;day++) {
    const row=['2025-07-'+String(day).padStart(2,'0'),'Google Business Profile','@a',day,0,null,null,'manual'];
    insert.run(owner.user.id,...row);rows.unshift(row);
  }
  const [, ...pages]=await unzipReport(await request(query({platform:'Google Business Profile'},rows)));
  assert.ok(pages.length>=2);
  assert.equal(pages.flatMap(tableRows).filter(r=>r[1]==='Google Business Profile').length,12);
  for(const xml of pages) {
    const [, ...heights]=[...xml.matchAll(/<a:tr h="(\d+)">/g)].map(m=>Number(m[1])/914400);
    assert.ok(heights.length&&heights.every(h=>h>=0.6));
    assert.ok(heights.reduce((sum,h)=>sum+h,0)<=4.55);
  }
});
