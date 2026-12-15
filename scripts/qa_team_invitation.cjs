const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {openDb}=require('../backend/src/db');
const {createApp}=require('../backend/src/app');
const root=path.resolve(__dirname,'..');
const origin='http://localhost:8799';
async function visitor(browser,server,width,errors){
  const page=await browser.newPage({viewport:{width,height:900}});
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.testCopy=text}}});
  });
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin!==origin)return route.abort();
    if(url.pathname.startsWith('/api/')){
      const reply=await fetch('http://127.0.0.1:'+server.address().port+url.pathname+url.search,{
        method:req.method(),headers:req.headers(),body:req.postData()||undefined
      });
      return route.fulfill({status:reply.status,contentType:'application/json',body:await reply.text()});
    }
    if(url.pathname==='/sw.js')return route.fulfill({contentType:'application/javascript',body:''});
    const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
    return route.fulfill({path:file});
  });
  return page;
}
async function register(page,email){
  await page.fill('#be-url',origin);
  await page.fill('#be-email',email);
  await page.fill('#be-pass','Fixture!'+require('node:crypto').randomUUID());
  await page.click('[data-act=backendAuth]:not(#be-signin-btn)');
  await page.click('#ask-ok');
}
async function fits(page){
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Team overflows');
}
(async()=>{
 const db=openDb(':memory:');
 const server=createApp(db,{jwtSecret:require('node:crypto').randomBytes(32).toString('hex')}).listen(0);
 await new Promise(resolve=>server.once('listening',resolve));
 const browser=await chromium.launch({channel:'chrome'});
 try{
  for(const width of [390,1440]){
    const errors=[],email='editor'+width+'@example.com';
    const owner=await visitor(browser,server,width,errors);
    const guest=await visitor(browser,server,width,errors);
    await owner.goto(origin);
    await owner.click('#entry-start');
    await register(owner,'owner'+width+'@example.com');
    await owner.waitForSelector('#s-connect.active');
    await owner.goto(origin+'/#team');
    await owner.fill('#team-email',email);
    await owner.selectOption('#team-role','editor');
    await owner.click('[data-act=inviteMember]');
    await owner.waitForSelector('#team-list [data-act=copyPendingInvite]');
    await fits(owner);
    assert.equal(await owner.getByRole('button',{name:'Copy invitation link'}).count(),1);
    await owner.click('#team-list [data-act=copyPendingInvite]');
    await owner.waitForFunction(()=>window.testCopy?.includes('invite_token='));
    const link=await owner.evaluate(()=>window.testCopy);
    await guest.goto(link);
    await guest.waitForSelector('#invite-landing-note button');
    assert.equal(new URL(guest.url()).hash,'#team');
    await guest.click('#invite-landing-note button:first-of-type');
    if(await guest.isVisible('#ask-ok'))await guest.click('#ask-ok');
    if(width===390)await guest.reload();
    await register(guest,email);
    await guest.waitForSelector('#s-team.active #team-accept-details[open]');
    assert.ok(await guest.inputValue('#team-accept-token'));
    await guest.click('[data-act=acceptInvite]');
    await guest.waitForFunction(()=>document.querySelector('#team-status').textContent.includes('Your role: Editor'));
    await guest.reload();
    await guest.waitForFunction(()=>document.querySelector('#team-status').textContent.includes('Your role: Editor'));
    assert.equal(await guest.isVisible('#team-invite-controls'),false);
    assert.equal(await guest.isVisible('#team-audit-wrap'),false);
    assert.equal(await guest.inputValue('#team-accept-token'),'');
    await fits(guest);
    await owner.reload();
    const role=owner.getByLabel(email+' role',{exact:true});
    await role.selectOption('viewer');
    await owner.click('#ask-ok');
    await owner.waitForFunction(()=>document.querySelector('#team-list').innerText.includes('role: Viewer'));
    await guest.reload();
    await guest.waitForFunction(()=>document.querySelector('#team-status').textContent.includes('Your role: Viewer'));
    assert.equal(await guest.isVisible('#team-invite-controls'),false);
    assert.equal(await guest.locator('[data-act=changeRole]:visible').count(),0);
    await fits(guest);
    await role.selectOption('admin');
    await owner.click('#ask-ok');
    await owner.waitForFunction(()=>document.querySelector('#team-list').innerText.includes('role: Admin'));
    await guest.reload();
    await guest.waitForFunction(()=>document.querySelector('#team-status').textContent.includes('Your role: Admin'));
    assert.equal(await guest.isVisible('#team-invite-controls'),true);
    assert.equal(await guest.isVisible('#team-audit-wrap'),true);
    assert.equal(await guest.isVisible('#ws-delete-btn'),false);
    assert.equal(await guest.locator('#team-role option[value=admin]').isDisabled(),true);
    await fits(guest);
    assert.deepEqual(errors,[]);
    console.log(width,'invite, join, editor, viewer, admin and reload passed');
    await guest.close();await owner.close();
  }
 }finally{await browser.close();server.close();db.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
