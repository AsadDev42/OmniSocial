const {chromium}=require('playwright');
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
 const {openDb}=require('../backend/src/db');
 const {createApp}=require('../backend/src/app');
 const db=openDb(':memory:');
 const app=createApp(db,{jwtSecret:require('node:crypto').randomBytes(32).toString('hex')});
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
    const response=await fetch('http://127.0.0.1:'+server.address().port+u.pathname+u.search,{
      method:req.method(),headers:req.headers(),body:req.postData()||undefined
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
  await page.goto('http://localhost:8799/#settings');
  await page.click('[data-act=backendLogout]');
  await page.waitForSelector('#s-settings[data-signed-in=false]');
  await page.goto('http://localhost:8799/#dashboard');
  await page.waitForSelector('#entry-manual:visible');
  assert.deepEqual(errors,[]);
  console.log(width,'register, setup, lock, reload and logout passed');
  await page.close();
 }
 } finally {await browser.close();server.close();db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
