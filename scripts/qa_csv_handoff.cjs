const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [390,1440]){
 const c=await b.newContext({viewport:{width,height:900}});
 const p=await c.newPage(),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 p.setDefaultTimeout(4500);
 await p.route('**/*',r=>{
 const u=new URL(r.request().url()),f=path.join(__dirname,'..',u.pathname==='/'?'index.html':u.pathname);
 if(u.pathname==='/sw.js')return r.fulfill({contentType:'application/javascript',body:''});
 return u.host==='localhost:8981'&&fs.existsSync(f)?r.fulfill({path:f}):r.abort();
 });
 await p.goto('http://localhost:8981/#library');
 if(await p.isVisible('#entry-manual'))await p.click('#entry-manual');
 const put=()=>p.locator('input[data-act="importCSV"][data-args*="posts"]').setInputFiles({name:'posts.csv',mimeType:'text/csv',buffer:Buffer.from('platform,text,date,time,account,timezone\n'+Array.from({length:9},(_,i)=>'Instagram,caption '+i+',2027-01-'+(i===2?'99':'18')+',09:30,@fixture,UTC').join('\n')+'\nInstagram,caption 0,2027-01-18,14:30,@fixture,Asia/Karachi')});
 const review=p.locator('#post-csv-review'),actions=review.locator('[aria-label^="Open post from line"]');
 await put();await p.waitForSelector('#ask-dialog[open]');
 assert.equal(await p.locator('#ask-dialog [aria-label^="Open post"]').count(),0);
 await p.click('#ask-cancel');await review.waitFor();assert.equal(await actions.count(),0);
 await put();await p.getByRole('button',{name:'Import drafts'}).click();
 await actions.first().waitFor();assert.equal(await actions.count(),7);
 await review.getByText('Next rows').click();
 assert.equal(await actions.count(),1);
 assert.match(await review.innerText(),/Duplicate/);
 await actions.click();await p.waitForSelector('#s-composer');
 assert.equal(await p.inputValue('#p-text'),'caption 8');
 await p.goBack();await review.waitFor();
 assert.equal(await actions.first().getAttribute('aria-label'),'Open post from line 10');
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage['sm-posts']).filter(x=>x.status==='draft').length),8);
 assert.deepEqual(errors,[]);console.log(width,'PASS');await c.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
