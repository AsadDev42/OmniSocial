const {chromium}=require('playwright');
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try {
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

  await page.click('#entry-manual');
  const bar=width===390?'#bottomnav':'#nav';
  const go=async name=>{
   await page.click(bar+' [data-s='+name+']');
   await page.waitForSelector('#s-'+name+'.active');
  };
  await go('composer');
  const caption='Studio weekly update '+width;
  assert.equal(await page.locator('#p-platform option').count(),19);
  await page.selectOption('#p-platform','LinkedIn Profile');
  await page.fill('#p-text',caption);
  assert.equal(await page.inputValue('#pv-select'),'LinkedIn Profile');
  const today=await page.evaluate(()=>karachiDate());
  await page.fill('#p-date',today);
  await page.fill('#p-time','15:00');
  await page.selectOption('#p-status','draft');
  await checkWidth();
  if(process.env.QA_SHOTS)await page.screenshot({path:'../composer-'+width+'.png'});
  assert.ok((await page.innerText('#pv-body')).includes(caption));
  await page.click('#add-post-btn');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('sm-posts')||'[]').length===1);
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sm-posts')));
  const [draft]=await saved();
  assert.equal(draft.text,caption);
  await go('queue');
  await page.reload();
  await page.locator('#posts').getByText(caption,{exact:false}).first().waitFor();
  await checkWidth();
  await go('calendar');
  await page.reload();
  if(width===390){
   await page.click('#cal [data-date="'+today+'"] .month-summary');
   await page.locator('#posts [data-act=editPost]').first().click();
  }else await page.click('#cal [data-post-id="'+draft.id+'"]');
  await page.waitForSelector('#s-composer.active');
  assert.equal(await page.inputValue('#p-text'),caption);
  await page.fill('#p-text',caption+' revised');
  await page.click('#add-post-btn');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('sm-posts'))[0].text.endsWith(' revised'));
  await go('queue');
  await page.reload();
  const list=await saved();
  assert.equal(list.length,1);
  assert.equal(list[0].id,draft.id);
  assert.equal(list[0].date,today);
  assert.equal(list[0].time,'15:00');
  assert.equal(list[0].text,caption+' revised');
  assert.deepEqual(errors,[]);
  console.log(width,'draft, preview, queue, Calendar edit and reload passed');
  await page.close();
 }
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
