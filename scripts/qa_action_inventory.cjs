const {chromium}=require('playwright');
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{channel:'chrome'});
 try {
 const rows=['# Local planner actions','','Local Chrome, external requests blocked. Visible section buttons and links only. Repeated labels may target different records. Reload column shows the actual destination.','','| Width | Section | Reload | Controls |','|---|---|---|---|'];
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}});
  page.setDefaultTimeout(3000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const u=new URL(route.request().url());
   const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
   if(u.pathname==='/sw.js')return route.fulfill({contentType:'application/javascript',body:''});
   if(u.origin!=='http://localhost:8799'||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
   const mime={'.js':'application/javascript','.html':'text/html','.css':'text/css'}[path.extname(file)];
   return route.fulfill({path:file,...(mime?{contentType:mime+'; charset=utf-8'}:{})});
  });
  await page.goto('http://localhost:8799/');
  const checkWidth=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page.url());
  for(const theme of ['dark','light']){
   await page.evaluate(t=>localStorage.setItem('sm-theme',t),theme);
   await page.reload();
   await page.waitForSelector('#s-entry.active');
   await checkWidth();
   if(process.env.QA_SHOTS)await page.screenshot({path:'../entry-'+width+'-'+theme+'.png'});
  }
  await page.click('#entry-start');
  await page.waitForSelector('#s-settings.active #be-url:visible');
  assert.equal(await page.isVisible('#lib-media-assets'),false);
  await checkWidth();
  if(process.env.QA_SHOTS)await page.screenshot({path:'../settings-'+width+'.png'});
  assert.equal(await page.locator('#lib-search').isVisible(),false);
  for(const section of ['composer','analytics','whatsapp','competitors','queue','calendar','campaigns']){
   await page.goto('http://localhost:8799/#'+section);
   await page.reload();
   await page.waitForSelector('#s-entry.active');
   assert.equal(await page.isVisible('#s-'+section),false);
  }
  await page.click('#entry-manual');
  await page.waitForSelector('#s-campaigns.active');
  await page.goto('http://localhost:8799/#dashboard');
  for(const theme of ['light','dark']){
   await page.evaluate(t=>localStorage.setItem('sm-theme',t),theme);
   await page.reload();
   await page.waitForSelector('#s-dashboard.active');
   await checkWidth();
   if(process.env.QA_SHOTS)await page.screenshot({path:'../overview-'+width+'-'+theme+'.png'});
  }
  const ids=await page.locator('#nav [data-s]').evaluateAll(ns=>ns.map(n=>n.dataset.s));
  assert.equal(new Set(ids).size,ids.length);
  assert.ok(ids.includes("inbox"),"Manual Inbox has its own navigation entry");
  const shortcut=page.locator('#s-dashboard').getByRole('button',{name:'New post',exact:true});
  if(await shortcut.isVisible()){
   await shortcut.click();
   await page.locator('#s-composer.active').waitFor();
   console.log(width,'New post -> composer');
  }
  for(const id of ids){
   let nav=page.locator('[data-s="'+id+'"]:visible').first();
   if(id==='connect'){if(!(await page.locator('#s-accounts.active').count())){if(width===390){await page.click('#more-open');await page.click('[data-more-section=accounts]')}else await page.click('#nav [data-s=accounts]')}nav=page.getByRole('button',{name:'Manage connections',exact:true});}else if(!(await nav.count())){
    await page.click('#more-open');
    nav=page.locator('[data-more-section="'+id+'"]');
   }
   await nav.click();
   const panel=page.locator('#s-'+id+'.active');
   await panel.waitFor();
   const controls=await panel.locator('button:visible,a:visible').evaluateAll(ns=>ns.map(n=>(n.getAttribute('aria-label')||n.innerText||n.title||n.id||'[unlabelled]').replace(/\s+/g,' ').trim().replaceAll('|','/')));
   await page.reload();
   const after=await page.locator('.section.active:visible').first().getAttribute('id');
   assert.equal(after,"s-"+id);
   rows.push('| '+[width,id,after.slice(2),controls.join(' · ')||'—'].join(' | ')+' |');
  }
  const bar=width===390?'#bottomnav':'#nav';
  const calendar=page.locator(bar+' [data-s=calendar]');
  await calendar.click();
  await page.waitForSelector('#s-calendar.active');
  if(width===390){
   await page.click('#more-open');
   await page.click('[data-more-section=settings]');
  }else await page.click('#nav-settings');
  await page.waitForSelector('#s-settings.active');
  await page.goBack();
  await page.waitForSelector('#s-calendar.active');
  await page.reload();
  await page.waitForSelector('#s-calendar.active');
  assert.equal(await calendar.getAttribute('aria-current'),'page');
  await page.goto('http://localhost:8799/#library');
  await page.waitForSelector('#s-library.active');
  assert.equal(await page.locator('#s-library #lib-media-assets').count(),1);
  assert.equal(await page.isVisible('#be-url'),false);
  await page.goto('http://localhost:8799/#connect');
  await page.click('#channel-profile summary');
  await page.waitForSelector('#channel-options input');
  assert.equal(await page.locator('#channel-options input').count(),19);
  await page.selectOption('#channel-form select','brand');
  await page.fill('#channel-form input[name=topic]','photography');
  await page.check('#channel-options input[value=Instagram]');
  await page.click('#channel-form button');
  await checkWidth();
  await page.reload();
  await page.waitForSelector('#connect-list .empty');
  assert.match(await page.locator('#connect-list .empty').innerText(),/No connections yet/);
  await page.click('#channel-profile summary');
  assert.equal(await page.isChecked('#channel-options input[value=Instagram]'),true);
  await page.goto('http://localhost:8799/#composer');
  await page.waitForSelector('#p-text');
  assert.equal(await page.inputValue('#p-text'),'');
  assert.equal(await page.getAttribute('#p-text','placeholder'),'Answer a customer question about photography');
  assert.deepEqual(errors,[]);
  await page.close();
 }
 fs.writeFileSync(path.join(root,'docs/product/ACTIONS.md'),rows.join('\n')+'\n');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
