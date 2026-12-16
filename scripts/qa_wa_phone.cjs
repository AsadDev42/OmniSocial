const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{
 const b=await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {channel:"chrome"});
 try{
 for(const width of [390,1440]){
  const p=await b.newPage({viewport:{width,height:900}});
  p.setDefaultTimeout(3000);
  const errors=[];
  p.on("pageerror",e=>{errors.push(e.message);console.error(e.message)});
  await p.route("**/*",r=>r.fulfill({contentType:"text/html",body:'<div id="s-whatsapp" class="active"><div id="wa-inbox-mount"></div></div>'}));
  await p.goto("http://localhost:8981/");
  await p.evaluate(()=>{
   window.backend={token:""};
   localStorage.setItem("sm-wa-local-threads",JSON.stringify([
    {id:"a",displayName:"Alpha",phone:"+92 300 1234567",unreadCount:0,messages:[]},
    {id:"b",displayName:"Beta",phone:"923001234568",unreadCount:1,messages:[]}
   ]));
  });
  await p.addScriptTag({path:"whatsapp-inbox.js"});
  await p.click("#wa-inbox-local-btn");
  const search=p.locator("#wa-inbox-search"),list=p.locator("#wa-inbox-list");
  async function check(query,pattern){
   await search.fill(query);
   assert.match(await list.innerText(),pattern);
  }
  await check("923001234567",/Alpha/);
  await check("+92 (300) 123-4568",/Beta/);
  await check("Alpha 123",/No conversations/);
  await check("---",/No conversations/);
  await check("alpha",/Alpha/);
  await p.click('[data-triage="unread"]');
  await check("923001234567",/No conversations/);
  await check("",/Beta/);
  assert.doesNotMatch(await list.innerText(),/Alpha/);
  assert.deepEqual(errors,[]);
  console.log(width,"PASS");
  await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
