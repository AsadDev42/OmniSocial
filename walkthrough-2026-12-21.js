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
  return {profile:isObj(raw.profile)?raw.profile:{},link:isObj(raw.link)?raw.link:{},scheduled:list(raw.scheduled),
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
function whatsappExtra(){
  const sec=$("#s-whatsapp");if(!sec||$("#wa-hub-tabs"))return;
  const inboxApi=()=>window.OmniWhatsAppInbox,crm=()=>window.OmniContacts;
  let saved=readWaTools();
  const fresh=()=>{saved=readWaTools();return saved;}; /* An import or another tab may have changed the file since the last look. */
  const keep=()=>{if(store.set(WA_TOOLS_KEY,saved))return true;saved=readWaTools();toast("Browser storage is full or blocked. Nothing was saved.");return false;};
  const STAGES=[["lead","Lead"],["qualified","Qualified"],["proposal","Proposal"],["customer","Customer"]];
  const options=(list,cur)=>list.map(([v,l])=>`<option value="${esc(v)}"${v===cur?" selected":""}>${esc(l)}</option>`).join("");

  // 1. Header + tab bar
  const oldTitle=$(".pagetitle",sec),oldSub=$(".pagetitle + .sub",sec);
  const head=document.createElement("div");head.id="wa-hub-head";head.className="wa-hub-head";
  const headLeft=document.createElement("div");headLeft.className="wa-hub-head-left";
  if(oldTitle)headLeft.appendChild(oldTitle);
  const modePill=document.createElement("span");modePill.id="wa-hub-mode-pill";modePill.className="wa-hub-mode-pill";
  headLeft.appendChild(modePill);
  const headActs=document.createElement("div");headActs.className="wa-hub-head-acts";
  const ctaRow=$("#wa-inbox-cta-row",sec),inboxTools=$(".wa-inbox-tools",sec);
  if(ctaRow)headActs.appendChild(ctaRow);
  if(inboxTools)headActs.appendChild(inboxTools);
  head.append(headLeft,headActs);
  if(oldSub)oldSub.remove();

  const TABS=[["chats","Chats"],["automation","Automation"],["tools","Tools"],["setup","Setup"]];
  const tabBar=document.createElement("div");tabBar.id="wa-hub-tabs";tabBar.className="wa-hub-tabs";
  tabBar.setAttribute("role","tablist");tabBar.setAttribute("aria-label","WhatsApp workspace sections");
  tabBar.innerHTML=TABS.map(([id,lbl])=>`<button type="button" class="wa-hub-tab" role="tab" id="wa-tab-${id}" data-wa-tab="${id}" aria-controls="wa-panel-${id}">${esc(lbl)}</button>`).join("");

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
  const card=(html,id)=>`<section class="wt-card"${id?` id="${id}"`:""}>${html}</section>`;

  pAuto.innerHTML=`<div class="wa-hub-grid"><div class="wa-hub-col" id="wt-wa-auto-extra">
    ${card(`<h3>Your replies</h3><p>Write each reply once. Here they are suggested when you log a message. They go out by themselves only with the official connection.</p>
      <ul class="wa-saved-list" id="wa-reply-list"></ul>
      <button type="button" class="ghost" id="wa-reply-add">Add a keyword reply</button>`)}</div><div class="wa-hub-col" id="wa-auto-side">
    ${card(`<h3>Try a message</h3><p>Type what a customer could write and see which reply answers. Nothing is sent.</p>
      <form id="wa-try-form"><label class="wt-field">Customer message<input id="wa-try-text" maxlength="300" autocomplete="off" placeholder="What is your price?" aria-describedby="wa-try-out"></label>
      <label class="wa-check"><input type="checkbox" id="wa-try-first"> It is their first message</label>
      <label class="wa-check"><input type="checkbox" id="wa-try-away"> It arrives outside working hours</label>
      <label class="wa-check"><input type="checkbox" id="wa-try-taken"> A person has taken over the chat</label></form>
      <div class="wa-try-out" id="wa-try-out" role="status"></div>`)}
    ${card(`<h3>Words that stop messages</h3><p>When you log one of these words, the chat and its contact are marked as opted out. “Start” takes it back.</p>
      <div class="wa-words" id="wa-stop-list"></div>
      <form id="wa-stop-form" class="wa-inline"><label class="wt-field">Add your own word<input id="wa-stop-word" maxlength="40" autocomplete="off" placeholder="no more"></label><button type="submit" class="ghost">Add</button></form>`)}
    ${card(`<h3>Turn chats into leads</h3><p>Find chats that mention a word and add those people to Contacts.</p>
      <form id="wa-lead-form"><div class="wa-field-pair"><label class="wt-field">Message contains<input id="wt-wa-rule" maxlength="60" autocomplete="off" placeholder="price"></label>
      <label class="wt-field">Add them as<select id="wt-wa-field">${options(STAGES,"lead")}</select></label></div>
      <div class="wt-status" role="status"></div><button type="submit" class="ghost">Save rule</button></form>
      <ul class="wa-saved-list" id="wt-wa-rules-list"></ul>`)}</div></div>`;
  [[rulePreview,"#wt-wa-auto-extra"],[agentPrefs,"#wa-auto-side"]].forEach(([d,col])=>{if(!d)return;d.hidden=false;d.open=true;d.classList.add("wa-hub-card");$(col,pAuto).appendChild(d);});

  pTools.innerHTML=`<div class="wa-hub-grid" id="wt-wa-extra"><div class="wa-hub-col">
    ${card(`<h3>Follow-ups</h3><p>Get a reminder here and under the bell when it’s time to write again. You send the message yourself.</p>
      <form id="wa-fu-form"><label class="wt-field">Chat<select id="wa-fu-chat"></select></label>
      <label class="wt-field">Message to send<textarea id="wt-wa-msg" rows="2" maxlength="1000" placeholder="Hi, did you get a chance to look at the packages?"></textarea></label>
      <div class="wa-field-pair"><label class="wt-field">Remind me<input id="wt-wa-when" type="datetime-local"></label>
      <label class="wt-field">Label<select id="wt-wa-label"><option>New lead</option><option>Hot lead</option><option>Customer</option><option>Follow-up</option></select></label></div>
      <div class="wt-status" role="status"></div><div class="wt-row"><button type="submit" class="btn" id="wa-fu-save">Add follow-up</button><button type="button" class="ghost" id="wa-fu-cancel" hidden>Cancel</button></div></form>
      <ul class="wa-saved-list" id="wt-wa-sched-list"></ul>`)}
    ${card(`<h3>Broadcast list</h3><p>Write once, then go through the people one by one. WhatsApp opens with the text and you press Send. People who opted out are left out.</p>
      <label class="wt-field">Contacts<select id="wa-bc-stage">${options([["","Everyone"],...STAGES],"")}</select></label>
      <label class="wt-field">Message<textarea id="wa-bc-text" rows="3" maxlength="1000" placeholder="Hi {name}, our new packages are ready. Want the details?" aria-describedby="wa-bc-help"></textarea></label>
      <p class="meta-text" id="wa-bc-help">Write {name} where the first name goes.</p>
      <div class="wt-status" role="status"></div>
      <div class="wt-row"><button type="button" class="btn" id="wa-bc-start">Start</button><button type="button" class="ghost" id="wa-bc-copy">Copy numbers</button><span class="meta-text" id="wa-bc-count" role="status"></span></div>`)}
    ${card(`<h3>Move chats</h3><p>Bring in a chat you exported from WhatsApp without media, or save the chats of this page as a text file.</p>
      <div class="wt-row"><button type="button" class="ghost" id="wa-move-in">Import a chat</button><button type="button" class="ghost" id="wa-move-out">Export all chats</button></div>
      <p class="meta-text">Your backup in Settings holds the chats too, but not the photos and files.</p>`)}</div>
    <div class="wa-hub-col">
    ${card(`<h3>WhatsApp link</h3><p>People who open it land in a chat with you. Use it in posts, your bio or the last step of a funnel.</p>
      <form id="wa-link-form"><label class="wt-field">Your WhatsApp number<input id="wa-link-number" type="tel" inputmode="tel" autocomplete="off" maxlength="24" placeholder="+92 300 1234567" value="${esc(saved.link.number||"")}" aria-describedby="wa-link-out"></label>
      <label class="wt-field">First message, already typed for them<input id="wa-link-text" maxlength="300" autocomplete="off" placeholder="Hi, I’d like to know your prices" value="${esc(saved.link.text||"")}"></label></form>
      <p class="wa-link-out" id="wa-link-out" role="status"></p>
      <div class="wt-row"><button type="button" class="ghost" data-wa-link="copy">Copy link</button><button type="button" class="ghost" data-wa-link="open">Try it</button><button type="button" class="ghost" data-wa-link="post">Use in a post</button><button type="button" class="ghost" data-wa-link="bio">Add to bio links</button></div>`)}
    ${card(`<h3>Business profile</h3><div class="wa-profile-preview" id="wt-wa-profile-preview"></div>
      <form id="wa-profile-form"><label class="wt-field">Business name<input id="wt-wa-pname" maxlength="80" autocomplete="off" placeholder="Your business name" value="${esc(saved.profile.name||"")}"></label>
      <label class="wt-field">About<input id="wt-wa-pabout" maxlength="139" autocomplete="off" placeholder="What you do, in one line" value="${esc(saved.profile.about||"")}"></label>
      <label class="wt-field">Business hours<input id="wt-wa-phours" maxlength="120" autocomplete="off" placeholder="Mon to Sat, 10 AM to 8 PM" value="${esc(saved.profile.hours||"")}"></label>
      <div class="wt-row"><button type="submit" class="btn">Save profile</button><button type="button" class="ghost" id="wa-profile-copy">Copy text</button></div></form>
      <p>Paste it into your WhatsApp Business app. OmniSocial can’t change the live profile.</p>`)}</div></div>`;

  const setupStack=document.createElement("div");setupStack.className="wa-setup-stack";
  setupStack.innerHTML=`<div class="wa-hub-grid">${card(`<h3>Ready now, nothing to connect</h3><p>OmniSocial keeps the chats and prepares the messages. You press Send in WhatsApp.</p>
      <ul class="wa-can"><li>Log what people write, with notes, labels and reminders</li><li>Write a reply, alone or with AI, and open it in WhatsApp with the text filled in</li>
      <li>Attach photos and files, then download or share them into the chat</li><li>Go through a broadcast list one person at a time</li><li>See which of your saved replies fits a message</li></ul>
      <button type="button" class="btn" data-wa-goto="chats">Open Chats</button>`,"wa-setup-now")}
    ${card(`<h3>With the official connection</h3><p>This needs a WhatsApp Business number at Meta and a small service on your server.</p>
      <ul class="wa-can"><li>New messages arrive here by themselves</li><li>Replies go out from here, and you see delivered and read</li><li>Your saved replies answer on their own</li><li>Your team shares one inbox</li></ul>
      <p class="meta-text">Meta charges for some messages. The other person has to write first, or you need a message template that Meta approved.</p>`,"wa-setup-later")}</div>
    ${card(`<h3>Connect the official number</h3><ol class="wa-steps">
      <li><div><b>Choose a number</b><p>It must be able to get a text message or a call. If it is used in the WhatsApp app now, Meta may ask you to remove it from the app first.</p></div></li>
      <li><div><b>Add WhatsApp to your business at Meta</b><p>Create a business account and an app with WhatsApp in it. Meta shows each step.</p></div><a class="ghost small" href="https://developers.facebook.com/docs/whatsapp/cloud-api/get-started" target="_blank" rel="noopener noreferrer">Open Meta’s guide</a></li>
      <li><div><b>Start the WhatsApp service</b><p>The person who runs your server does this once. The commands are below.</p><p class="wa-step-state" id="wa-step-service" role="status"></p></div><span class="wt-row"><button type="button" class="ghost small" id="wa-step-check">Check it</button><button type="button" class="ghost small" id="wa-step-how">See the commands</button></span></li>
      <li><div><b>Link the number to your workspace</b><p>Add the number in the service dashboard. Then ask your server owner to link the service to your OmniSocial workspace.</p></div></li>
      <li><div><b>Sign in here</b><p>The shared inbox opens in Chats after you sign in. Your chats on this device stay saved.</p><p class="wa-step-state" id="wa-step-account"></p></div><button type="button" class="ghost small" id="wa-step-signin">Open sign-in</button></li></ol>`,"wa-setup-steps")}`;
  [connMethods,companion].forEach(d=>{if(!d)return;if(d===companion)d.open=true;d.classList.add("wa-hub-card");setupStack.appendChild(d);});
  if(related)setupStack.appendChild(related);
  pSetup.appendChild(setupStack);
  sec.prepend(head,tabBar,pChats,pAuto,pTools,pSetup);

  // 4. Painting
  const when=at=>new Date(at).toLocaleString("en",{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
  const row=(title,small,acts,badge="")=>`<li><span><b>${title}${badge}</b><small>${small}</small></span><span class="wa-saved-acts">${acts}</span></li>`;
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
      +saved.optOut.map((w,i)=>`<button type="button" class="wa-word" data-wa-unstop="${i}" aria-label="Remove ${esc(w)}">${esc(w)} ×</button>`).join("");
  };
  const paintAuto=()=>{
    const list=inboxApi()?.ruleList?.()||[],on=list.some(r=>r.editable);
    $("#wa-reply-add",pAuto).hidden=!on;
    $("#wa-reply-list",pAuto).innerHTML=list.map(r=>{
      const text=r.reply.trim(),what=r.keyword?"the reply for "+r.keyword:"the "+r.label+" reply",key=esc(r.key);
      const flip=!text?"":r.editable?`<button type="button" class="wa-switch" role="switch" aria-checked="${!r.paused}" data-wa-flip="${key}" aria-label="Use ${esc(what)}"><span aria-hidden="true"></span></button>`:"";
      return row(esc(r.label)+(r.keyword?": “"+esc(r.keyword)+"”":""),text?esc(text):"Not written yet",
        flip+(r.canMove?`<button type="button" class="plain" data-wa-up="${key}" aria-label="Move ${esc(what)} up">Up</button>`:"")
        +`<button type="button" class="ghost small" data-wa-edit="${key}" aria-label="${text?"Edit":"Write"} ${esc(what)}">${text?"Edit":"Write"}</button>`
        +(r.canDelete?`<button type="button" class="plain" data-wa-drop="${key}" aria-label="Remove ${esc(what)}">Remove</button>`:""),
        text&&r.paused?' <span class="mod-badge">Off</span>':"");
    }).join("");
    paintTry();paintStop();
    $("#wt-wa-rules-list",pAuto).innerHTML=saved.rules.map((r,i)=>{
      const m=matches(r),n=m.fresh.length,stage=(STAGES.find(s=>s[0]===r.stage)||STAGES[0])[1];
      const small=!m.all.length?"No chat mentions it yet":n?plural(m.all.length,"chat","chats")+", "+n+" not in Contacts":plural(m.all.length,"chat","chats")+", all in Contacts";
      return row(`“${esc(r.keyword)}” → ${stage}`,small,`${n?`<button type="button" class="ghost small" data-wa-run="${i}">Add ${n}</button>`:""}<button type="button" class="plain" data-wa-del-rule="${i}" aria-label="Remove the rule for ${esc(r.keyword)}">Remove</button>`);
    }).join("")||'<li class="wa-none">No rule yet. Save a word above to find the people who used it.</li>';
  };
  const paintFollowups=()=>{
    const pick=$("#wa-fu-chat",pTools),cur=pick.value,list=threads();
    pick.innerHTML=list.length?list.map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join(""):'<option value="">No chats yet</option>';
    if(list.some(t=>t.id===cur))pick.value=cur;
    if(!$("#wt-wa-when",pTools).value){
      const d=new Date();d.setDate(d.getDate()+1);d.setHours(10,0,0,0);
      $("#wt-wa-when",pTools).value=new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
    }
    $("#wt-wa-sched-list",pTools).innerHTML=saved.scheduled.map((it,i)=>({it,i,at:Date.parse(it.at||"")})).sort((a,b)=>(a.at||Infinity)-(b.at||Infinity)).map(({it,i,at})=>
      row(esc(it.name||"WhatsApp"),esc([at?when(at):it.when,it.label].filter(Boolean).join(" · "))+`<br>${esc(it.msg||"")}`,
        `${it.chat?`<button type="button" class="ghost small" data-wa-open="${i}">Open chat</button>`:""}<button type="button" class="plain" data-wa-edit-sched="${i}" aria-label="Change the follow-up for ${esc(it.name||"WhatsApp")}">Change</button><button type="button" class="plain" data-wa-del-sched="${i}" aria-label="Mark the follow-up for ${esc(it.name||"WhatsApp")} as done">Done</button>`,
        at&&at<=Date.now()?' <span class="mod-badge warn">Due</span>':"")).join("")||`<li class="wa-none">${list.length?"No follow-up yet. Pick a chat and a time above.":"No follow-up yet. Add a conversation in Chats first."}</li>`;
  };
  let changing="";
  const editFollowup=it=>{
    changing=it?it.id:"";
    if(it){
      const pick=$("#wa-fu-chat",pTools),at=new Date(it.at);
      if(![...pick.options].some(o=>o.value===it.chat))pick.add(new Option(it.name||"WhatsApp",it.chat||""));
      pick.value=it.chat||"";$("#wt-wa-msg",pTools).value=it.msg||"";$("#wt-wa-label",pTools).value=it.label||"Follow-up";
      if(!isNaN(at))$("#wt-wa-when",pTools).value=new Date(at-at.getTimezoneOffset()*60000).toISOString().slice(0,16);
      $("#wt-wa-msg",pTools).focus();
    }else{$("#wt-wa-msg",pTools).value="";$("#wt-wa-when",pTools).value="";}
    $("#wa-fu-save",pTools).textContent=it?"Save changes":"Add follow-up";$("#wa-fu-cancel",pTools).hidden=!it;
    $(".wt-status",$("#wa-fu-form",pTools)).textContent="";
  };
  const followupsChanged=()=>{paintFollowups();renderNavCounts();document.dispatchEvent(new Event("wa-followups-change"));};
  const people=()=>{
    const stage=$("#wa-bc-stage",pTools).value,list=store.get("sm-contacts",[]),stopped=threads().filter(t=>t.optedOut).map(t=>t.phone.replace(/\D/g,"")),seen=new Set();
    return (Array.isArray(list)?list:[]).filter(c=>{
      const num=String(c?.phone||"").replace(/\D/g,"");
      if(!c||c.optedOut||c.stage==="opted_out"||(stage&&c.stage!==stage)||num.length<7||stopped.includes(num)||seen.has(num))return false;
      seen.add(num);return true;
    });
  };
  const paintReach=()=>{
    const all=people(),b=saved.broadcast,left=all.filter(c=>!(b.done||[]).includes(c.id)),going=b.text&&b.text===$("#wa-bc-text",pTools).value.trim()&&left.length<all.length&&left.length;
    $("#wa-bc-count",pTools).textContent=!all.length?"No phone numbers here yet. Add them in Contacts.":going?left.length+" of "+all.length+" left":plural(all.length,"person","people");
    $("#wa-bc-copy",pTools).disabled=$("#wa-bc-start",pTools).disabled=!all.length;
    $("#wa-bc-start",pTools).textContent=going?"Continue":"Start";
  };
  // One person at a time. Only what the person confirms is counted, and closing the box keeps the place.
  const runBroadcast=()=>{
    const text=$("#wa-bc-text",pTools).value.trim(),st=$("#wa-bc-text",pTools).closest(".wt-card").querySelector(".wt-status");
    st.textContent="";
    if(!text){st.textContent="Write the message first.";return $("#wa-bc-text",pTools).focus();}
    fresh();
    const all=people();
    if(saved.broadcast.text!==text||!all.some(c=>!(saved.broadcast.done||[]).includes(c.id)))saved.broadcast={text,done:[],at:new Date().toISOString()};
    if(!keep())return;
    const dlg=document.createElement("dialog"),skipped=[];let opened=false;
    dlg.className="ask wa-dialog";dlg.id="wa-bc-dialog";dlg.setAttribute("aria-labelledby","wa-bc-title");
    const left=()=>all.filter(c=>!saved.broadcast.done.includes(c.id)&&!skipped.includes(c.id));
    const step=()=>{
      const c=left()[0],n=saved.broadcast.done.length;
      if(!c){
        dlg.innerHTML=`<div class="ask-pad"><h3 id="wa-bc-title">End of the list</h3><p class="sub">${n} marked as sent${skipped.length?", "+skipped.length+" skipped":""}.</p><div class="ask-actions"><button type="button" class="btn" data-bc="close">Close</button></div></div>`;
        return $("[data-bc]",dlg).focus();
      }
      const num=inboxApi().readNumber(c.phone),msg=inboxApi().withName(text,c.name);
      dlg.innerHTML=`<div class="ask-pad"><p class="meta-text">Person ${n+skipped.length+1} of ${all.length}</p><h3 id="wa-bc-title">${esc(c.name)}</h3><p class="sub">${esc(num.text||c.phone)}</p>
        <p class="wa-bc-msg">${esc(msg)}</p><p class="wa-dialog-error" role="alert">${num.error?esc(num.error)+" Fix it in Contacts.":""}</p>
        <div class="ask-actions"><button type="button" class="plain" data-bc="close">Stop here</button><button type="button" class="ghost" data-bc="skip">Skip</button>
        ${opened?'<button type="button" class="ghost" data-bc="open">Open again</button><button type="button" class="btn" data-bc="sent">I sent it, next</button>':`<button type="button" class="btn" data-bc="open"${num.error?" disabled":""}>Open in WhatsApp</button>`}</div></div>`;
      ($(".btn:not(:disabled)",dlg)||$("[data-bc=skip]",dlg)).focus();
    };
    dlg.addEventListener("click",e=>{
      const act=e.target.closest("[data-bc]")?.dataset.bc,c=left()[0];if(!act)return;
      if(act==="close")return dlg.close();
      const num=inboxApi().readNumber(c.phone),msg=inboxApi().withName(text,c.name);
      if(act==="open"){window.open(waChatLink({number:num.text,text:msg}),"_blank","noopener");opened=true;}
      if(act==="skip"){skipped.push(c.id);opened=false;}
      if(act==="sent"){saved.broadcast.done.push(c.id);if(!keep())return dlg.close();inboxApi().recordSent?.({phone:num.text,body:msg});opened=false;}
      step();
    });
    dlg.addEventListener("close",()=>{dlg.remove();paintReach();$("#wa-bc-start",pTools).focus({preventScroll:true});});
    document.body.appendChild(dlg);dlg.showModal();step();
  };
  const paintLink=()=>{
    const url=waChatLink(saved.link),digits=String(saved.link.number||"").replace(/\D/g,"");
    $("#wa-link-out",pTools).textContent=url||(!digits?"Add your number to get the link.":/^0(?!0)/.test(digits)?"Start with the country code, like +92 instead of 0.":"Enter the full number with its country code.");
    $("#wa-link-out",pTools).classList.toggle("is-link",!!url);
    $$("[data-wa-link]",pTools).forEach(b=>{b.disabled=!url;});
  };
  const paintProfile=()=>{
    const p=saved.profile,line=[p.about,p.hours].filter(Boolean).join(" · ");
    $("#wt-wa-profile-preview",pTools).innerHTML=`<span class="wa-row-ava" aria-hidden="true">${esc((p.name||"WA").slice(0,2).toUpperCase())}</span><div><b>${esc(p.name||"Your business name")}</b><small>${esc(line||"What you do and when you’re open")}</small></div>`;
    $("#wa-profile-copy",pTools).disabled=!(p.name||line);
  };

  const paintSetup=()=>{
    const state=$(".wa-setup",sec)?.dataset.waState,signed=typeof backend==="object"&&!!backend.token;
    $("#wa-step-service",pSetup).textContent={reachable:"The service answers.",checking:"Checking…",unavailable:"The service does not answer. Details are below.",unsaved:"Save the new address below, then check it."}[state]||"Not checked yet.";
    $("#wa-step-account",pSetup).textContent=signed?"You are signed in.":"You are not signed in.";
    $("#wa-step-signin",pSetup).hidden=signed;
  };
  const setTab=tab=>{
    const valid=TABS.some(t=>t[0]===tab)?tab:"chats";
    sec.dataset.waActiveTab=valid;
    try{sessionStorage.setItem("sm-wa-tab",valid);}catch(e){}
    $$("[data-wa-tab]",tabBar).forEach(b=>{const on=b.dataset.waTab===valid;b.setAttribute("aria-selected",String(on));b.tabIndex=on?0:-1;});
    for(const id in panels)panels[id].hidden=id!==valid;
    headActs.hidden=valid!=="chats";
    if(valid!=="chats")fresh();
    if(valid==="automation")paintAuto();
    if(valid==="tools"){if(!$("#wa-bc-text",pTools).value)$("#wa-bc-text",pTools).value=saved.broadcast.text||"";paintFollowups();paintReach();paintLink();paintProfile();}
    if(valid==="setup")paintSetup();
    if(valid==="chats")inboxApi()?.showNewest?.();
  };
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
    if(b.dataset.waGoto){setTab(b.dataset.waGoto);$("#wa-tab-"+b.dataset.waGoto,tabBar).focus();}
    if(b.id==="wa-step-signin")openSettings(true);
    if(b.id==="wa-step-check")$('.wa-setup [data-act="checkWhatsApp"]',sec)?.click();
    if(b.id==="wa-step-how"){companion.open=true;const guide=$("#wa-setup-guide",sec);guide.open=true;guide.scrollIntoView({block:"start"});$("summary",guide).focus({preventScroll:true});}
  });
  const service=$(".wa-setup",sec);if(service)new MutationObserver(paintSetup).observe(service,{attributes:true,attributeFilter:["data-wa-state"]});

  // The pill says where the conversations live
  const statusEl=$("#wa-inbox-status",sec);
  const syncModePill=()=>{modePill.textContent=inboxApi()?.onDevice?.()===false?"Workspace inbox":"Saved on this device";};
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
    if([...BUILT_IN,...saved.optOut].includes(word)){toast("This word is already in the list");return box.focus();}
    if(saved.optOut.length>=30)return toast("You can add 30 words of your own");
    saved.optOut.push(word);if(!keep())return;
    box.value="";paintStop();paintTry();toast("Word added");
  });
  $("#wa-lead-form",pAuto).addEventListener("submit",e=>{
    e.preventDefault();
    const box=$("#wt-wa-rule",pAuto),keyword=box.value.trim(),st=$(".wt-status",e.target);
    st.textContent="";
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
      const at=Number(b.dataset.waUnstop),[gone]=saved.optOut.splice(at,1);
      if(!keep())return;
      paintStop();$("#wa-stop-word",pAuto).focus({preventScroll:true});
      return toast("Word removed",()=>{saved.optOut.splice(at,0,gone);if(keep()){paintStop();paintTry();}});
    }
    if(b.dataset.waDelRule){
      const [gone]=saved.rules.splice(Number(b.dataset.waDelRule),1);
      if(!keep())return;
      paintAuto();$("#wt-wa-rule",pAuto).focus({preventScroll:true});
      return toast("Rule removed",()=>{saved.rules.push(gone);if(keep())paintAuto();});
    }
    if(b.dataset.waRun){
      const rule=saved.rules[Number(b.dataset.waRun)];let n=0;
      for(const t of matches(rule).fresh){
        if(!crm().saveManualSource({...person(t),stage:rule.stage,note:"WhatsApp chat mentioned “"+rule.keyword+"”"}).ok)break;
        n++;
      }
      paintAuto();
      toast(n?plural(n,"person","people")+" added to Contacts":"Contacts is full or could not be saved");
    }
  });

  // 6. Tools
  const saveFollowup=f=>{
    fresh();
    const old=saved.scheduled.find(x=>f.id&&x.id===f.id);
    if(!old&&saved.scheduled.length>=200)return false;
    if(old)Object.assign(old,f);else saved.scheduled.push({...f,id:"was_"+Date.now()+Math.random().toString(36).slice(2,5),createdAt:new Date().toISOString()});
    if(!keep())return false;
    followupsChanged();return true;
  };
  const doneFollowup=id=>{
    fresh();
    const at=saved.scheduled.findIndex(x=>x.id===id);if(at<0)return;
    const [gone]=saved.scheduled.splice(at,1);
    if(!keep())return;
    if(changing===id)editFollowup(null);
    followupsChanged();
    toast("Follow-up done",()=>{fresh();saved.scheduled.splice(at,0,gone);if(keep())followupsChanged();});
  };
  $("#wa-fu-form",pTools).addEventListener("submit",e=>{
    e.preventDefault();
    const st=$(".wt-status",e.target),pick=$("#wa-fu-chat",pTools),box=$("#wt-wa-msg",pTools),time=$("#wt-wa-when",pTools);
    const msg=box.value.trim(),at=new Date(time.value);
    st.textContent="";
    if(!pick.value){st.textContent="Add a conversation in Chats first.";return;}
    if(!msg){st.textContent="Write the message you want to send.";return box.focus();}
    if(isNaN(at)||at<=new Date()){st.textContent="Pick a time in the future.";return time.focus();}
    if(!changing&&saved.scheduled.length>=200){st.textContent="You have 200 follow-ups. Finish some first.";return;}
    if(!saveFollowup({id:changing,chat:pick.value,name:pick.selectedOptions[0].textContent,msg,at:at.toISOString(),label:$("#wt-wa-label",pTools).value}))return;
    editFollowup(null);paintFollowups();
    toast("Follow-up set for "+when(at));
  });
  $("#wa-link-form",pTools).addEventListener("input",()=>{
    const typed=$("#wa-link-number",pTools).value.trim(); /* 0300 1234567 becomes the full number; one with a plus stays as typed. */
    saved.link={number:/^0[1-9]/.test(typed)?inboxApi()?.readNumber?.(typed).text||typed:typed,text:$("#wa-link-text",pTools).value.trim()};keep();paintLink();});
  $("#wa-link-form",pTools).addEventListener("submit",e=>e.preventDefault());
  $("#wa-bc-stage",pTools).addEventListener("change",paintReach);
  $("#wa-bc-text",pTools).addEventListener("input",paintReach);
  $("#wa-profile-form",pTools).addEventListener("submit",e=>{
    e.preventDefault();
    saved.profile={name:$("#wt-wa-pname",pTools).value.trim(),about:$("#wt-wa-pabout",pTools).value.trim(),hours:$("#wt-wa-phours",pTools).value.trim()};
    if(!keep())return;
    paintProfile();toast("Business profile saved");
  });
  pTools.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.waOpen){const it=saved.scheduled[Number(b.dataset.waOpen)];setTab("chats");if(!inboxApi()?.openThread?.(it.chat,it.msg))toast("This chat isn’t here anymore");return;}
    if(b.dataset.waDelSched)return doneFollowup(saved.scheduled[Number(b.dataset.waDelSched)].id);
    if(b.dataset.waEditSched)return editFollowup(saved.scheduled[Number(b.dataset.waEditSched)]);
    if(b.id==="wa-fu-cancel"){editFollowup(null);return paintFollowups();}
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
  window.OmniWhatsAppHub={show:setTab,link:()=>waChatLink(readWaTools().link),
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
  const wrap=document.createElement("div");wrap.id="wt-team";wrap.className="mb6";
  const keep=()=>{if(store.set(BRANDS_KEY,brands))return true;brands=readBrands();toast("Browser storage is full or blocked. Nothing was saved.");return false;};
  const label=id=>{const p=PLATFORMS.find(x=>accountId(x)===id);return p?basePlatform(p.name)+" "+p.user:"";};
  const paint=()=>{
    const W=window.OmniWorkspaces,kept=$("#wt-ws-new",wrap)?.value||"",spaces=W?.list().filter(w=>!w.archived)||[];
    wrap.innerHTML=`<h2 class="sectitle">Workspaces</h2>
      <p class="sub">One for each brand or client, with its own posts, calendar, messages, contacts, funnels, library and settings.</p>
      <div class="wt-grid">${spaces.map(w=>{const i=W.inside(w.id);
        return `<div class="wt-card ws-team-card"><div class="ws-line">${W.tile(w.id)}<h3 class="ws-name" title="${esc(w.name)}">${esc(w.name)}</h3></div>
        <p>${plural(i.posts,"post","posts")}, ${plural(i.contacts,"contact","contacts")}${i.due?", "+i.due+" due":""}</p>
        <div class="wt-row">${w.open?'<span class="wt-demo">Open now</span>':`<button type="button" class="ghost" data-ws-go="${esc(w.id)}" aria-label="Open ${esc(w.name)}">Open</button>`}</div></div>`;}).join("")}
        <form class="wt-card" id="wt-brand-form"><h3>New workspace</h3><label class="wt-field">Name<input id="wt-ws-new" maxlength="60" autocomplete="off" placeholder="Your brand or client" value="${esc(kept)}"></label>
        <button type="submit" class="btn">Create workspace</button></form></div>
      <div class="row mb6"><button type="button" class="ghost" data-ws-act="manage">Manage workspaces</button></div>
      <h2 class="sectitle">Account groups</h2>
      <p class="sub">For several accounts inside one workspace. The group in use picks the account when you write a post.</p>
      ${brands.length?`<div class="wt-grid">${brands.map(b=>{
        const names=b.accounts.map(label).filter(Boolean),open=editing===b.id;
        return `<div class="wt-card" data-brand="${esc(b.id)}"><h3>${esc(b.name)}${b.active?' <span class="wt-demo">In use</span>':""}</h3>
        ${open?`<fieldset class="brand-pick"><legend>Accounts in this group</legend>${PLATFORMS.map(p=>`<label><input type="checkbox" value="${esc(accountId(p))}"${b.accounts.includes(accountId(p))?" checked":""}><span>${esc(basePlatform(p.name))} <small>${esc(p.user||"")}</small></span></label>`).join("")||"<p>Add an account in Accounts first.</p>"}</fieldset>
        <div class="wt-row"><button type="button" class="btn" data-brand-act="save">Save accounts</button><button type="button" class="ghost" data-brand-act="cancel">Cancel</button></div>`
        :`<p>${names.length?esc(names.join(", ")):b.note?esc(b.note)+". Choose the matching accounts.":"No accounts chosen yet"}</p>
        <div class="wt-row">${b.active?'<button type="button" class="ghost" data-brand-act="stop">Stop using</button>':`<button type="button" class="ghost" data-brand-act="use"${names.length?"":" disabled"}>Use this group</button>`}<button type="button" class="ghost" data-brand-act="edit">Choose accounts</button><button type="button" class="ghost" data-brand-act="split">Make it a workspace</button><button type="button" class="plain danger" data-brand-act="remove" aria-label="Remove ${esc(b.name)}">Remove</button></div>`}</div>`;}).join("")}</div>`:'<div class="empty">No groups yet. Make one when this workspace has more than one account on the same platform.</div>'}
      <div class="row"><button type="button" class="ghost" id="wt-group-new">New account group</button></div>`;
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
  const before=$("#local-team-anchor",sec);if(before)before.before(wrap);else sec.appendChild(wrap);
  wrap.addEventListener("submit",e=>{
    e.preventDefault();
    window.OmniWorkspaces?.openNew({name:$("#wt-ws-new",wrap).value});
  });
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
  $('#nav button[data-s="team"]')?.addEventListener("click",()=>{if(!editing){brands=readBrands();paint();}});
  wrap.addEventListener("click",e=>{
    if(e.target.closest("#wt-group-new"))return void newGroup();
    const btn=e.target.closest("[data-brand-act]");if(!btn)return;
    const id=btn.closest("[data-brand]").dataset.brand,b=brands.find(x=>x.id===id),act=btn.dataset.brandAct;if(!b)return;
    if(act==="split")return window.OmniWorkspaces?.openNew({name:b.name,accounts:PLATFORMS.filter(p=>b.accounts.includes(accountId(p))).map(p=>({name:p.name,user:p.user,url:p.url||"",color:p.color||"#888"}))});
    if(act==="edit"||act==="cancel")editing=act==="edit"?id:"";
    if(act==="save"){
      b.accounts=$$(".brand-pick input:checked",btn.closest("[data-brand]")).map(i=>i.value);b.note="";editing="";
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
  if(store.set("sm-prefs",{...appPrefs(),role:old.role==="Co-Founder at Pixel2Tech"?"":String(old.role||"").slice(0,80),mute}))localStorage.removeItem("wt-settings-v1");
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
