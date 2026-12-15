const {chromium}=require('playwright');
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
 const {openDb}=require('../backend/src/db');
 const {createApp}=require('../backend/src/app');
 const db=openDb(':memory:');
 process.env.BULKPUBLISH_VERIFY_URL='https://provider.example/verify';
 const app=createApp(db,{
  encryptionKey:require('node:crypto').randomBytes(32).toString('hex'),
  allowDirectToken:true,
  fetchImpl:async()=>({ok:true,status:200,json:async()=>({ok:true,handle:'@qa_channel'})}),
  jwtSecret:require('node:crypto').randomBytes(32).toString('hex')});
 const server=app.listen(0);
 await new Promise(resolve=>server.once('listening',resolve));
 const browser=await chromium.launch({channel:'chrome'});
 try {
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}});
  page.setDefaultTimeout(3000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin==='http://localhost:8799'&&u.pathname.startsWith('/api/')){
    const req=route.request();
    let body=req.postData()||undefined;
    // Inject a fixture only into the in-memory server. No provider request leaves this test.
    if(u.pathname==='/api/connections/complete'){
     const payload=JSON.parse(body);
     assert.ok(!payload.access_token);
     body=JSON.stringify({...payload,access_token:'fixture-only',external_account_id:'channel-'+width,expires_in:3600});
    }
    const response=await fetch('http://127.0.0.1:'+server.address().port+u.pathname+u.search,{
      method:req.method(),headers:req.headers(),body
    });
    return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()});
   }
   const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
   if(u.pathname==='/sw.js')return route.fulfill({contentType:'application/javascript',body:''});
   if(u.origin!=='http://localhost:8799'||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
   const mime={'.js':'application/javascript','.html':'text/html','.css':'text/css'}[path.extname(file)];
   return route.fulfill({path:file,...(mime?{contentType:mime+'; charset=utf-8'}:{})});
  });
  await page.goto('http://localhost:8799/');

  await page.click('#entry-start');
  await page.fill('#be-url','http://localhost:8799');
  await page.fill('#be-email','test'+width+'@example.com');
  await page.fill('#be-pass','LocalTest!'+width+'-only');
  await page.click('[data-act=backendAuth]:not(#be-signin-btn)');
  await page.click('#ask-ok');
  try{await page.waitForSelector('#s-connect.active',{timeout:6500})}
  catch(e){console.log(await page.innerText('#be-status'),await page.locator('#toast').allTextContents());throw e}
  assert.equal(await page.locator('#channel-profile').evaluate(el=>el.open),true);
  await page.goto('http://localhost:8799/#composer');
  await page.waitForSelector('#s-entry.active');
  assert.equal(await page.isVisible('#entry-local'),false);
  await page.reload();
  await page.waitForSelector('#s-entry[data-signed-in=true].active');
  await page.click('#entry-start');
  await page.waitForSelector('#s-connect.active');
  await page.waitForSelector('#connect-list .empty');
  assert.equal(await page.isVisible('#connection-next'),false);
  await page.click('[data-act=addAccountConnect]');
  await page.selectOption('#ask-select','Instagram');
  await page.click('#ask-ok');
  await page.fill('#ask-input','@qa_channel');
  await page.click('#ask-ok');
  await page.waitForSelector('#ask-link:visible');
  await page.click('#ask-ok');
  await page.waitForSelector('#connection-next:visible');
  await page.goto('http://localhost:8799/#accounts');
  await page.waitForSelector('#accounts-list .item');
  assert.equal(await page.locator('#accounts-list .item').count(),1);
  assert.match(await page.innerText('#accounts-list'),/qa_channel/);
  assert.equal(await page.innerText('#nav-accounts'),'1 connected');
  await page.goto('http://localhost:8799/#connect');
  await page.click('#connection-next button:first-child');
  await page.waitForSelector('#s-dashboard.active');
  await page.goto('http://localhost:8799/#composer');
  await page.reload();
  await page.waitForSelector('#s-composer.active');
  await page.selectOption('#p-platform','Instagram');
  assert.match(await page.inputValue('#p-account'),/^@?qa_channel$/);
  assert.equal(await page.locator('#p-account option').count(),1);
  await page.fill('#p-text','Verify queue identity');
  await page.fill('#p-date',new Date(Date.now()+172800000).toISOString().slice(0,10));
  await page.fill('#p-time','13:00');
  await page.selectOption('#p-status','draft');
  await page.click('#add-post-btn');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('sm-posts')||'[]').length===1);
  await page.goto('http://localhost:8799/#queue');
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sm-posts'))[0].status);
  await page.click('#posts [data-act=cycleStatus]');
  assert.equal(await state(),'review');
  await page.click('#posts [data-act=cycleStatus]');
  assert.equal(await state(),'ready');
  await page.reload();
  await page.waitForSelector('#posts .pick');
  await page.check('#posts .pick');
  await page.getByRole('button',{name:'Move to draft',exact:true}).click();
  assert.equal(await state(),'draft');
  await page.locator('#posts .pick').check();
  await page.locator('[data-act=bulkStatus]').filter({hasText:'Mark ready'}).click();
  assert.equal(await state(),'ready');
  assert.equal(await page.evaluate(()=>canUseReadyAccount('Instagram','@wrong_channel')),false);
  assert.equal(await page.evaluate(()=>canUseReadyAccount('Instagram','@qa_channel',99999)),false);
  await page.goto('http://localhost:8799/#connect');
  await page.click('#connect-list [data-act=disconnectPlatform]');
  await page.click('#ask-ok');
  await page.waitForSelector('#connection-next',{state:'hidden'});
  await page.goto('http://localhost:8799/#composer');
  await page.waitForSelector('#s-entry.active');
  await page.goto('http://localhost:8799/#settings');
  await page.click('[data-act=backendLogout]');
  await page.waitForSelector('#s-settings[data-signed-in=false]');
  await page.goto('http://localhost:8799/#dashboard');
  await page.waitForSelector('#s-dashboard.active');
  assert.equal(await state(),'ready');
  assert.equal(await page.innerText('#nav-accounts'),'');
  assert.deepEqual(errors,[]);
  console.log(width,'register, simulated provider, unlock, reload, disconnect, relock and logout passed');
  await page.close();
 }
 } finally {await browser.close();server.close();db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
