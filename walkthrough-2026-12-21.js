/* Walkthrough fixes 2026-12-21 + GSD v106/v107 hardening:
   - Unified DM & Comments UX now lives natively inside app.js (Master-Detail desktop + full-screen mobile drill-down)
   - Persistent localStorage for WhatsApp tools, Team workspaces, Settings profile/notifs/agent
   - Fast non-blocking loader splash with click-to-dismiss
   - Demo/local actions remain honest; live send needs backend + connected accounts. */
(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={
  get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
};

function navCounts(){
  $$("#nav .count").forEach(c=>{
    const t=c.textContent.trim();const m=t.match(/^(\d+)/);
    if(m&&t!==m[1]){c.title=t;c.textContent=m[1];}
  });
}

/* WhatsApp workspace: Chats, Automation, Tools and Setup on one screen.
   Every control here does what it says on this device. Nothing on this page sends a WhatsApp message. */
const WA_TOOLS_KEY="sm-wa-tools";
function readWaTools(){
  const isObj=v=>!!v&&typeof v==="object"&&!Array.isArray(v),list=v=>Array.isArray(v)?v.filter(isObj):[];
  let raw=store.get(WA_TOOLS_KEY,null);
  if(!isObj(raw)){
    raw=store.get("wt-wa-tools-v1",null); /* v108 name: never reached a backup and survived Reset data */
    if(isObj(raw)&&store.set(WA_TOOLS_KEY,raw))localStorage.removeItem("wt-wa-tools-v1");
  }
  raw=isObj(raw)?raw:{};
  return {profile:isObj(raw.profile)?raw.profile:{},link:isObj(raw.link)?raw.link:{},scheduled:list(raw.scheduled).map((x,i)=>x.id?x:{...x,id:"was_old"+i}),
    services:list(raw.services).filter(x=>typeof x.name==="string"&&x.name.trim()).map((x,i)=>x.id?x:{...x,id:"wsv_old"+i}),
    optOut:(Array.isArray(raw.optOut)?raw.optOut:[]).filter(w=>typeof w==="string"&&w.trim()),broadcast:isObj(raw.broadcast)?raw.broadcast:{},
    rules:list(raw.rules).map(r=>r.keyword?r:{...r,keyword:String(r.rule||"").split(/→|->/)[0].trim(),stage:"lead"}).filter(r=>r.keyword)};
}
/* wa.me needs the full number with its country code and digits only. */
function waChatLink(link){
  const num=String(link?.number||"").replace(/\D/g,"").replace(/^00/,"");
  if(!/^[1-9]\d{7,14}$/.test(num))return "";
  const text=String(link?.text||"").trim();
  return "https://wa.me/"+num+(text?"?text="+encodeURIComponent(text):"");
}
/* QR code for the chat link: byte mode, error correction M, the smallest size that fits.
   Returns {size, path}: the dark squares as one SVG path, or null when the text is too long. */
function qrCode(text){
  const data=[...new TextEncoder().encode(text)];
  const ECC=[10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26];
  const BLOCKS=[1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17];
  const rawBits=v=>{const n=Math.floor(v/7)+2;return (16*v+128)*v+64-(v>1?(25*n-10)*n-55:0)-(v>6?36:0);};
  const room=v=>(Math.floor(rawBits(v)/8)-ECC[v-1]*BLOCKS[v-1])*8;
  let v=1;while(v<=20&&4+(v<10?8:16)+data.length*8>room(v))v++;
  if(v>20)return null; /* Larger ones have squares too small for a phone camera. */
  const bits=[],put=(n,len)=>{for(let i=len-1;i>=0;i--)bits.push(n>>>i&1);};
  put(4,4);put(data.length,v<10?8:16);data.forEach(b=>put(b,8));
  put(0,Math.min(4,room(v)-bits.length));put(0,(8-bits.length%8)%8);
  for(let b=0xEC;bits.length<room(v);b^=0xEC^0x11)put(b,8);
  const bytes=[];for(let i=0;i<bits.length;i+=8)bytes.push(parseInt(bits.slice(i,i+8).join(""),2));
  // Error correction, block by block, then the blocks are mixed
  const mul=(a,b)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=(b>>>i&1)*a;}return z;};
  const len=ECC[v-1],gen=Array(len).fill(0);gen[len-1]=1;
  for(let i=0,root=1;i<len;i++,root=mul(root,2))for(let j=0;j<len;j++){gen[j]=mul(gen[j],root);if(j+1<len)gen[j]^=gen[j+1];}
  const check=d=>{const r=Array(len).fill(0);for(const b of d){const k=b^r.shift();r.push(0);gen.forEach((x,i)=>{r[i]^=mul(x,k);});}return r;};
  const total=Math.floor(rawBits(v)/8),many=BLOCKS[v-1],short=many-total%many,shortLen=Math.floor(total/many)-len,blocks=[];
  for(let i=0,at=0;i<many;i++){const d=bytes.slice(at,at+=shortLen+(i<short?0:1));blocks.push({d,e:check(d)});}
  const code=[];
  for(let i=0;i<=shortLen;i++)for(const b of blocks)if(i<b.d.length)code.push(b.d[i]);
  for(let i=0;i<len;i++)for(const b of blocks)code.push(b.e[i]);
  // Fixed patterns
  const size=v*4+17,dark=Array.from({length:size},()=>Array(size).fill(false)),fixed=dark.map(r=>r.slice());
  const set=(x,y,on)=>{if(x<0||y<0||x>=size||y>=size)return;dark[y][x]=!!on;fixed[y][x]=true;};
  for(let i=0;i<size;i++){set(6,i,i%2===0);set(i,6,i%2===0);}
  for(const [cx,cy] of [[3,3],[size-4,3],[3,size-4]])for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const d=Math.max(Math.abs(x),Math.abs(y));set(cx+x,cy+y,d!==2&&d!==4);}
  if(v>1){
    const n=Math.floor(v/7)+2,step=Math.ceil((v*4+4)/(n*2-2))*2,spots=[6];
    for(let p=size-7;spots.length<n;p-=step)spots.splice(1,0,p);
    spots.forEach((cx,i)=>spots.forEach((cy,j)=>{if((!i&&!j)||(!i&&j===n-1)||(i===n-1&&!j))return;for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)set(cx+x,cy+y,Math.max(Math.abs(x),Math.abs(y))!==1);}));
  }
  const format=mask=>{
    let r=mask;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);
    const f=(mask<<10|r)^0x5412,bit=i=>f>>>i&1;
    for(let i=0;i<6;i++)set(8,i,bit(i));
    set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));
    for(let i=9;i<15;i++)set(14-i,8,bit(i));
    for(let i=0;i<8;i++)set(size-1-i,8,bit(i));
    for(let i=8;i<15;i++)set(8,size-15+i,bit(i));
    set(8,size-8,true);
  };
  format(0);
  if(v>6){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const f=v<<12|r;for(let i=0;i<18;i++){const a=size-11+i%3,b=Math.floor(i/3);set(a,b,f>>>i&1);set(b,a,f>>>i&1);}}
  let i=0;
  for(let right=size-1;right>=1;right-=2){
    if(right===6)right=5;
    for(let k=0;k<size;k++)for(let j=0;j<2;j++){const x=right-j,y=(right+1&2)===0?size-1-k:k;if(!fixed[y][x]&&i<code.length*8){dark[y][x]=!!(code[i>>>3]>>>(7-(i&7))&1);i++;}}
  }
  // The mask with the fewest long runs and solid squares reads best
  const MASKS=[(x,y)=>(x+y)%2,(x,y)=>y%2,x=>x%3,(x,y)=>(x+y)%3,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2];
  const flip=m=>{for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(!fixed[y][x]&&!MASKS[m](x,y))dark[y][x]=!dark[y][x];};
  const cost=()=>{
    let sum=0,on=0;
    for(let a=0;a<size;a++)for(const at of [b=>dark[a][b],b=>dark[b][a]])for(let b=1,run=1;b<size;b++){run=at(b)===at(b-1)?run+1:1;if(run===5)sum+=3;else if(run>5)sum++;}
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){const c=dark[y][x];if(c)on++;if(x&&y&&c===dark[y-1][x]&&c===dark[y][x-1]&&c===dark[y-1][x-1])sum+=3;}
    return sum+Math.floor(Math.abs(on*20-size*size*10)/(size*size))*10;
  };
  let best=0,low=Infinity;
  for(let m=0;m<8;m++){format(m);flip(m);const c=cost();if(c<low){low=c;best=m;}flip(m);}
  format(best);flip(best);
  let path="";
  dark.forEach((r,y)=>r.forEach((c,x)=>{if(c&&!r[x-1]){let w=1;while(r[x+w])w++;path+="M"+x+" "+y+"h"+w+"v1h-"+w+"z";}}));
  return {size,path};
}
function whatsappExtra(){
  const sec=$("#s-whatsapp");if(!sec||$("#wa-hub-tabs"))return;
  const inboxApi=()=>window.OmniWhatsAppInbox,crm=()=>window.OmniContacts;
  let saved=readWaTools();
  const fresh=()=>{saved=readWaTools();return saved;}; /* An import or another tab may have changed the file since the last look. */
  const keep=()=>{if(store.set(WA_TOOLS_KEY,saved))return true;saved=readWaTools();toast("Browser storage is full or blocked. Nothing was saved.");return false;};
  const STAGES=nameStages([["lead","Lead"],["qualified","Qualified"],["proposal","Proposal"],["customer","Customer"]]);
  // Reads the file again before every change, so a funnel, an import or another tab never loses what it wrote.
  const change=fn=>{fresh();fn(saved);return keep();};
  const ico=(id,size=18)=>inboxApi()?.icon?.(id,size)||"";
  const options=(list,cur)=>list.map(([v,l])=>`<option value="${esc(v)}"${v===cur?" selected":""}>${esc(l)}</option>`).join("");

  // 1. Header + tab bar
  const oldTitle=$(".pagetitle",sec),oldSub=$(".pagetitle + .sub",sec);
  const head=document.createElement("div");head.id="wa-hub-head";head.className="wa-hub-head";
  const headLeft=document.createElement("div");headLeft.className="wa-hub-head-left";
  if(oldTitle)headLeft.appendChild(oldTitle);
  const modePill=document.createElement("span");modePill.id="wa-hub-mode-pill";modePill.className="v-status";
  headLeft.appendChild(modePill);
  const headActs=document.createElement("div");headActs.className="wa-hub-head-acts";
  const ctaRow=$("#wa-inbox-cta-row",sec),inboxTools=$(".wa-inbox-tools",sec);
  if(ctaRow)headActs.appendChild(ctaRow);
  if(inboxTools)headActs.appendChild(inboxTools);
  head.append(headLeft,headActs);
  if(oldSub)oldSub.remove();

  const TABS=[["chats","Chats"],["automation","Automation"],["tools","Tools"],["setup","Setup"]];
  const tabBar=document.createElement("div");tabBar.id="wa-hub-tabs";tabBar.className="v-tabs";
  tabBar.setAttribute("role","tablist");tabBar.setAttribute("aria-label","WhatsApp workspace sections");
  tabBar.innerHTML=TABS.map(([id,lbl])=>`<button type="button" role="tab" id="wa-tab-${id}" data-wa-tab="${id}" aria-controls="wa-panel-${id}">${esc(lbl)}</button>`).join("");

  // 2. Panels
  const panels={};
  for(const id of ["wa-panel-chats","wa-panel-automation","wa-panel-tools","wa-panel-setup"]){
    const p=document.createElement("div"),tab=id.slice(9);p.id=id;p.className="wa-hub-panel";
    p.setAttribute("role","tabpanel");p.setAttribute("aria-labelledby","wa-tab-"+tab);panels[tab]=p;
  }
  const {chats:pChats,automation:pAuto,tools:pTools,setup:pSetup}=panels;

  // 3. Existing live blocks move into their panel, listeners and all
  const waInbox=$("#wa-inbox",sec),rulePreview=$("#wa-rule-preview",sec),connMethods=$(".wa-connection-methods",sec);
  const companion=$("#wa-companion",sec),related=$(".wa-related",sec);
  const agentPrefs=$$(":scope > details.wa-companion",sec).find(d=>d!==companion);
  const triageBar=$("#wa-triage-bar",sec),listPane=$(".wa-list-pane",sec);
  if(triageBar&&listPane)listPane.prepend(triageBar);
  if(waInbox)pChats.appendChild(waInbox);

  pAuto.innerHTML=`<div class="wa-auto"><div id="wt-wa-auto-extra">
    <div class="wa-sec-head"><div><h3>Your replies</h3><p>Suggested here when you add a message. They go out by themselves only with the official connection.</p></div>
      <button type="button" class="btn" id="wa-reply-add">Add a keyword reply</button></div>
    <ul class="v-rows" id="wa-reply-list"></ul></div>
    <div id="wa-auto-side">
    <section class="v-soft"><h3>Try a message</h3>
      <form id="wa-try-form"><label class="wt-field">What a customer could write<input id="wa-try-text" maxlength="300" autocomplete="off" placeholder="What is your price?" aria-describedby="wa-try-out"></label>
      <label class="wa-check"><input type="checkbox" id="wa-try-first"> It is their first message</label>
      <label class="wa-check"><input type="checkbox" id="wa-try-away"> It arrives outside working hours</label>
      <label class="wa-check"><input type="checkbox" id="wa-try-taken"> A person has taken over the chat</label></form>
      <div class="wa-try-out" id="wa-try-out" role="status"></div></section>
    <section class="wa-sec"><h3>Words that stop messages</h3><p>Adding a message with one of these words marks the chat and its contact as opted out. “Start” takes it back.</p>
      <div class="wa-words" id="wa-stop-list"></div>
      <form id="wa-stop-form" class="wa-inline"><label class="wt-field">Your own word<input id="wa-stop-word" maxlength="40" autocomplete="off" placeholder="no more"></label><button type="submit" class="ghost">Add</button></form></section>
    <section class="wa-sec"><h3>Turn chats into leads</h3><p>Finds chats that mention a word, so you can add those people to Contacts.</p>
      <form id="wa-lead-form"><div class="wa-field-pair"><label class="wt-field">Message contains<input id="wt-wa-rule" maxlength="60" autocomplete="off" placeholder="price"></label>
      <label class="wt-field">Add them as<select id="wt-wa-field">${options(STAGES,"lead")}</select></label></div>
      <div class="wt-status" role="status"></div><button type="submit" class="ghost">Save rule</button></form>
      <ul class="v-rows" id="wt-wa-rules-list"></ul></section></div></div>`;
  // The editor stands under the list and shows while a reply is being written.
  if(rulePreview){rulePreview.hidden=false;rulePreview.open=false;$("summary",rulePreview).textContent="Close the editor";$("#wt-wa-auto-extra",pAuto).appendChild(rulePreview);}
  if(agentPrefs){agentPrefs.classList.add("wa-sec");$("#wa-auto-side",pAuto).appendChild(agentPrefs);}

  const TOOLS=[["followups","Follow-ups","bell"],["broadcast","Broadcast list","send"],["link","Link and QR code","qr"],["services","Services and prices","tag"],["numbers","Numbers","chart"],["profile","Business profile","shop"],["move","Import and export","save"]];
  const RULES=[["Write only to people who gave you their number and agreed to get messages from your business.","WhatsApp Business Messaging Policy, 1 Jan 2026","https://whatsappbusiness.com/policy/"],
    ["Tell them how to stop, and stop when anyone asks, in WhatsApp or anywhere else.","WhatsApp Business Messaging Policy, 1 Jan 2026","https://whatsappbusiness.com/policy/"],
    ["A yes counts when they knew it was for your business. A form, a call, a chat, in person and paper are all fine.","Meta for Developers, 16 Jun 2026","https://developers.facebook.com/documentation/business-messaging/whatsapp/getting-opt-in"],
    ["A broadcast list inside WhatsApp holds up to 256 people.","WhatsApp Help Center","https://faq.whatsapp.com/861663048350950"]];
  const tool=(id,title,text,html,act="")=>`<section class="wa-tool" data-wa-tool="${id}" aria-labelledby="wa-tool-${id}" hidden>
      <button type="button" class="chat-quiet wa-tool-back" data-wa-tool-back>${ico("back")}All tools</button>
      <div class="wa-sec-head"><div><h3 id="wa-tool-${id}" tabindex="-1">${title}</h3>${text?`<p>${text}</p>`:""}</div>${act}</div>${html}</section>`;
  pTools.innerHTML=`<div class="wa-tools" id="wt-wa-extra"><nav class="wa-tools-nav" aria-label="WhatsApp tools">${TOOLS.map(([id,label,pic])=>`<button type="button" data-wa-pick="${id}">${ico(pic,20)}<span>${label}<small data-wa-state="${id}"></small></span></button>`).join("")}</nav><div class="wa-tools-body">
    ${tool("followups","Follow-ups","A reminder here, in the chat and under the bell. You send the message yourself.",`
      <form id="wa-fu-form" class="v-form" hidden><label class="wt-field">Chat<select id="wa-fu-chat"></select></label>
      <label class="wt-field">Message to send<textarea id="wt-wa-msg" rows="2" maxlength="1000" placeholder="Hi, did you get a chance to look at the packages?"></textarea></label>
      <div class="wa-field-pair"><label class="wt-field">Remind me<input id="wt-wa-when" type="datetime-local"></label>
      <label class="wt-field">Label<select id="wt-wa-label"><option>New lead</option><option>Hot lead</option><option>Customer</option><option>Follow-up</option></select></label></div>
      <div class="wt-status" role="status"></div><div class="wt-row"><button type="submit" class="btn" id="wa-fu-save">Add follow-up</button><button type="button" class="ghost" id="wa-fu-cancel">Cancel</button></div></form>
      <ul class="v-rows" id="wt-wa-sched-list"></ul>`,'<button type="button" class="btn" id="wa-fu-new">Add follow-up</button>')}
    ${tool("broadcast","Broadcast list","Write once, then go through the people one by one. WhatsApp opens with the text and you press Send.",`<div class="v-form">
      <label class="wt-field">Message<textarea id="wa-bc-text" rows="4" maxlength="1000" placeholder="Hi {name}, our new packages are ready. Want the details?" aria-describedby="wa-bc-help"></textarea></label>
      <label class="wa-check"><input type="checkbox" id="wa-bc-stop"> <span id="wa-bc-help">End with “Reply STOP to get no more messages.” {name} becomes the first name.</span></label>
      <label class="wt-field">Contacts<select id="wa-bc-stage">${options([["","Everyone"],...STAGES],"")}</select></label>
      <div class="wa-agreed"><span id="wa-bc-count" role="status"></span><button type="button" class="chat-link" id="wa-bc-agree">Choose who agreed</button></div>
      <div class="wt-status" role="status"></div>
      <div class="wt-row"><button type="button" class="btn" id="wa-bc-start">Start</button><button type="button" class="ghost" id="wa-bc-copy">Copy numbers</button></div>
      <details class="wa-rules"><summary>WhatsApp’s rules for this</summary><ul>${RULES.map(([t,src,url])=>`<li>${esc(t)} <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(src)}</a></li>`).join("")}</ul><p>Read on 23 Dec 2026.</p></details></div>`)}
    ${tool("link","Link and QR code","Opens a chat with you. For posts, your bio, a shop window or the last step of a funnel.",`<div class="wa-link-split">
      <form id="wa-link-form" class="v-form"><label class="wt-field">Your WhatsApp number<input id="wa-link-number" type="tel" inputmode="tel" autocomplete="off" maxlength="24" placeholder="+92 300 1234567" aria-describedby="wa-link-out"></label>
      <label class="wt-field">First message, already typed for them<input id="wa-link-text" maxlength="300" autocomplete="off" placeholder="Hi, I’d like to know your prices"></label>
      <p class="wa-link-out" id="wa-link-out" role="status"></p>
      <div class="wt-row"><button type="button" class="btn" data-wa-link="copy">Copy link</button><button type="button" class="ghost" data-wa-link="open">Try it</button></div>
      <div class="wt-row"><button type="button" class="chat-link" data-wa-link="post">Use in a post</button><button type="button" class="chat-link" data-wa-link="bio">Add to bio links</button></div></form>
      <figure class="wa-qr" id="wa-qr" hidden><div id="wa-qr-code" role="img" aria-label="QR code of your WhatsApp link"></div><figcaption><button type="button" class="ghost" id="wa-qr-save">Save QR code</button></figcaption></figure></div>`)}
    ${tool("services","Services and prices","Type / in a chat to put one of these in your reply.",`
      <form id="wa-sv-form" class="v-form" hidden><div class="wa-field-pair"><label class="wt-field">Name<input id="wa-sv-name" maxlength="80" autocomplete="off" placeholder="Half day photo shoot"></label>
      <label class="wt-field">Price<input id="wa-sv-price" maxlength="40" autocomplete="off" placeholder="Rs 25,000"></label></div>
      <label class="wt-field">What they get<textarea id="wa-sv-text" rows="2" maxlength="600" placeholder="4 hours, 30 edited photos, ready in 5 days"></textarea></label>
      <label class="wt-field">Link, if it has a page<input id="wa-sv-url" type="url" maxlength="400" autocomplete="off" placeholder="https://"></label>
      <div class="wt-status" role="status"></div><div class="wt-row"><button type="submit" class="btn" id="wa-sv-save">Add service</button><button type="button" class="ghost" id="wa-sv-cancel">Cancel</button></div></form>
      <ul class="v-rows" id="wa-sv-list"></ul>
      <div class="wt-row"><button type="button" class="ghost" id="wa-sv-copy">Copy the list</button><span class="chat-hint">Your own list. The catalogue in the WhatsApp Business app is separate.</span></div>`,'<button type="button" class="btn" id="wa-sv-new">Add a service</button>')}
    ${tool("numbers","Numbers","From the chats saved on this device.",`<div id="wa-numbers"></div>`,`<div class="seg" role="group" aria-label="Period"><button type="button" data-wa-days="7" aria-pressed="true">7 days</button><button type="button" data-wa-days="30" aria-pressed="false">30 days</button></div>`)}
    ${tool("profile","Business profile","Write it here, then paste it into your WhatsApp Business app. The live profile changes only there.",`<div class="wa-profile-preview" id="wt-wa-profile-preview"></div>
      <form id="wa-profile-form" class="v-form"><label class="wt-field">Business name<input id="wt-wa-pname" maxlength="80" autocomplete="off" placeholder="Your business name"></label>
      <label class="wt-field">About<input id="wt-wa-pabout" maxlength="139" autocomplete="off" placeholder="What you do, in one line"></label>
      <label class="wt-field">Business hours<input id="wt-wa-phours" maxlength="120" autocomplete="off" placeholder="Mon to Sat, 10 AM to 8 PM"></label>
      <div class="wt-row"><button type="submit" class="btn">Save profile</button><button type="button" class="ghost" id="wa-profile-copy">Copy text</button></div></form>`)}
    ${tool("move","Import and export","In WhatsApp, open a chat, then Export chat, without media. Pick that file here.",`
      <div class="wt-row"><button type="button" class="btn" id="wa-move-in">Import a chat</button><button type="button" class="ghost" id="wa-move-out">Export all chats</button></div>
      <p class="chat-hint">The backup in Settings holds the chats too, but not the photos and files.</p>`)}</div></div>`;

  const setupStack=document.createElement("div");setupStack.className="wa-setup-stack";
  const ways=[["New messages","You add what they wrote, or import a chat","Arrive here by themselves"],["Your reply","Opens in WhatsApp with the text filled in. You press Send","Goes out from here, with delivered and read"],
    ["Saved replies","Suggested when you add a message","Answer by themselves"],["Who sees the chats","This browser","Your whole team"],["You need","Nothing","A business number at Meta and a small service on your server"],["Cost","Free","Meta charges for some messages"]];
  setupStack.innerHTML=`<section class="wa-sec"><div class="wa-ways-wrap" tabindex="0" role="region" aria-label="The two ways to work"><table class="v-table wa-ways"><thead><tr><td></td><th scope="col" id="wa-setup-now">On this device</th><th scope="col" id="wa-setup-later">With the official connection</th></tr></thead>
    <tbody>${ways.map(([a,b,c])=>`<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join("")}</tbody></table></div></section>
    <section class="wa-sec" id="wa-setup-steps"><h3>Connect the official number</h3><ol class="wa-steps">
      <li><div><b>Choose a number</b><p>It must be able to get a text message or a call. If the WhatsApp app uses it now, Meta may ask you to remove it there first. The other person has to write first, or you need a message template that Meta approved.</p></div></li>
      <li><div><b>Add WhatsApp to your business at Meta</b><p>Create a business account and an app with WhatsApp in it. Meta shows each step.</p></div><a class="ghost small" href="https://developers.facebook.com/docs/whatsapp/cloud-api/get-started" target="_blank" rel="noopener noreferrer">Open Meta’s guide</a></li>
      <li><div><b>Start the WhatsApp service</b><p>The person who runs your server does this once. The commands are below.</p><p class="wa-step-state" id="wa-step-service" role="status"></p></div><span class="wt-row"><button type="button" class="ghost small" id="wa-step-check">Check it</button><button type="button" class="ghost small" id="wa-step-how">See the commands</button></span></li>
      <li><div><b>Link the number to your workspace</b><p>Add the number in the service dashboard. Then ask your server owner to link the service to your OmniSocial workspace.</p></div></li>
      <li><div><b>Sign in here</b><p>The shared inbox opens in Chats after you sign in. Your chats on this device stay saved.</p><p class="wa-step-state" id="wa-step-account"></p></div><button type="button" class="ghost small" id="wa-step-signin">Open sign-in</button></li></ol></section>`;
  if(companion){companion.classList.add("wa-sec");if(connMethods)$("summary",companion).after(connMethods);setupStack.appendChild(companion);}
  if(related)setupStack.appendChild(related);
  pSetup.appendChild(setupStack);
  sec.prepend(head,tabBar,pChats,pAuto,pTools,pSetup);

  // 4. Painting
  const when=at=>{const d=new Date(at);return d.toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"})+", "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");};
  const row=(title,small,acts,badge="",face="")=>`<li class="v-row">${face}<span class="v-row-main"><b class="v-title">${title}${badge}</b><span class="v-meta">${small}</span></span><span class="wa-saved-acts">${acts}</span></li>`;
  const none=(title,text)=>`<li class="empty"><b>${title}</b> ${text}</li>`;
  const rowMenu=(label,items)=>items?`<details class="chat-more wa-row-more"><summary class="chat-ic" aria-label="${label}">${ico("more")}</summary><div class="chat-menu">${items}</div></details>`:"";
  const menuBtn=(attrs,pic,text,cls="")=>`<button type="button" class="chat-menu-item${cls}" ${attrs}>${ico(pic)}<span>${text}</span></button>`;
  const threads=()=>inboxApi()?.threads?.()||[];
  const person=t=>({name:t.name,phone:t.phone,channel:"WhatsApp Business",source:"WhatsApp Inbox",utmSource:"whatsapp",tags:["whatsapp"]});
  const matches=rule=>{
    const word=rule.keyword.toLowerCase(),all=threads().filter(t=>t.inbound.some(m=>m.toLowerCase().includes(word)));
    const find=crm()?.createFinder?.();
    return {all,fresh:find?all.filter(t=>!find(person(t))):[]};
  };
  const paintTry=()=>{
    const box=$("#wa-try-out",pAuto),text=$("#wa-try-text",pAuto).value.trim();
    if(!text){box.innerHTML="<p>The reply shows here while you type.</p>";return;}
    const hit=inboxApi()?.tryRules?.(text,{first:$("#wa-try-first",pAuto).checked,away:$("#wa-try-away",pAuto).checked,takeover:$("#wa-try-taken",pAuto).checked})||{why:"none"};
    box.innerHTML=hit.reply?`<b>${esc(hit.label)} answers</b><p>${esc(hit.reply)}</p>${hit.also?.length?`<small>${esc(hit.also.join(", "))} also ${hit.also.length>1?"match":"matches"}. The one higher in the list wins.</small>`:""}`
      :`<b>${{optout:"This is a stop word",takeover:"No automatic reply"}[hit.why]||"No reply fits"}</b><p>${{optout:"The person is marked as opted out and gets no more replies.",takeover:"A person has the chat, so the saved replies stay quiet."}[hit.why]||"A person has to answer this one. Add a keyword reply if you get it often."}</p>`;
  };
  const BUILT_IN=["stop","unsubscribe","band karo","mat bhejo"];
  const paintStop=()=>{
    $("#wa-stop-list",pAuto).innerHTML=BUILT_IN.map(w=>`<span class="wa-word">${esc(w)}</span>`).join("")
      +saved.optOut.map(w=>`<button type="button" class="chat-label" data-wa-unstop="${esc(w)}" aria-label="Remove ${esc(w)}">${esc(w)}${ico("close",14)}</button>`).join("");
  };
  const paintAuto=()=>{
    const list=inboxApi()?.ruleList?.()||[],on=list.some(r=>r.editable);
    $("#wa-reply-add",pAuto).hidden=!on;
    $("#wa-reply-list",pAuto).innerHTML=list.map(r=>{
      const text=r.reply.trim(),what=r.keyword?"the reply for "+r.keyword:"the "+r.label+" reply",key=esc(r.key);
      const flip=!text?"":r.editable?`<button type="button" class="wa-switch" role="switch" aria-checked="${!r.paused}" data-wa-flip="${key}" aria-label="Use ${esc(what)}"><span aria-hidden="true"></span></button>`:"";
      return row(esc(r.label)+(r.keyword?": “"+esc(r.keyword)+"”":""),text?esc(text):"Not written yet",
        flip+`<button type="button" class="chat-quiet" data-wa-edit="${key}" aria-label="${text?"Edit":"Write"} ${esc(what)}">${text?"Edit":"Write"}</button>`
        +rowMenu("More for "+esc(what),(r.canMove?menuBtn(`data-wa-up="${key}"`,"up","Move up"):"")+(r.canDelete?menuBtn(`data-wa-drop="${key}"`,"trash","Remove"," danger"):"")));
    }).join("");
    paintTry();paintStop();
    $("#wt-wa-rules-list",pAuto).innerHTML=saved.rules.map(r=>{
      const m=matches(r),n=m.fresh.length,stage=(STAGES.find(s=>s[0]===r.stage)||STAGES[0])[1];
      const small=!m.all.length?"No chat mentions it yet":n?plural(m.all.length,"chat","chats")+", "+n+" not in Contacts":plural(m.all.length,"chat","chats")+", all in Contacts";
      return row(`“${esc(r.keyword)}” as ${stage}`,small,`${n?`<button type="button" class="chat-btn" data-wa-run="${esc(r.keyword)}">Add ${n}</button>`:""}<button type="button" class="chat-quiet" data-wa-del-rule="${esc(r.keyword)}" aria-label="Remove the rule for ${esc(r.keyword)}">Remove</button>`);
    }).join("");
  };
  const paintFollowups=()=>{
    const pick=$("#wa-fu-chat",pTools),cur=pick.value,list=threads();
    pick.innerHTML=list.length?list.map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join(""):'<option value="">No chats yet</option>';
    if(list.some(t=>t.id===cur))pick.value=cur;
    if(!$("#wt-wa-when",pTools).value){
      const d=new Date();d.setDate(d.getDate()+1);d.setHours(10,0,0,0);
      $("#wt-wa-when",pTools).value=new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
    }
    $("#wt-wa-sched-list",pTools).innerHTML=saved.scheduled.map(it=>({it,id:esc(it.id),who:esc(it.name||"WhatsApp"),at:Date.parse(it.at||"")})).sort((a,b)=>(a.at||Infinity)-(b.at||Infinity)).map(({it,id,who,at})=>
      row(who,`${esc(it.msg||"")}<br>${at&&at<=Date.now()?'<b class="wa-due">Due</b> ':""}${esc([at?when(at):it.when,it.label].filter(Boolean).join(" · "))}`,
        `<button type="button" class="chat-btn" data-wa-open="${id}">${it.chat?"Open chat":"Start chat"}</button><button type="button" class="chat-quiet" data-wa-del-sched="${id}" aria-label="Mark the follow-up for ${who} as done">Done</button>`
        +rowMenu("More for the follow-up for "+who,menuBtn(`data-wa-edit-sched="${id}"`,"edit","Change")),"",faceChip(it.name||"WhatsApp"))).join("")
      ||(list.length?none("No follow-up yet.","Pick a chat and a time, and you are reminded when it is time to write."):none("No follow-up yet.","Add a chat first, then you can set a reminder for it."));
    $("#wa-fu-new",pTools).hidden=!list.length||!$("#wa-fu-form",pTools).hidden;
    toolStates();
  };
  // The line under each tool's name says what is in it.
  const toolStates=()=>{
    const due=saved.scheduled.filter(x=>Date.parse(x.at||"")<=Date.now()).length,n=saved.scheduled.length,agreed=reachable("").filter(c=>c.waConsent).length,link=waChatLink(saved.link);
    const say={followups:due?due+" due":n?n+" planned":"",broadcast:agreed?plural(agreed,"person","people")+" agreed":"",link:link?"Ready":"Add your number",services:saved.services.length?String(saved.services.length):"",profile:saved.profile.name||""};
    $$("[data-wa-state]",pTools).forEach(el=>{el.textContent=say[el.dataset.waState]||"";});
  };
  let changing="";
  const editFollowup=(it,open=!!it)=>{
    changing=it?it.id:"";
    $("#wa-fu-form",pTools).hidden=!open;$("#wa-fu-new",pTools).hidden=open||!threads().length;
    if(open&&!it)$("#wa-fu-chat",pTools).focus();
    if(it){
      const pick=$("#wa-fu-chat",pTools),at=new Date(it.at);
      if(![...pick.options].some(o=>o.value===it.chat))pick.add(new Option(it.name||"WhatsApp",it.chat||""));
      pick.value=it.chat||"";$("#wt-wa-msg",pTools).value=it.msg||"";
      const label=$("#wt-wa-label",pTools),word=it.label||"Follow-up"; /* A label from a funnel is not in the list. */
      if(![...label.options].some(o=>o.value===word))label.add(new Option(word,word));
      label.value=word;
      if(!isNaN(at))$("#wt-wa-when",pTools).value=new Date(at-at.getTimezoneOffset()*60000).toISOString().slice(0,16);
      $("#wt-wa-msg",pTools).focus();
    }else{$("#wt-wa-msg",pTools).value="";$("#wt-wa-when",pTools).value="";}
    $("#wa-fu-save",pTools).textContent=it?"Save changes":"Add follow-up";
    $(".wt-status",$("#wa-fu-form",pTools)).textContent="";
  };
  const followupsChanged=()=>{paintFollowups();renderNavCounts();document.dispatchEvent(new Event("wa-followups-change"));};
  // Everyone with a number who did not ask to stop. A broadcast goes only to those of them who agreed.
  const people=()=>reachable($("#wa-bc-stage",pTools).value).filter(c=>c.waConsent);
  const reachable=stage=>{
    const list=store.get("sm-contacts",[]),stopped=threads().filter(t=>t.optedOut).map(t=>t.phone.replace(/\D/g,"")),seen=new Set();
    return (Array.isArray(list)?list:[]).filter(c=>{
      const num=String(c?.phone||"").replace(/\D/g,"");
      if(!c||c.optedOut||c.stage==="opted_out"||(stage&&c.stage!==stage)||num.length<7||stopped.includes(num)||seen.has(num))return false;
      seen.add(num);return true;
    });
  };
  const STOP_LINE="\n\nReply STOP to get no more messages.";
  const paintReach=()=>{
    const every=reachable($("#wa-bc-stage",pTools).value).length,all=people(),b=saved.broadcast,left=all.filter(c=>!(b.done||[]).includes(c.id)),going=b.text&&b.text===$("#wa-bc-text",pTools).value.trim()&&left.length<all.length&&left.length;
    $("#wa-bc-count",pTools).textContent=!every?"No phone numbers here yet. Add them in Contacts.":going?left.length+" of "+all.length+" left":all.length+" of "+plural(every,"person","people")+" agreed";
    $("#wa-bc-agree",pTools).hidden=!every;$("#wa-bc-stop",pTools).checked=b.stop!==false;toolStates();
    $("#wa-bc-copy",pTools).disabled=$("#wa-bc-start",pTools).disabled=!all.length;
    $("#wa-bc-start",pTools).textContent=going?"Continue":"Start";
  };
  // Who said yes, and how. It is kept on the contact.
  const chooseAgreed=()=>{
    const list=reachable($("#wa-bc-stage",pTools).value),dlg=document.createElement("dialog"),ways=inboxApi().consentWays;
    dlg.className="ask wa-dialog";dlg.setAttribute("aria-labelledby","wa-ag-title");
    dlg.innerHTML=`<form class="ask-pad" method="dialog"><h3 id="wa-ag-title">Who agreed to get broadcasts?</h3><p class="sub">Tick only people who gave you their number and said yes to messages from your business.</p>
      <input type="search" id="wa-ag-find" aria-label="Search people" placeholder="Search" autocomplete="off"${list.length<8?" hidden":""}>
      <ul class="wa-agree">${list.map(c=>`<li><label><input type="checkbox" value="${esc(c.id)}"${c.waConsent?" checked":""}>${faceChip(c.name||"?","","s")}<span>${esc(c.name||"No name")}<small>${esc(c.waConsent?"Agreed "+(ways.find(w=>w[0]===c.waConsent.how)?.[1]||"")+", "+new Date(c.waConsent.at).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}):inboxApi().phoneText(c.phone))}</small></span></label></li>`).join("")}</ul>
      <label class="wt-field">The people you tick now agreed<select id="wa-ag-how">${options(ways,"whatsapp")}</select></label>
      <div class="ask-actions"><button type="button" class="ghost" data-ag="close">Cancel</button><button type="submit" class="btn">Save</button></div></form>`;
    $("#wa-ag-find",dlg).addEventListener("input",e=>{const q=e.target.value.trim().toLowerCase();$$("li",dlg).forEach(li=>{li.hidden=!li.textContent.toLowerCase().includes(q);});});
    $("[data-ag]",dlg).addEventListener("click",()=>dlg.close());
    $("form",dlg).addEventListener("submit",e=>{
      e.preventDefault();
      const on=$$("input[type=checkbox]",dlg).filter(x=>x.checked!==x.defaultChecked),yes=on.filter(x=>x.checked).map(x=>x.value),no=on.filter(x=>!x.checked).map(x=>x.value);
      if(yes.length&&!inboxApi().setConsent(yes,$("#wa-ag-how",dlg).value))return;
      if(no.length&&!inboxApi().setConsent(no,""))return;
      dlg.close();if(on.length)toast("Saved in Contacts");
    });
    dlg.addEventListener("close",()=>{dlg.remove();paintReach();$("#wa-bc-agree",pTools).focus({preventScroll:true});});
    document.body.appendChild(dlg);dlg.showModal();
  };
  // One person at a time. Only what the person confirms is counted, and closing the box keeps the place.
  const runBroadcast=()=>{
    const text=$("#wa-bc-text",pTools).value.trim(),st=$("[data-wa-tool=broadcast] .wt-status",pTools);
    st.textContent="";
    if(!text){st.textContent="Write the message first.";return $("#wa-bc-text",pTools).focus();}
    fresh();
    const all=people();
    if(saved.broadcast.text!==text||!all.some(c=>!(saved.broadcast.done||[]).includes(c.id)))saved.broadcast={text,done:[],at:new Date().toISOString(),...(saved.broadcast.stop===false?{stop:false}:{})};
    if(!keep())return;
    const words=c=>inboxApi().withName(text,c.name)+(saved.broadcast.stop===false?"":STOP_LINE);
    const dlg=document.createElement("dialog"),skipped=[];let opened=false;
    dlg.className="ask wa-dialog";dlg.id="wa-bc-dialog";dlg.setAttribute("aria-labelledby","wa-bc-title");
    const left=()=>all.filter(c=>!saved.broadcast.done.includes(c.id)&&!skipped.includes(c.id));
    const step=()=>{
      const c=left()[0],n=saved.broadcast.done.length;
      if(!c){
        dlg.innerHTML=`<div class="ask-pad"><h3 id="wa-bc-title">End of the list</h3><p class="sub">${n} marked as sent${skipped.length?", "+skipped.length+" skipped":""}.</p><div class="ask-actions"><button type="button" class="btn" data-bc="close">Close</button></div></div>`;
        return $("[data-bc]",dlg).focus();
      }
      const num=inboxApi().readNumber(c.phone),msg=words(c);
      dlg.innerHTML=`<div class="ask-pad"><p class="meta-text">Person ${n+skipped.length+1} of ${all.length}</p><h3 id="wa-bc-title">${esc(c.name)}</h3><p class="sub">${esc(num.text||c.phone)}</p>
        <p class="wa-bc-msg">${esc(msg)}</p><p class="wa-dialog-error" role="alert">${num.error?esc(num.error)+" Fix it in Contacts.":""}</p>
        <div class="ask-actions"><button type="button" class="plain" data-bc="close">Stop here</button><button type="button" class="ghost" data-bc="skip">Skip</button>
        ${opened?'<button type="button" class="ghost" data-bc="open">Open again</button><button type="button" class="btn" data-bc="sent">I sent it, next</button>':`<button type="button" class="btn" data-bc="open"${num.error?" disabled":""}>Open in WhatsApp</button>`}</div></div>`;
      ($(".btn:not(:disabled)",dlg)||$("[data-bc=skip]",dlg)).focus();
    };
    dlg.addEventListener("click",e=>{
      const act=e.target.closest("[data-bc]")?.dataset.bc,c=left()[0];if(!act)return;
      if(act==="close")return dlg.close();
      const num=inboxApi().readNumber(c.phone),msg=words(c);
      if(act==="open"){window.open(waChatLink({number:num.text,text:msg}),"_blank","noopener");opened=true;}
      if(act==="skip"){skipped.push(c.id);opened=false;}
      if(act==="sent"){const b=saved.broadcast;if(!change(s=>{s.broadcast={...b,done:[...b.done,c.id]};}))return dlg.close();inboxApi().recordSent?.({phone:num.text,body:msg});opened=false;}
      step();
    });
    dlg.addEventListener("close",()=>{dlg.remove();paintReach();$("#wa-bc-start",pTools).focus({preventScroll:true});});
    document.body.appendChild(dlg);dlg.showModal();step();
  };
  const paintLink=()=>{
    const url=waChatLink(saved.link),digits=String(saved.link.number||"").replace(/\D/g,"");
    $("#wa-link-out",pTools).textContent=url||(!digits?"Add your number to get the link.":/^0(?!0)/.test(digits)?"Start with the country code, like +92 instead of 0.":"Enter the full number with its country code.");
    $("#wa-link-out",pTools).classList.toggle("is-link",!!url);
    $$("[data-wa-link]",pTools).forEach(b=>{b.disabled=!url;});$$("#wa-link-form .wt-row",pTools).forEach(r=>{r.hidden=!url;});
    const code=url?qrCode(url):null;
    $("#wa-qr",pTools).hidden=!url;$("#wa-qr-save",pTools).hidden=!code;
    $("#wa-qr-code",pTools).innerHTML=code?`<svg viewBox="-4 -4 ${code.size+8} ${code.size+8}" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fff" d="M-4-4h${code.size+8}v${code.size+8}h-${code.size+8}z"/><path fill="#000" d="${code.path}"/></svg>`:"<p>The first message is too long for a QR code. Make it shorter.</p>";
    toolStates();
  };
  const saveQr=()=>{
    const code=qrCode(waChatLink(saved.link)),px=Math.ceil(1000/(code.size+8)),box=document.createElement("canvas"),pen=box.getContext("2d");
    box.width=box.height=(code.size+8)*px;
    pen.fillStyle="#fff";pen.fillRect(0,0,box.width,box.height);
    pen.fillStyle="#000";pen.scale(px,px);pen.translate(4,4);pen.fill(new Path2D(code.path));
    box.toBlob(blob=>{
      if(!blob)return toast("The picture could not be made. Take a screenshot of the code.");
      const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="whatsapp-qr-code.png";a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),4000);
    });
  };

  // Services and prices
  let editing="";
  const serviceWords=x=>[[x.name,x.price].filter(Boolean).join(": "),x.text,x.url].filter(Boolean).join("\n");
  const paintServices=()=>{
    $("#wa-sv-list",pTools).innerHTML=saved.services.map(x=>row(esc(x.name),esc([x.text,x.url].filter(Boolean).join(" · ")),
      `<b class="wa-price">${esc(x.price||"")}</b><button type="button" class="chat-quiet" data-wa-sv="${esc(x.id)}" aria-label="Edit ${esc(x.name)}">Edit</button>`
      +rowMenu("More for "+esc(x.name),menuBtn(`data-wa-sv-copy="${esc(x.id)}"`,"copy","Copy text")+menuBtn(`data-wa-sv-drop="${esc(x.id)}"`,"trash","Delete"," danger")))).join("")
      ||none("No service yet.","Add what you sell with its price, and answer “how much” in two taps.");
    $("#wa-sv-copy",pTools).closest(".wt-row").hidden=!saved.services.length;
    toolStates();
  };
  const editService=(x,open=!!x)=>{
    editing=x?x.id:"";
    const form=$("#wa-sv-form",pTools);
    form.hidden=!open;$("#wa-sv-new",pTools).hidden=open;
    for(const k of ["name","price","text","url"])$("#wa-sv-"+k,pTools).value=x?.[k]||"";
    $("#wa-sv-save",pTools).textContent=x?"Save changes":"Add service";$(".wt-status",form).textContent="";
    if(open)$("#wa-sv-name",pTools).focus();
  };

  // Numbers: what people wrote and what the owner marked as sent, day by day
  let days=7;
  const howLong=ms=>{const m=Math.round(ms/60000);return m<60?Math.max(1,m)+" min":m<1440?Math.round(m/60)+" h":plural(Math.round(m/1440),"day","days");};
  const paintNumbers=()=>{
    const box=$("#wa-numbers",pTools),from=new Date();from.setHours(0,0,0,0);from.setDate(from.getDate()-days+1);
    const SENT=["marked_sent","accepted","sent","delivered","read"],slots=Array.from({length:days},(_,i)=>{const d=new Date(from);d.setDate(d.getDate()+i);return {d,in:0,out:0};});
    let newChats=0;const waits=[];
    for(const t of threads()){
      const log=t.log.filter(m=>m.at).sort((a,b)=>a.at-b.at);let asked=0;
      if(log[0]?.at>=+from)newChats++;
      for(const m of log){
        const sent=!m.in&&SENT.includes(m.status);
        if(m.in&&!asked)asked=m.at;
        if(sent&&asked){if(m.at>=+from)waits.push(m.at-asked);asked=0;}
        const slot=m.at>=+from&&slots.findLast(s=>m.at>=+s.d);
        if(slot&&m.in)slot.in++;else if(slot&&sent)slot.out++;
      }
    }
    const sum=k=>slots.reduce((a,s)=>a+s[k],0),got=sum("in"),out=sum("out");waits.sort((a,b)=>a-b);
    $$("[data-wa-days]",pTools).forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.waDays)===days)));
    if(!got&&!out){box.innerHTML=`<div class="empty"><b>Nothing in these ${days} days.</b> Messages you add and replies you mark as sent are counted here.</div>`;return;}
    const top=Math.max(...slots.map(s=>Math.max(s.in,s.out)),4),nice=Math.ceil(top/4)*4,W=640,H=200,L=28,B=22,step=(W-L)/days,bar=Math.min(16,(step-6)/2),y=n=>8+(H-B-8)*(1-n/nice);
    const day=d=>d.toLocaleDateString("en-GB",{day:"numeric",month:"short"}),pillar=(x,n,cls)=>n?`<path class="${cls}" d="M${x} ${H-B}V${y(n)+Math.min(4,bar/2)}q0-${Math.min(4,bar/2)} ${Math.min(4,bar/2)}-${Math.min(4,bar/2)}h${bar-2*Math.min(4,bar/2)}q${Math.min(4,bar/2)} 0 ${Math.min(4,bar/2)} ${Math.min(4,bar/2)}V${H-B}z"/>`:"";
    box.innerHTML=`<dl class="v-stats"><div><dt>Messages from people</dt><dd>${got}</dd></div><div><dt>Replies marked as sent</dt><dd>${out}</dd></div><div><dt>New chats</dt><dd>${newChats}</dd></div>${waits.length?`<div><dt>Usual time to answer</dt><dd>${howLong(waits[Math.floor(waits.length/2)])}</dd></div>`:""}</dl>
      <figure class="wa-chart"><figcaption><span class="is-in">From people</span><span class="is-out">Marked as sent</span></figcaption>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Messages for each day. The table below has the same numbers.">${[0,nice/2,nice].map(n=>`<path class="wa-grid" d="M${L} ${y(n)}H${W}"/><text x="${L-8}" y="${y(n)+4}" text-anchor="end">${n}</text>`).join("")}
      ${slots.map((s,i)=>{const x=L+i*step+step/2;return pillar(x-bar-1,s.in,"is-in")+pillar(x+1,s.out,"is-out")+(days===7||i%5===4?`<text x="${x}" y="${H-4}" text-anchor="middle">${day(s.d)}</text>`:"")+`<rect class="wa-hit" data-tip="${esc(day(s.d)+": "+s.in+" from people, "+s.out+" marked as sent")}" x="${L+i*step}" y="0" width="${step}" height="${H-B}"/>`;}).join("")}</svg><p class="wa-tip" id="wa-tip" hidden></p></figure>
      <details class="wa-rules"><summary>Show as a table</summary><table class="v-table"><thead><tr><th scope="col">Day</th><th scope="col" class="v-num">From people</th><th scope="col" class="v-num">Marked as sent</th></tr></thead><tbody>${slots.map(s=>`<tr><td>${day(s.d)}</td><td class="v-num">${s.in}</td><td class="v-num">${s.out}</td></tr>`).join("")}</tbody></table></details>`;
  };
  const paintProfile=()=>{
    const p=saved.profile,line=[p.about,p.hours].filter(Boolean).join(" · ");
    $("#wt-wa-profile-preview",pTools).innerHTML=`${faceChip(p.name||"WA")}<div><b>${esc(p.name||"Your business name")}</b><small>${esc(line||"What you do and when you’re open")}</small></div>`;
    $("#wa-profile-copy",pTools).disabled=!(p.name||line);toolStates();
  };

  const paintSetup=()=>{
    const state=$(".wa-setup",sec)?.dataset.waState,signed=typeof backend==="object"&&!!backend.token;
    $("#wa-step-service",pSetup).textContent={reachable:"The service answers.",checking:"Checking…",unavailable:"The service does not answer. Details are below.",unsaved:"Save the new address below, then check it."}[state]||"Not checked yet.";
    $("#wa-step-account",pSetup).textContent=signed?"You are signed in.":"You are not signed in.";
    $("#wa-step-signin",pSetup).hidden=signed;
  };
  // On a wide page the tools stand beside their list. On a phone the list comes first and a tool opens over it.
  let picked="followups";
  const pickTool=(id,open=true)=>{
    picked=TOOLS.some(t=>t[0]===id)?id:"followups";
    $("#wt-wa-extra",pTools).classList.toggle("is-open",open);
    $$("[data-wa-pick]",pTools).forEach(b=>{if(b.dataset.waPick===picked)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current");});
    $$("[data-wa-tool]",pTools).forEach(s=>{s.hidden=s.dataset.waTool!==picked;});
    if(picked==="numbers")paintNumbers();
  };
  // Fields take what is saved, but never while somebody is typing in them.
  const put=(id,v)=>{const el=$(id,pTools);if(document.activeElement!==el)el.value=v||"";};
  const paintTools=()=>{
    if(!$("#wa-bc-text",pTools).value)$("#wa-bc-text",pTools).value=saved.broadcast.text||"";
    put("#wa-link-number",saved.link.number);put("#wa-link-text",saved.link.text);
    if(!pTools.contains(document.activeElement)||!document.activeElement.closest("#wa-profile-form")){put("#wt-wa-pname",saved.profile.name);put("#wt-wa-pabout",saved.profile.about);put("#wt-wa-phours",saved.profile.hours);}
    paintFollowups();paintReach();paintLink();paintProfile();paintServices();if(picked==="numbers")paintNumbers();
  };
  const repaint=()=>{
    const tab=sec.dataset.waActiveTab;
    if(tab==="automation"||tab==="tools")fresh();
    if(tab==="automation")paintAuto();
    if(tab==="tools")paintTools();
    if(tab==="setup")paintSetup();
  };
  const setTab=(tab,toolId)=>{
    const valid=TABS.some(t=>t[0]===tab)?tab:"chats";
    sec.dataset.waActiveTab=valid;
    try{sessionStorage.setItem("sm-wa-tab",valid);}catch(e){}
    $$("[data-wa-tab]",tabBar).forEach(b=>{const on=b.dataset.waTab===valid;b.setAttribute("aria-selected",String(on));b.tabIndex=on?0:-1;});
    for(const id in panels)panels[id].hidden=id!==valid;
    headActs.hidden=valid!=="chats";
    if(valid==="tools")pickTool(toolId||picked,!!toolId);
    repaint();
    if(valid==="chats")inboxApi()?.showNewest?.();
  };
  // A funnel, Contacts or another tab may have changed the lists while this page was away.
  let here=sec.classList.contains("active");
  new MutationObserver(()=>{const on=sec.classList.contains("active");if(on&&!here)repaint();here=on;}).observe(sec,{attributes:true,attributeFilter:["class"]});
  window.addEventListener("storage",e=>{if([WA_TOOLS_KEY,"sm-contacts"].includes(e.key)&&here)repaint();});
  sec.addEventListener("click",e=>$$(".wa-row-more[open]",sec).forEach(d=>{if(!d.contains(e.target))d.open=false;}));
  sec.addEventListener("keydown",e=>{const d=e.key==="Escape"&&e.target.closest(".wa-row-more[open]");if(d){d.open=false;$("summary",d).focus();}});
  tabBar.addEventListener("click",e=>{const b=e.target.closest("[data-wa-tab]");if(b)setTab(b.dataset.waTab);});
  tabBar.addEventListener("keydown",e=>{
    const all=$$("[data-wa-tab]",tabBar),at=all.indexOf(document.activeElement);if(at<0)return;
    const to={ArrowRight:(at+1)%all.length,ArrowLeft:(at+all.length-1)%all.length,Home:0,End:all.length-1}[e.key];
    if(to===undefined)return;
    e.preventDefault();setTab(all[to].dataset.waTab);all[to].focus();
  });
  $("#wa-inbox-setup-btn",sec)?.addEventListener("click",()=>setTab("setup"));
  pSetup.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.id==="wa-step-signin")openSettings(true);
    if(b.id==="wa-step-check")$('.wa-setup [data-act="checkWhatsApp"]',sec)?.click();
    if(b.id==="wa-step-how"){companion.open=true;const guide=$("#wa-setup-guide",sec);guide.open=true;guide.scrollIntoView({block:"start"});$("summary",guide).focus({preventScroll:true});}
  });
  const service=$(".wa-setup",sec);if(service)new MutationObserver(paintSetup).observe(service,{attributes:true,attributeFilter:["data-wa-state"]});

  // The pill says where the conversations live
  const statusEl=$("#wa-inbox-status",sec);
  const syncModePill=()=>{const live=inboxApi()?.onDevice?.()===false;modePill.textContent=live?"Shared inbox":"On this device. You press Send in WhatsApp";modePill.classList.toggle("posted",live);};
  syncModePill();
  if(statusEl)new MutationObserver(syncModePill).observe(statusEl,{childList:true,characterData:true,subtree:true});

  // 5. Automation
  document.addEventListener("wa-rules-change",()=>{if(!pAuto.hidden)paintAuto();});
  $("#wa-try-form",pAuto).addEventListener("submit",e=>e.preventDefault());
  $("#wa-try-form",pAuto).addEventListener("input",paintTry);
  $("#wa-stop-form",pAuto).addEventListener("submit",e=>{
    e.preventDefault();
    const box=$("#wa-stop-word",pAuto),word=box.value.trim().toLowerCase();
    if(!word)return box.focus();
    fresh();
    if([...BUILT_IN,...saved.optOut].includes(word)){toast("This word is already in the list");return box.focus();}
    if(saved.optOut.length>=30)return toast("You can add 30 words of your own");
    saved.optOut.push(word);if(!keep())return;
    box.value="";paintStop();paintTry();toast("Word added");
  });
  $("#wa-lead-form",pAuto).addEventListener("submit",e=>{
    e.preventDefault();
    const box=$("#wt-wa-rule",pAuto),keyword=box.value.trim(),st=$(".wt-status",e.target);
    st.textContent="";fresh();
    if(!keyword){st.textContent="Write the word to look for, like “price”.";return box.focus();}
    if(saved.rules.some(r=>r.keyword.toLowerCase()===keyword.toLowerCase())){st.textContent="There is already a rule for this word.";return box.focus();}
    if(saved.rules.length>=50){st.textContent="You have 50 rules. Remove one first.";return;}
    saved.rules.push({id:"war_"+Date.now(),keyword,stage:$("#wt-wa-field",pAuto).value,createdAt:new Date().toISOString()});
    if(!keep())return;
    box.value="";paintAuto();toast("Rule saved");
  });
  pAuto.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.waEdit)return inboxApi()?.editRule?.(b.dataset.waEdit);
    if(b.id==="wa-reply-add")return inboxApi()?.addKeywordRule?.();
    if(b.dataset.waFlip){
      const key=b.dataset.waFlip,on=b.getAttribute("aria-checked")==="true";
      if(inboxApi().setRulePaused(key,on))$$("[data-wa-flip]",pAuto).find(x=>x.dataset.waFlip===key)?.focus({preventScroll:true});
      return;
    }
    if(b.dataset.waUp){if(inboxApi().moveRuleUp(b.dataset.waUp))$("#wa-reply-list",pAuto).querySelector("[data-wa-up],[data-wa-edit]")?.focus({preventScroll:true});return;}
    if(b.dataset.waDrop){
      const undo=inboxApi().deleteRule(b.dataset.waDrop);if(!undo)return;
      $("#wa-reply-add",pAuto).focus({preventScroll:true});
      return toast("Reply removed",undo);
    }
    if(b.dataset.waUnstop){
      const word=b.dataset.waUnstop;
      if(!change(s=>{s.optOut=s.optOut.filter(w=>w!==word);}))return;
      paintStop();$("#wa-stop-word",pAuto).focus({preventScroll:true});
      return toast("Word removed",()=>{if(change(s=>{if(!s.optOut.includes(word))s.optOut.push(word);})){paintStop();paintTry();}});
    }
    if(b.dataset.waDelRule){
      const gone=saved.rules.find(r=>r.keyword===b.dataset.waDelRule);
      if(!gone||!change(s=>{s.rules=s.rules.filter(r=>r.keyword!==gone.keyword);}))return;
      paintAuto();$("#wt-wa-rule",pAuto).focus({preventScroll:true});
      return toast("Rule removed",()=>{if(change(s=>{s.rules.push(gone);}))paintAuto();});
    }
    if(b.dataset.waRun){
      const rule=saved.rules.find(r=>r.keyword===b.dataset.waRun);let n=0;
      if(!rule)return paintAuto();
      for(const t of matches(rule).fresh){
        if(!crm().saveManualSource({...person(t),stage:rule.stage,note:"WhatsApp chat mentioned “"+rule.keyword+"”"}).ok)break;
        n++;
      }
      paintAuto();
      toast(n?plural(n,"person","people")+" added to Contacts":"Contacts is full or could not be saved");
    }
  });

  // 6. Tools
  // A reminder that a funnel wrote (id "ff_") belongs to a step of a contact. The funnel writes it again unless the step is marked as taken.
  const funnelStep=(it,taken,text)=>{
    const list=store.get("sm-contacts",[]),c=Array.isArray(list)&&list.find(x=>x?.id===it.contactId),now=new Date().toISOString();
    if(!c)return;
    c.follow={...c.follow};if(taken)c.follow[it.stepId]=now;else delete c.follow[it.stepId];
    c.timeline=[{at:now,source:"Follow-up",text},...(c.timeline||[])].slice(0,100);c.updatedAt=now;
    if(!store.set("sm-contacts",list))return;
    window.recordBackupBaselineKey?.("sm-contacts",JSON.stringify(list));crm()?.render?.();
  };
  const fromFunnel=it=>!!(it?.funnelId&&String(it.id).startsWith("ff_"));
  const saveFollowup=f=>{
    fresh();
    let old=saved.scheduled.find(x=>f.id&&x.id===f.id);
    if(fromFunnel(old)){ /* The changed one becomes your own reminder. */
      const it=old;old=null;
      saved.scheduled=saved.scheduled.filter(x=>x!==it);
      f={...f,label:f.label||it.label,contactId:it.contactId};
      funnelStep(it,true,"Follow-up moved: "+it.label);
    }
    if(!old&&saved.scheduled.length>=200)return false;
    if(old)Object.assign(old,f);else saved.scheduled.push({...f,id:"was_"+Date.now()+Math.random().toString(36).slice(2,5),createdAt:new Date().toISOString()});
    if(!keep())return false;
    followupsChanged();return true;
  };
  const doneFollowup=(id,funnelKnows=false)=>{
    fresh();
    const at=saved.scheduled.findIndex(x=>x.id===id);if(at<0)return;
    const [gone]=saved.scheduled.splice(at,1);
    if(!keep())return;
    if(changing===id)editFollowup(null);
    const mine=fromFunnel(gone)&&!funnelKnows; /* The funnel page hears the Done button in this list by itself. */
    if(mine)funnelStep(gone,true,"Follow-up done: "+gone.label);
    followupsChanged();
    toast("Follow-up done",()=>{if(!change(s=>{if(!s.scheduled.some(x=>x.id===gone.id))s.scheduled.push(gone);}))return;if(mine)funnelStep(gone,false,"Follow-up is open again");followupsChanged();});
  };
  $("#wa-fu-form",pTools).addEventListener("submit",e=>{
    e.preventDefault();
    const st=$(".wt-status",e.target),pick=$("#wa-fu-chat",pTools),box=$("#wt-wa-msg",pTools),time=$("#wt-wa-when",pTools);
    const msg=box.value.trim(),at=new Date(time.value);
    st.textContent="";
    if(!pick.value&&!changing){st.textContent="Add a chat first.";return;}
    if(!msg){st.textContent="Write the message you want to send.";return box.focus();}
    if(isNaN(at)||at<=new Date()){st.textContent="Pick a time in the future.";return time.focus();}
    if(!changing&&saved.scheduled.length>=200){st.textContent="You have 200 follow-ups. Finish some first.";return;}
    if(!saveFollowup({id:changing,chat:pick.value,name:pick.selectedOptions[0].textContent,msg,at:at.toISOString(),label:$("#wt-wa-label",pTools).value}))return;
    editFollowup(null);paintFollowups();
    toast("Follow-up set for "+when(at));
  });
  $("#wa-link-form",pTools).addEventListener("input",()=>{
    const typed=$("#wa-link-number",pTools).value.trim(); /* 0300 1234567 becomes the full number; one with a plus stays as typed. */
    saved.link={number:/^0[1-9]/.test(typed)?inboxApi()?.readNumber?.(typed).text||typed:typed,text:$("#wa-link-text",pTools).value.trim()};
    const link=saved.link;change(s=>{s.link=link;});paintLink();});
  $("#wa-link-form",pTools).addEventListener("submit",e=>e.preventDefault());
  $("#wa-bc-stage",pTools).addEventListener("change",paintReach);
  $("#wa-bc-text",pTools).addEventListener("input",paintReach);
  $("#wa-bc-stop",pTools).addEventListener("change",e=>{const on=e.target.checked;change(s=>{if(on)delete s.broadcast.stop;else s.broadcast.stop=false;});paintReach();});
  $("#wa-profile-form",pTools).addEventListener("submit",e=>{
    e.preventDefault();
    const profile={name:$("#wt-wa-pname",pTools).value.trim(),about:$("#wt-wa-pabout",pTools).value.trim(),hours:$("#wt-wa-phours",pTools).value.trim()};
    if(!change(s=>{s.profile=profile;}))return;
    paintProfile();toast("Business profile saved");
  });
  $("#wa-sv-form",pTools).addEventListener("submit",e=>{
    e.preventDefault();
    const st=$(".wt-status",e.target),x={};for(const k of ["name","price","text","url"])x[k]=$("#wa-sv-"+k,pTools).value.trim();
    st.textContent="";
    if(!x.name){st.textContent="Write the name of the service.";return $("#wa-sv-name",pTools).focus();}
    if(x.url&&!/^https?:\/\/\S+\.\S+$/i.test(x.url)){st.textContent="The link has to start with https://";return $("#wa-sv-url",pTools).focus();}
    fresh();
    if(!editing&&saved.services.length>=100){st.textContent="You have 100 services. Delete one first.";return;}
    if(!change(s=>{const old=s.services.find(o=>o.id===editing);if(old)Object.assign(old,x);else s.services.push({...x,id:"wsv_"+Date.now()});}))return;
    toast(editing?"Service saved":"Service added");editService(null);paintServices();
  });
  // The chart says its numbers for the day under the pointer. The table has the same for a keyboard.
  const tip=e=>{
    const hit=e.target.closest?.(".wa-hit"),box=$("#wa-tip",pTools);if(!box)return;
    box.hidden=!hit;if(!hit)return;
    box.textContent=hit.dataset.tip;
    const fig=box.parentElement.getBoundingClientRect(),r=hit.getBoundingClientRect();
    box.style.setProperty("--x",Math.max(0,Math.min(r.left+r.width/2-fig.left-box.offsetWidth/2,fig.width-box.offsetWidth))+"px");
  };
  $("#wa-numbers",pTools).addEventListener("pointermove",tip);
  $("#wa-numbers",pTools).addEventListener("pointerleave",tip);
  pTools.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.waPick){pickTool(b.dataset.waPick);repaint();if(getComputedStyle($(".wa-tool-back",pTools)).display!=="none")$("#wa-tool-"+picked,pTools).focus({preventScroll:true});return;}
    if("waToolBack" in b.dataset){pickTool(picked,false);return $('[data-wa-pick="'+picked+'"]',pTools).focus();}
    const item=id=>readWaTools().scheduled.find(x=>x.id===id);
    if(b.dataset.waOpen){
      const it=item(b.dataset.waOpen);if(!it)return paintFollowups();
      setTab("chats");
      if(it.chat){if(!inboxApi()?.openThread?.(it.chat,it.msg))toast("This chat isn’t here anymore");return;}
      const c=store.get("sm-contacts",[]).find?.(x=>x?.id===it.contactId);
      return inboxApi()?.openFor?.({name:it.name,phone:c?.phone||"",contactId:it.contactId||"",draft:it.msg});
    }
    if(b.dataset.waDelSched)return doneFollowup(b.dataset.waDelSched,true);
    if(b.dataset.waEditSched){const it=item(b.dataset.waEditSched);return it?editFollowup(it):paintFollowups();}
    if(b.id==="wa-fu-new"){editFollowup(null,true);return;}
    if(b.id==="wa-fu-cancel"){editFollowup(null);return paintFollowups();}
    if(b.id==="wa-bc-agree")return chooseAgreed();
    if(b.id==="wa-qr-save")return saveQr();
    if(b.dataset.waDays){days=Number(b.dataset.waDays);return paintNumbers();}
    const sv=id=>saved.services.find(x=>x.id===id);
    if(b.id==="wa-sv-new")return editService(null,true);
    if(b.id==="wa-sv-cancel"){editService(null);return $("#wa-sv-new",pTools).focus();}
    if(b.dataset.waSv)return editService(sv(b.dataset.waSv));
    if(b.dataset.waSvCopy)return copyText(serviceWords(sv(b.dataset.waSvCopy)),"Text copied");
    if(b.id==="wa-sv-copy")return copyText(saved.services.map(serviceWords).join("\n\n"),"List copied");
    if(b.dataset.waSvDrop){
      const gone=sv(b.dataset.waSvDrop),at=saved.services.indexOf(gone);
      if(!gone||!change(s=>{s.services=s.services.filter(x=>x.id!==gone.id);}))return;
      if(editing===gone.id)editService(null);
      paintServices();$("#wa-sv-new",pTools).focus({preventScroll:true});
      return toast("Service deleted",()=>{if(change(s=>{s.services.splice(at,0,gone);}))paintServices();});
    }
    if(b.id==="wa-bc-start")return runBroadcast();
    if(b.id==="wa-move-out")return inboxApi()?.exportChats?.();
    if(b.id==="wa-move-in"){setTab("chats");return inboxApi()?.pickImport?.();}
    if(b.id==="wa-bc-copy"){const list=people().map(c=>inboxApi()?.readNumber?.(c.phone).text||c.phone);return copyText(list.join("\n"),plural(list.length,"number","numbers")+" copied");}
    if(b.id==="wa-profile-copy")return copyText([saved.profile.name,saved.profile.about,saved.profile.hours].filter(Boolean).join("\n"),"Profile text copied");
    const url=waChatLink(saved.link);
    if(b.dataset.waLink==="copy")copyText(url,"Link copied");
    if(b.dataset.waLink==="open")window.open(url,"_blank","noopener");
    if(b.dataset.waLink==="post")addLinkToPost(url);
    if(b.dataset.waLink==="bio")addBioLink("Chat on WhatsApp",url);
  });

  /* openChat, findChat and chatLink are for other pages, like Contacts. The follow-up functions are for the chat itself. */
  window.OmniWhatsAppHub={show:(tab,toolId)=>setTab(tab,toolId||(tab==="tools"?"followups":"")),link:()=>waChatLink(readWaTools().link),
    openChat:who=>{openSection("whatsapp");setTab("chats");return inboxApi()?.openFor?.(who)||false;},
    findChat:({phone="",contactId=""}={})=>{
      const num=String(phone).replace(/\D/g,"").replace(/^0+/,"");
      return threads().find(t=>(contactId&&t.contactId===contactId)||(num.length>=7&&t.phone.replace(/\D/g,"").endsWith(num)))||null;
    },
    chatLink:(phone,text="")=>waChatLink({number:inboxApi()?.readNumber?.(phone).text||"",text}),
    followups:chat=>readWaTools().scheduled.filter(f=>f.chat===chat).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)),
    saveFollowup,doneFollowup,
    takeFollowups:chat=>{
      fresh();
      const gone=saved.scheduled.filter(f=>f.chat===chat);
      if(!gone.length)return [];
      saved.scheduled=saved.scheduled.filter(f=>f.chat!==chat);
      if(!keep())return [];
      followupsChanged();return gone;
    },
    putFollowups:list=>{if(!list?.length)return;fresh();saved.scheduled.push(...list);if(keep())followupsChanged();}};
  let first="chats";try{first=sessionStorage.getItem("sm-wa-tab")||"chats";}catch(e){}
  setTab(first);
}

