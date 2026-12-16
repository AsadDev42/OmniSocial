const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {createHash, randomBytes} = require('node:crypto');
const JSZip = require('jszip');
const {openDb} = require('../src/db');
const {createApp} = require('../src/app');

const endpoint='/api/analytics/export.xlsx';
const mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const selection={platform:'Instagram',account:'e\u0301quipe',q:'equipe',from:'2024-02-28',to:'2024-02-29',sort:'reach'};
const exact=[
  ['2024-02-28','Instagram','@Équipe',10,0,null,1,'manual'],
  ['2024-02-29','Instagram','@Équipe',15,null,0,null,'api'],
];
const digest=rows=>createHash('sha256').update(JSON.stringify(rows)).digest('hex');
const query=(filters,rows)=>new URLSearchParams({...filters,snapshot:digest(rows)});
let db, server, base, owner, other, insert, providerCalls=0;
const request=(q,token=owner.token)=>fetch(base+endpoint+'?'+q,{headers:token?{Authorization:'Bearer '+token}:{}});
const post=async email=>{
  const r=await fetch(base+'/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({email,password:'synthetic-excel-only-123'})});
  assert.equal(r.status,201);
  return r.json();
};

async function workbook(result) {
  assert.equal(result.status,200);
  assert.equal(result.headers.get('content-type'),mime);
  assert.equal(result.headers.get('content-disposition'),'attachment; filename="omnisocial-analytics.xlsx"');
  assert.equal(result.headers.get('cache-control'),'no-store');
  assert.equal(result.headers.get('x-content-type-options'),'nosniff');
  const zip=await JSZip.loadAsync(await result.arrayBuffer(),{checkCRC32:true});
  const files=Object.values(zip.files).filter(part=>!part.dir).map(part=>part.name).sort();
  assert.deepEqual(files,[
    '[Content_Types].xml','_rels/.rels','xl/_rels/workbook.xml.rels','xl/styles.xml','xl/workbook.xml',
    'xl/worksheets/sheet1.xml','xl/worksheets/sheet2.xml',
  ].sort());
  const xml=path=>zip.file(path).async('string');
  for(const path of files) assert.doesNotMatch(await xml(path),/TargetMode="External"|<hyperlink\b|<f(?:\s|>)/);
  const index=await xml('xl/workbook.xml');
  assert.match(index,/<sheet name="Overview"/);
  assert.match(index,/<sheet name="Observations"/);
  return [await xml('xl/worksheets/sheet1.xml'),await xml('xl/worksheets/sheet2.xml')];
}
const resolved=(xml,ref)=>xml.match(new RegExp('<c r="'+ref+'"[^>]*>.*?</c>','s'))?.[0];

before(async()=>{
  db=openDb(':memory:');
  const app=createApp(db,{jwtSecret:randomBytes(32).toString('hex'),fetchImpl:async()=>{
    providerCalls++;throw Error('No provider may be called for a report');
  }});
  await new Promise(resolve=>{server=app.listen(0,'127.0.0.1',resolve);});
  base='http://127.0.0.1:'+server.address().port;
  owner=await post('workbook-owner@example.invalid');
  other=await post('workbook-other@example.invalid');
  insert=db.prepare('INSERT INTO stats(user_id,date,platform,account,followers,reach,engagement,posts_count,source) VALUES(?,?,?,?,?,?,?,?,?)');
  for(const tuple of [
    ...exact,
    ['2024-02-27','Instagram','@Équipe',801,null,null,null,'manual'],
    ['2024-03-01','Instagram','@Équipe',802,null,null,null,'manual'],
    ['2024-02-29','TikTok','@Équipe',803,null,null,null,'manual'],
    ['2024-02-29','Instagram','@ÉquipeStudio',70,35,null,2,'manual'],
    ['2024-02-29','Instagram','',806,90,50,61,'manual'],
  ]) insert.run(owner.user.id,...tuple);
  insert.run(other.user.id,'2024-02-28','Instagram','@Équipe',809,8,9,10,'manual');
});
after(async()=>{
  await new Promise(resolve=>server.close(resolve));db.close();
  assert.equal(providerCalls,0);
});

test('Excel requires owned Personal authentication and an exact preview digest',async()=>{
  assert.equal((await request(query(selection,exact),null)).status,401);
  for(const invalid of [new URLSearchParams(selection),'user_id=1','workspace_id=2',
    'account[]=x','snapshot=bad','sort=reach&sort=new','days=7&from=2024-02-28']) {
    assert.equal((await request(invalid)).status,400,String(invalid));
  }
  const stale=await request(query(selection,exact),other.token);
  assert.equal(stale.status,409);
  assert.equal(stale.headers.get('content-disposition'),null);
  assert.equal((await stale.json()).code,'report_changed');
  const empty=await request(query({platform:'Threads',account:'nonexistent'},[]));
  assert.equal(empty.status,404);
  assert.equal(empty.headers.get('content-disposition'),null);
  const preflight=method=>fetch(base+endpoint,{method:'OPTIONS',headers:{Origin:'http://localhost:3000',
    'Access-Control-Request-Method':method,'Access-Control-Request-Headers':'authorization,content-type'}});
  assert.equal((await preflight('GET')).status,204);
  assert.equal((await preflight('POST')).status,405);
});

test('Excel contains the selected ordered typed rows and a filterable observation sheet',async()=>{
  const [summary,data]=await workbook(await request(query(selection,exact)));
  assert.match(summary,/2024-02-28 to 2024-02-29 \(Karachi time\)/);
  assert.match(summary,/No provider was refreshed or verified/);
  assert.doesNotMatch(summary+data,/801|802|803|806|809|Studio|example\.invalid|TikTok/);
  assert.match(data,/<pane ySplit="1" topLeftCell="A2"/);
  assert.match(data,/<autoFilter ref="A1:H3"/);
  assert.match(resolved(data,'A2'),/t="inlineStr".*>2024-02-28</);
  assert.match(resolved(data,'A3'),/t="inlineStr".*>2024-02-29</);
  assert.match(resolved(data,'C2'),/t="inlineStr".*>@Équipe</);
  assert.match(resolved(data,'D2'),/t="n"><v>10<\/v>/);
  assert.match(resolved(data,'E2'),/t="n"><v>0<\/v>/);
  assert.equal(resolved(data,'F2'),undefined);
  assert.equal(resolved(data,'E3'),undefined);
  assert.match(resolved(data,'F3'),/t="n"><v>0<\/v>/);
  assert.match(resolved(data,'H2'),/>manual</);
  assert.match(resolved(data,'H3'),/>api</);
  // Reach sort selected the earlier row first. Rollup still uses the latest date.
  assert.match(resolved(summary,'B11'),/<v>15<\/v>/);
  assert.equal(resolved(summary,'B12'),undefined);
  assert.match(resolved(summary,'B13'),/<v>0<\/v>/);
});

test('Excel excludes overlapping totals from rollup and encodes user labels as inert text',async()=>{
  const day='2024-02-29';
  const [summary,data]=await workbook(await request(query({platform:'Instagram',from:day,to:day},[
    [day,'Instagram','',806,90,50,61,'manual'],
    [day,'Instagram','@ÉquipeStudio',70,35,null,2,'manual'],
    exact[1],
  ])));
  assert.match(resolved(summary,'B11'),/<v>85<\/v>/);
  assert.match(summary,/excluded from the overview totals/);
  assert.match(resolved(data,'C2'),/>Platform total</);
  const benign='=Studio & <Creative> _x0041_';
  const separate=[day,'Threads',benign,5,0,null,null,'manual'];
  insert.run(owner.user.id,...separate);
  const [,text]=await workbook(await request(query({platform:'Threads'},[separate])));
  assert.match(resolved(text,'C2'),/t="inlineStr".*>=Studio &amp; &lt;Creative&gt; _x005F_x0041_</);
});

test('Excel serves 5,000 exact matches and refuses one more without truncating',async()=>{
  const rows=[];
  db.exec('BEGIN');
  try {
    for(let i=0;i<5001;i++){
      const day=new Date(Date.UTC(2000,0,i+1)).toISOString().slice(0,10);
      const row=[day,'Mastodon','@bounded',i,0,null,null,'manual'];
      rows.push(row);insert.run(owner.user.id,...row);
    }
    db.exec('COMMIT');
  }catch(err){db.exec('ROLLBACK');throw err;}
  const large=await request(query({platform:'Mastodon'},[]));
  assert.equal(large.status,413);
  assert.equal(large.headers.get('content-disposition'),null);
  assert.equal((await large.json()).code,'report_too_large');
  rows.pop();
  const scope={platform:'Mastodon',to:rows.at(-1)[0]};
  const [, data]=await workbook(await request(query(scope,rows.reverse())));
  assert.match(data,/<autoFilter ref="A1:H5001"/);
  assert.equal([...data.matchAll(/<row r=/g)].length,5001);
  assert.match(resolved(data,'D2'),/<v>4999<\/v>/);
  assert.match(resolved(data,'D5001'),/<v>0<\/v>/);
});

test('Excel preserves totals above its numeric precision as exact strings',async()=>{
  const rows=[];
  db.exec('BEGIN');
  try {
    for(let i=0;i<1001;i++){
      const row=['2025-01-01','Bluesky','@precision'+i,i===1000?999999999999:1000000000000,null,null,null,'manual'];
      rows.push(row);insert.run(owner.user.id,...row);
    }
    db.exec('COMMIT');
  }catch(err){db.exec('ROLLBACK');throw err;}
  const [summary,data]=await workbook(await request(query({platform:'Bluesky'},rows.reverse())));
  assert.match(resolved(summary,'B11'),/t="inlineStr".*>1000999999999999</);
  assert.match(summary,/15-digit numeric precision/);
  assert.match(resolved(data,'D2'),/t="n"><v>999999999999<\/v>/);
});
