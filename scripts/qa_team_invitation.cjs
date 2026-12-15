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
      let body=req.postData()||undefined;
      if(url.pathname==='/api/connections/complete'){
        body=JSON.stringify({...JSON.parse(body),access_token:'fixture-only',external_account_id:'qa-'+width,expires_in:3600});
      }
      const reply=await fetch('http://127.0.0.1:'+server.address().port+url.pathname+url.search,{
        method:req.method(),headers:req.headers(),body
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
 process.env.BULKPUBLISH_VERIFY_URL='https://provider.example/verify';
 const server=createApp(db,{
   encryptionKey:require('node:crypto').randomBytes(32).toString('hex'),
   allowDirectToken:true,
   fetchImpl:async()=>({ok:true,status:200,json:async()=>({ok:true,handle:'@qa_team'})}),
   jwtSecret:require('node:crypto').randomBytes(32).toString('hex')}).listen(0);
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
    await owner.waitForSelector('#connect-list .empty');
    await owner.click('[data-act=addAccountConnect]');
    await owner.selectOption('#ask-select','Instagram');
    await owner.click('#ask-ok');
    await owner.fill('#ask-input','@qa_team');
    await owner.click('#ask-ok');
    await owner.waitForSelector('#ask-link:visible');
    await owner.click('#ask-ok');
    await owner.click('#connection-next button:last-child');
    await owner.waitForSelector('#team-invite-controls');
    const shared=await owner.inputValue('#team-ws-select');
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
    await guest.goto(origin+'/#composer');
    await guest.waitForSelector('#s-composer.active');
    await guest.selectOption('#p-workspace',shared);
    await guest.selectOption('#p-platform','Instagram');
    assert.equal(await guest.locator('#p-status option[value=ready]').isDisabled(),true);
    const caption='Shared approval '+width;
    await guest.fill('#p-text',caption);
    await guest.fill('#p-date',new Date(Date.now()+172800000).toISOString().slice(0,10));
    await guest.fill('#p-time','13:15');
    await guest.selectOption('#p-status','review');
    assert.equal(await guest.inputValue('#p-account'),'');
    await guest.click('#add-post-btn');
    await guest.waitForSelector('#p-account[aria-invalid=true]');
    assert.equal(await guest.inputValue('#p-text'),caption);
    await guest.selectOption('#p-account',{index:1});
    assert.match(await guest.inputValue('#p-account'),/^@?qa_team$/);
    const saved=guest.waitForResponse(r=>r.url().endsWith('/api/posts')&&r.request().method()==='POST');
    await guest.click('#add-post-btn');
    const response=await saved;
    assert.ok(response.ok(),'Team submit failed '+response.status());
    await owner.goto(origin+'/#queue');
    await owner.reload();
    const post=owner.locator('#posts .item').filter({hasText:caption});
    await post.waitFor();
    await post.getByRole('button',{name:'Request changes'}).click();
    await owner.fill('#ask-input','Check the opening line');
    await owner.click('#ask-ok');
    await post.locator('.badge.draft').waitFor();
    await guest.goto(origin+'/#queue');
    await guest.reload();
    const revised=guest.locator('#posts .item').filter({hasText:caption});
    await revised.getByText(/Check the opening line/).first().waitFor();
    await revised.getByRole('button',{name:'Submit for review'}).click();
    await revised.locator('.badge.review').last().waitFor();
    await guest.waitForFunction(()=>document.querySelector('#posts .item .meta .badge:last-child')?.classList.contains('review'));
    await owner.reload();
    await post.getByRole('button',{name:'Approve',exact:true}).click();
    await owner.click('#ask-ok');
    await owner.waitForFunction(()=>document.querySelector('#posts .ready'));
    await guest.goto(origin+'/#queue');
    await guest.reload();
    await guest.waitForSelector('#posts .ready');
    assert.equal(await guest.locator('#posts .item').filter({hasText:caption}).count(),1);
    await guest.goto(origin+'/#composer');
    await guest.selectOption('#p-workspace',shared);
    await guest.selectOption('#p-platform','YouTube');
    await guest.fill('#p-text','Incomplete team draft');
    await guest.selectOption('#p-status','draft');
    assert.equal(await guest.inputValue('#p-account'),'');
    const draftResponse=guest.waitForResponse(r=>r.url().endsWith('/api/posts')&&r.request().method()==='POST');
    await guest.click('#add-post-btn');
    assert.ok((await draftResponse).ok());
    await guest.goto(origin+'/#queue');
    await guest.reload();
    const incomplete=guest.locator('#posts .item').filter({hasText:'Incomplete team draft'});
    await incomplete.getByRole('button',{name:'Submit for review'}).click();
    await guest.locator('#toast').filter({hasText:'choose an account'}).waitFor();
    await guest.reload();
    await incomplete.locator('.badge.draft').waitFor();
    await owner.goto(origin+'/#team');
    await owner.reload();
    const role=owner.getByLabel(email+' role',{exact:true});
    await role.selectOption('viewer');
    await owner.click('#ask-ok');
    await owner.waitForFunction(()=>document.querySelector('#team-list').innerText.includes('role: Viewer'));
    await guest.reload();
    await guest.waitForFunction(()=>document.querySelector('#team-status').textContent.includes('Your role: Viewer'));
    assert.equal(await guest.isVisible('#team-invite-controls'),false);
    assert.equal(await guest.locator('[data-act=changeRole]:visible').count(),0);
    await guest.goto(origin+'/#composer');
    await guest.waitForSelector('#s-composer.active');
    await guest.selectOption('#p-workspace',shared);
    assert.equal(await guest.isDisabled('#add-post-btn'),true);
    await guest.goto(origin+'/#team');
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
    console.log(width,'invitation, review changes, approval, incomplete draft and role checks passed');
    await guest.close();await owner.close();
  }
 }finally{await browser.close();server.close();db.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