/* My team: the workspaces, one for each brand or client (workspaces.js), and the account groups inside the open one.
   The groups were called brands before. The group in use decides which account Compose opens with. */
const BRANDS_KEY="sm-brands";
const accountId=p=>basePlatform(p.name)+"|"+p.user;
function readBrands(){
  const isObj=v=>!!v&&typeof v==="object"&&!Array.isArray(v);
  let list=store.get(BRANDS_KEY,null);
  if(!Array.isArray(list)){
    // v108 kept accounts as one line of free text. Match it to real accounts and keep the words that match nothing.
    const old=store.get("wt-workspaces-v1",null),active=store.get("wt-workspace-active","");
    if(!Array.isArray(old))return [];
    list=old.filter(w=>isObj(w)&&w.name).map((w,i)=>{
      const text=String(w.accounts||"").toLowerCase();
      return {id:"br_"+i+"_"+Date.now(),name:String(w.name).slice(0,60),active:w.name===active,note:String(w.accounts||"").slice(0,300),
        accounts:PLATFORMS.filter(p=>p.user&&!isPlaceholderHandle(p.user)&&text.includes(String(p.user).toLowerCase())).map(accountId)};
    });
    if(store.set(BRANDS_KEY,list))["wt-workspaces-v1","wt-workspace-active"].forEach(k=>localStorage.removeItem(k));
  }
  return list.filter(b=>isObj(b)&&b.name).map(b=>({...b,accounts:Array.isArray(b.accounts)?b.accounts:[]}));
}
function teamExtra(){
  const sec=$("#s-team");if(!sec||$("#wt-team"))return;
  let brands=readBrands(),editing="";
  const wrap=document.createElement("div");wrap.id="wt-team";
  const keep=()=>{if(store.set(BRANDS_KEY,brands))return true;brands=readBrands();toast("Browser storage is full or blocked. Nothing was saved.");return false;};
  const label=id=>{const p=PLATFORMS.find(x=>accountId(x)===id);return p?basePlatform(p.name)+" "+p.user:"";};
  const paint=()=>{
    const W=window.OmniWorkspaces,spaces=W?.list().filter(w=>!w.archived)||[];
    wrap.innerHTML=`<div class="tm-spaces">${spaces.map(w=>{const i=W.inside(w.id),facts=plural(i.posts,"post","posts")+", "+plural(i.contacts,"contact","contacts");
        return `<button type="button" class="tm-space"${w.open?' aria-current="true"':""} data-ws-go="${esc(w.id)}">${W.tile(w.id)}<span class="v-row-main"><span class="v-title">${esc(w.name)}</span><span class="v-meta">${facts}</span>${w.open?'<span class="v-status posted">Open now</span>':i.due?`<span class="v-status draft">${i.due} due</span>`:""}</span></button>`;}).join("")}
        <button type="button" class="tm-space tm-space-new" id="tm-ws-new"><span class="tm-plus" aria-hidden="true"></span><span class="v-row-main"><span class="v-title">New workspace</span><span class="v-meta">For one more brand or client</span></span></button></div>
      <div class="row tm-under"><button type="button" class="ghost" data-ws-act="manage">Manage workspaces</button>${brands.length?"":'<button type="button" class="ghost v-quiet" id="wt-group-new">New account group</button>'}</div>
      ${brands.length?`<h3 class="tm-h">Account groups<button type="button" class="tm-link" id="wt-group-new">New group</button></h3>
      <p class="hintline">For several accounts inside this workspace. The group in use picks the account when you write a post.</p>
      <div class="v-rows">${brands.map(b=>{
        const names=b.accounts.map(label).filter(Boolean),open=editing===b.id;
        return `<div class="v-row" data-brand="${esc(b.id)}"><div class="v-row-main"><span class="v-title">${esc(b.name)}</span>
        ${open?`<fieldset class="tm-pick"><legend class="sr-only">Accounts in this group</legend>${PLATFORMS.map(p=>`<label><input type="checkbox" value="${esc(accountId(p))}"${b.accounts.includes(accountId(p))?" checked":""}>${platChip(p.name)}<span><b>${esc(p.user||basePlatform(p.name))}</b><small>${esc(basePlatform(p.name))}</small></span></label>`).join("")||"<p>Add an account in Accounts first.</p>"}</fieldset>
        <div class="row"><button type="button" class="btn" data-brand-act="save">Save accounts</button><button type="button" class="ghost" data-brand-act="cancel">Cancel</button></div></div>`
        :`<span class="v-meta">${names.length?esc(names.join(", ")):b.note?esc(b.note)+". Choose the matching accounts.":"No accounts chosen yet"}</span></div>
        ${b.active?'<span class="v-status posted">In use</span>':""}<div class="acts">${b.active?'<button type="button" class="ghost" data-brand-act="stop">Stop using</button>':names.length?'<button type="button" class="ghost" data-brand-act="use">Use this group</button>':'<button type="button" class="ghost" data-brand-act="edit">Choose accounts</button>'}<span class="tm-menu"><button type="button" class="ghost icon-more" aria-haspopup="menu" aria-expanded="false" aria-label="More for ${esc(b.name)}" title="More actions" data-act="toggleMore" data-ev="click" data-args='["$this",0]'><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="5" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="19" r="1.8" fill="currentColor"/></svg></button><div class="more-menu" role="menu" hidden>${names.length?'<button type="button" role="menuitem" data-brand-act="edit">Choose accounts</button>':""}<button type="button" role="menuitem" data-brand-act="split">Make it a workspace</button><button type="button" role="menuitem" class="danger" data-brand-act="remove">Remove</button></div></span></div>`}</div>`;}).join("")}</div>`:""}`;
  };
  // Compose remembers one account per platform. Using a brand sets that memory to the brand's accounts.
  const use=b=>{
    brands.forEach(x=>{x.active=x===b;});
    if(!keep())return false;
    [...b.accounts].reverse().forEach(id=>{const at=id.indexOf("|");try{localStorage.setItem("sm-account-"+id.slice(0,at),id.slice(at+1));}catch(e){}});
    const pick=document.getElementById("p-account");if(pick)pick.innerHTML="";
    renderAccountSelect();return true;
  };
  paint();
  ($("#tm-spaces",sec)||sec).appendChild(wrap);
  const newGroup=async()=>{
    const name=((await askPrompt("Name of the account group"))||"").replace(/\s+/g," ").trim().slice(0,60);
    if(!name)return;
    if(brands.some(b=>b.name.toLowerCase()===name.toLowerCase()))return toast("You already have a group with this name");
    if(brands.length>=50)return toast("You have 50 groups. Remove one first.");
    const b={id:"br_"+Date.now(),name,active:false,note:"",accounts:[]};
    brands.push(b);if(!keep())return;
    editing=b.id;paint();$(`[data-brand="${b.id}"] input`,wrap)?.focus();
  };
  window.addEventListener("omni-workspaces-changed",()=>{if(!wrap.contains(document.activeElement)||!editing)paint();});
  // an import, or an account with a new handle, changed the saved groups
  window.addEventListener("omni-team-spaces",()=>{if(!editing){brands=readBrands();paint();}});
  wrap.addEventListener("click",e=>{
    if(e.target.closest("#wt-group-new"))return void newGroup();
    if(e.target.closest("#tm-ws-new"))return void window.OmniWorkspaces?.openNew({});
    const btn=e.target.closest("[data-brand-act]");if(!btn)return;closeMoreMenus();
    const id=btn.closest("[data-brand]").dataset.brand,b=brands.find(x=>x.id===id),act=btn.dataset.brandAct;if(!b)return;
    if(act==="split")return window.OmniWorkspaces?.openNew({name:b.name,accounts:PLATFORMS.filter(p=>b.accounts.includes(accountId(p))).map(p=>({name:p.name,user:p.user,url:p.url||"",color:p.color||"#888"}))});
    if(act==="edit"||act==="cancel")editing=act==="edit"?id:"";
    if(act==="save"){
      b.accounts=$$(".tm-pick input:checked",btn.closest("[data-brand]")).map(i=>i.value);b.note="";editing="";
      if(b.active&&b.accounts.length?!use(b):!keep())return;
      toast("Accounts saved for "+b.name);
    }
    if(act==="use"){if(!use(b))return;toast("Compose now opens with "+b.name+" accounts");}
    if(act==="stop"){b.active=false;if(!keep())return;}
    if(act==="remove"){
      const at=brands.indexOf(b);brands.splice(at,1);if(!keep())return;
      toast(b.name+" removed",()=>{brands.splice(at,0,b);if(keep())paint();});
    }
    paint();$(`[data-brand="${CSS.escape(id)}"] [data-brand-act]`,wrap)?.focus({preventScroll:true});
  });
}

/* Settings: bring over what v108 saved. The controls themselves are in settings-tabs.js. */
function settingsExtra(){
  const old=store.get("wt-settings-v1",null);if(!old||typeof old!=="object")return;
  // v108 saved a second name here that nothing else read.
  const keys={"New messages":"messages","New comments":"comments","Follow-up due":"followups","Post published / failed":"posts","Token expiring":"tokens"},mute={};
  for(const k in keys)if(old.notifs&&old.notifs[k]===false)mute[keys[k]]=true;
  if(!store.get("sm-profile-name","")&&typeof old.name==="string"&&old.name!=="Asad Farooq")store.set("sm-profile-name",old.name.slice(0,60));
  if(setAppPrefs({role:old.role==="Co-Founder at Pixel2Tech"?"":String(old.role||"").slice(0,80),mute}))localStorage.removeItem("wt-settings-v1");
  window.OmniSettings?.apply();
}

/* AI chat history collapsible, GPT style */
function chatCollapse(){
  const shell=$(".chat-shell"),side=$(".chat-side");if(!shell||!side||$("#wt-chat-toggle"))return;
  const b=document.createElement("button");b.type="button";b.id="wt-chat-toggle";b.className="wt-btn wt-collapse";
  const paint=()=>{
    const c=shell.classList.contains("wt-collapsed");
    b.textContent=c?"› History":"‹ Collapse history";
    b.setAttribute("aria-expanded",String(!c));
  };
  b.onclick=()=>{
    shell.classList.toggle("wt-collapsed");
    store.set("sm-chat-collapsed",shell.classList.contains("wt-collapsed"));
    paint();
  };
  side.prepend(b);
  if(store.get("sm-chat-collapsed",store.get("wt-chat-collapsed",false)))shell.classList.add("wt-collapsed");
  paint();
}

/* Fast non-blocking splash loader with instant tap-to-dismiss */
function splash(){
  const d=document.getElementById("wt-splash");if(!d)return;
  const dismiss=()=>{if(!d.parentNode)return;d.classList.add("done");setTimeout(()=>{if(d.parentNode)d.remove();},380);};
  d.addEventListener("click",dismiss,{once:true});
  const r=matchMedia("(prefers-reduced-motion: reduce)").matches;
  setTimeout(dismiss,r?0:200);
}

function init(){
  splash();navCounts();
  whatsappExtra();teamExtra();settingsExtra();chatCollapse();
  let t;
  new MutationObserver(()=>{
    clearTimeout(t);
    t=setTimeout(()=>{navCounts();},250);
  }).observe(document.getElementById("nav")||document.body,{childList:true,characterData:true,subtree:true}); /* only the sidebar counts, not every change on the page */
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
