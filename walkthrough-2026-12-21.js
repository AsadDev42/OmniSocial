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

/* Campaigns remove (Asad 2026-12-21: no ads section). Agent/MCP lives in Settings below. */
function removeCampaigns(){
  $$("#nav button").forEach(b=>{if(/campaign/i.test(b.textContent))b.remove();});
  const s=$("#s-campaigns");if(s)s.remove();
  if(location.hash==="#campaigns")history.replaceState(null,"","#dashboard");
}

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
    ${card(`<h3>Your replies</h3><p>Write each reply once. Automatic sending is switched on in the companion dashboard, not here.</p>
      <ul class="wa-saved-list" id="wa-reply-list"></ul>`)}</div><div class="wa-hub-col" id="wa-auto-side">
    ${card(`<h3>Turn chats into leads</h3><p>Find chats that mention a word and add those people to Contacts.</p>
      <form id="wa-lead-form"><div class="wa-field-pair"><label class="wt-field">Message contains<input id="wt-wa-rule" maxlength="60" autocomplete="off" placeholder="price"></label>
      <label class="wt-field">Add them as<select id="wt-wa-field">${options(STAGES,"lead")}</select></label></div>
      <div class="wt-status" role="status"></div><button type="submit" class="ghost">Save rule</button></form>
      <ul class="wa-saved-list" id="wt-wa-rules-list"></ul>`)}</div></div>`;
  [[rulePreview,"#wt-wa-auto-extra"],[agentPrefs,"#wa-auto-side"]].forEach(([d,col])=>{if(!d)return;d.hidden=false;d.open=true;d.classList.add("wa-hub-card");$(col,pAuto).appendChild(d);});

  pTools.innerHTML=`<div class="wa-hub-grid" id="wt-wa-extra"><div class="wa-hub-col">
    ${card(`<h3>Follow-ups</h3><p>Get a reminder here when it’s time to write again. You send the message yourself.</p>
      <form id="wa-fu-form"><label class="wt-field">Chat<select id="wa-fu-chat"></select></label>
      <label class="wt-field">Message to send<textarea id="wt-wa-msg" rows="2" maxlength="1000" placeholder="Hi, did you get a chance to look at the packages?"></textarea></label>
      <div class="wa-field-pair"><label class="wt-field">Remind me<input id="wt-wa-when" type="datetime-local"></label>
      <label class="wt-field">Label<select id="wt-wa-label"><option>New lead</option><option>Hot lead</option><option>Customer</option><option>Follow-up</option></select></label></div>
      <div class="wt-status" role="status"></div><button type="submit" class="btn">Add follow-up</button></form>
      <ul class="wa-saved-list" id="wt-wa-sched-list"></ul>`)}
    ${card(`<h3>Broadcast list</h3><p>Copy the numbers for a broadcast in your WhatsApp Business app. People who opted out are left out.</p>
      <label class="wt-field">Contacts<select id="wa-bc-stage">${options([["","Everyone"],...STAGES],"")}</select></label>
      <div class="wt-row"><button type="button" class="ghost" id="wa-bc-copy">Copy numbers</button><span class="meta-text" id="wa-bc-count" role="status"></span></div>`)}</div>
    <div class="wa-hub-col">
    ${card(`<h3>WhatsApp link</h3><p>People who open it land in a chat with you. Use it in posts, your bio or the last step of a funnel.</p>
      <form id="wa-link-form"><label class="wt-field">Your WhatsApp number<input id="wa-link-number" type="tel" inputmode="tel" autocomplete="off" maxlength="24" placeholder="+92 300 1234567" value="${esc(saved.link.number||"")}" aria-describedby="wa-link-out"></label>
      <label class="wt-field">First message, already typed for them<input id="wa-link-text" maxlength="300" autocomplete="off" placeholder="Hi, I’d like to know your prices" value="${esc(saved.link.text||"")}"></label></form>
      <p class="wa-link-out" id="wa-link-out" role="status"></p>
      <div class="wt-row"><button type="button" class="ghost" data-wa-link="copy">Copy link</button><button type="button" class="ghost" data-wa-link="post">Use in a post</button><button type="button" class="ghost" data-wa-link="bio">Add to bio links</button></div>`)}
    ${card(`<h3>Business profile</h3><div class="wa-profile-preview" id="wt-wa-profile-preview"></div>
      <form id="wa-profile-form"><label class="wt-field">Business name<input id="wt-wa-pname" maxlength="80" autocomplete="off" placeholder="Your business name" value="${esc(saved.profile.name||"")}"></label>
      <label class="wt-field">About<input id="wt-wa-pabout" maxlength="139" autocomplete="off" placeholder="What you do, in one line" value="${esc(saved.profile.about||"")}"></label>
      <label class="wt-field">Business hours<input id="wt-wa-phours" maxlength="120" autocomplete="off" placeholder="Mon to Sat, 10 AM to 8 PM" value="${esc(saved.profile.hours||"")}"></label>
      <div class="wt-row"><button type="submit" class="btn">Save profile</button><button type="button" class="ghost" id="wa-profile-copy">Copy text</button></div></form>
      <p>Paste it into your WhatsApp Business app. OmniSocial can’t change the live profile.</p>`)}</div></div>`;

  const setupStack=document.createElement("div");setupStack.className="wa-setup-stack";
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
  const paintAuto=()=>{
    const drafts=inboxApi()?.rules?.();
    $("#wa-reply-list",pAuto).innerHTML=[["welcome","Welcome"],["keyword","Keyword reply"],["away","Away"],["followup","Follow-up"]].map(([kind,label])=>{
      const r=drafts?.[kind],text=String(r?.reply||"").trim();
      const badge=!text?"":r.paused?' <span class="mod-badge">Paused</span>':' <span class="mod-badge ok">Written</span>';
      return row(label,text?esc((kind==="keyword"&&r.keyword?"“"+r.keyword+"”: ":"")+text):"Not written yet",`<button type="button" class="ghost small" data-wa-edit="${kind}" aria-label="${text?"Edit":"Write"} the ${label} reply">${text?"Edit":"Write"}</button>`,badge);
    }).join("");
    $("#wt-wa-rules-list",pAuto).innerHTML=saved.rules.map((r,i)=>{
      const m=matches(r),n=m.fresh.length,stage=(STAGES.find(s=>s[0]===r.stage)||STAGES[0])[1];
      const small=!m.all.length?"No chat mentions it yet":n?plural(m.all.length,"chat","chats")+", "+n+" not in Contacts":plural(m.all.length,"chat","chats")+", all in Contacts";
      return row(`“${esc(r.keyword)}” → ${stage}`,small,`${n?`<button type="button" class="ghost small" data-wa-run="${i}">Add ${n}</button>`:""}<button type="button" class="plain" data-wa-del-rule="${i}" aria-label="Remove the rule for ${esc(r.keyword)}">Remove</button>`);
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
    $("#wt-wa-sched-list",pTools).innerHTML=saved.scheduled.map((it,i)=>({it,i,at:Date.parse(it.at||"")})).sort((a,b)=>(a.at||Infinity)-(b.at||Infinity)).map(({it,i,at})=>
      row(esc(it.name||"WhatsApp"),esc([at?when(at):it.when,it.label].filter(Boolean).join(" · "))+`<br>${esc(it.msg||"")}`,
        `${it.chat?`<button type="button" class="ghost small" data-wa-open="${i}">Open chat</button>`:""}<button type="button" class="plain" data-wa-del-sched="${i}" aria-label="Mark the follow-up for ${esc(it.name||"WhatsApp")} as done">Done</button>`,
        at&&at<=Date.now()?' <span class="mod-badge warn">Due</span>':"")).join("");
  };
  const reach=()=>{
    const stage=$("#wa-bc-stage",pTools).value,list=store.get("sm-contacts",[]);
    return [...new Set((Array.isArray(list)?list:[]).filter(c=>c&&!c.optedOut&&(!stage||c.stage===stage)).map(c=>String(c.phone||"").replace(/[^\d+]/g,"")).filter(p=>p.replace(/\D/g,"").length>=7))];
  };
  const paintReach=()=>{const n=reach().length;$("#wa-bc-count",pTools).textContent=n?plural(n,"number","numbers"):"No phone numbers here yet";$("#wa-bc-copy",pTools).disabled=!n;};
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

  const setTab=tab=>{
    const valid=TABS.some(t=>t[0]===tab)?tab:"chats";
    sec.dataset.waActiveTab=valid;
    try{sessionStorage.setItem("sm-wa-tab",valid);}catch(e){}
    $$("[data-wa-tab]",tabBar).forEach(b=>{const on=b.dataset.waTab===valid;b.setAttribute("aria-selected",String(on));b.tabIndex=on?0:-1;});
    for(const id in panels)panels[id].hidden=id!==valid;
    headActs.hidden=valid!=="chats";
    if(valid==="automation")paintAuto();
    if(valid==="tools"){paintFollowups();paintReach();paintLink();paintProfile();}
  };
  tabBar.addEventListener("click",e=>{const b=e.target.closest("[data-wa-tab]");if(b)setTab(b.dataset.waTab);});
  tabBar.addEventListener("keydown",e=>{
    const all=$$("[data-wa-tab]",tabBar),at=all.indexOf(document.activeElement);if(at<0)return;
    const to={ArrowRight:(at+1)%all.length,ArrowLeft:(at+all.length-1)%all.length,Home:0,End:all.length-1}[e.key];
    if(to===undefined)return;
    e.preventDefault();setTab(all[to].dataset.waTab);all[to].focus();
  });
  $("#wa-inbox-setup-btn",sec)?.addEventListener("click",()=>setTab("setup"));

  // The pill says where the conversations live
  const statusEl=$("#wa-inbox-status",sec);
  const syncModePill=()=>{
    const t=(statusEl?.textContent||"").trim();
    modePill.textContent=/workspace|connected/i.test(t)&&!/connect whatsapp|sign in|saved on this device/i.test(t)?"Connected workspace":"Saved on this device";
  };
  syncModePill();
  if(statusEl)new MutationObserver(syncModePill).observe(statusEl,{childList:true,characterData:true,subtree:true});

  // 5. Automation
  document.addEventListener("wa-rules-change",()=>{if(!pAuto.hidden)paintAuto();});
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
  $("#wa-fu-form",pTools).addEventListener("submit",e=>{
    e.preventDefault();
    const st=$(".wt-status",e.target),pick=$("#wa-fu-chat",pTools),box=$("#wt-wa-msg",pTools),time=$("#wt-wa-when",pTools);
    const msg=box.value.trim(),at=new Date(time.value);
    st.textContent="";
    if(!pick.value){st.textContent="Add a conversation in Chats first.";return;}
    if(!msg){st.textContent="Write the message you want to send.";return box.focus();}
    if(isNaN(at)||at<=new Date()){st.textContent="Pick a time in the future.";return time.focus();}
    if(saved.scheduled.length>=200){st.textContent="You have 200 follow-ups. Finish some first.";return;}
    saved.scheduled.push({id:"was_"+Date.now(),chat:pick.value,name:pick.selectedOptions[0].textContent,msg,at:at.toISOString(),label:$("#wt-wa-label",pTools).value,createdAt:new Date().toISOString()});
    if(!keep())return;
    box.value="";time.value="";paintFollowups();
    toast("Follow-up set for "+when(at));
  });
  $("#wa-link-form",pTools).addEventListener("input",()=>{saved.link={number:$("#wa-link-number",pTools).value.trim(),text:$("#wa-link-text",pTools).value.trim()};keep();paintLink();});
  $("#wa-link-form",pTools).addEventListener("submit",e=>e.preventDefault());
  $("#wa-bc-stage",pTools).addEventListener("change",paintReach);
  $("#wa-profile-form",pTools).addEventListener("submit",e=>{
    e.preventDefault();
    saved.profile={name:$("#wt-wa-pname",pTools).value.trim(),about:$("#wt-wa-pabout",pTools).value.trim(),hours:$("#wt-wa-phours",pTools).value.trim()};
    if(!keep())return;
    paintProfile();toast("Business profile saved");
  });
  pTools.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.waOpen){const it=saved.scheduled[Number(b.dataset.waOpen)];setTab("chats");if(!inboxApi()?.openThread?.(it.chat,it.msg))toast("This chat isn’t here anymore");return;}
    if(b.dataset.waDelSched){
      const [gone]=saved.scheduled.splice(Number(b.dataset.waDelSched),1);
      if(!keep())return;
      paintFollowups();renderNavCounts();
      return toast("Follow-up done",()=>{saved.scheduled.push(gone);if(keep()){paintFollowups();renderNavCounts();}});
    }
    if(b.id==="wa-bc-copy"){const list=reach();return copyText(list.join("\n"),plural(list.length,"number","numbers")+" copied");}
    if(b.id==="wa-profile-copy")return copyText([saved.profile.name,saved.profile.about,saved.profile.hours].filter(Boolean).join("\n"),"Profile text copied");
    const url=waChatLink(saved.link);
    if(b.dataset.waLink==="copy")copyText(url,"Link copied");
    if(b.dataset.waLink==="post")addLinkToPost(url);
    if(b.dataset.waLink==="bio")addBioLink("Chat on WhatsApp",url);
  });

  window.OmniWhatsAppHub={show:setTab,link:()=>waChatLink(readWaTools().link)};
  let first="chats";try{first=sessionStorage.getItem("sm-wa-tab")||"chats";}catch(e){}
  setTab(first);
}

/* Brands: your own groups of accounts. The brand in use decides which account Compose opens with. */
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
    wrap.innerHTML=`<h2 class="sectitle">Brands</h2>
      <p class="sub">Group your accounts by brand. The brand in use picks the account when you write a post.</p>
      <div class="wt-grid">${brands.map(b=>{
        const names=b.accounts.map(label).filter(Boolean),open=editing===b.id;
        return `<div class="wt-card" data-brand="${esc(b.id)}"><h3>${esc(b.name)}${b.active?' <span class="wt-demo">In use</span>':""}</h3>
        ${open?`<fieldset class="brand-pick"><legend>Accounts of this brand</legend>${PLATFORMS.map(p=>`<label><input type="checkbox" value="${esc(accountId(p))}"${b.accounts.includes(accountId(p))?" checked":""}><span>${esc(basePlatform(p.name))} <small>${esc(p.user||"")}</small></span></label>`).join("")||"<p>Add an account in Accounts first.</p>"}</fieldset>
        <div class="wt-row"><button type="button" class="btn" data-brand-act="save">Save accounts</button><button type="button" class="ghost" data-brand-act="cancel">Cancel</button></div>`
        :`<p>${names.length?esc(names.join(", ")):b.note?esc(b.note)+". Choose the matching accounts.":"No accounts chosen yet"}</p>
        <div class="wt-row">${b.active?'<button type="button" class="ghost" data-brand-act="stop">Stop using</button>':`<button type="button" class="ghost" data-brand-act="use"${names.length?"":" disabled"}>Use this brand</button>`}<button type="button" class="ghost" data-brand-act="edit">Choose accounts</button><button type="button" class="plain danger" data-brand-act="remove" aria-label="Remove ${esc(b.name)}">Remove</button></div>`}</div>`;}).join("")}
        <form class="wt-card" id="wt-brand-form"><h3>New brand</h3><label class="wt-field">Brand name<input id="wt-ws-new" maxlength="60" autocomplete="off" placeholder="Your brand or client"></label>
        <button type="submit" class="btn">Create brand</button></form></div>`;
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
    const box=$("#wt-ws-new",wrap),name=box.value.trim();
    if(!name){toast("Enter the brand name");return box.focus();}
    if(brands.some(b=>b.name.toLowerCase()===name.toLowerCase())){toast("You already have a brand with this name");return box.focus();}
    if(brands.length>=50)return toast("You have 50 brands. Remove one first.");
    const b={id:"br_"+Date.now(),name,active:false,note:"",accounts:[]};
    brands.push(b);if(!keep())return;
    editing=b.id;paint();$(`[data-brand="${b.id}"] input`,wrap)?.focus();
  });
  wrap.addEventListener("click",e=>{
    const btn=e.target.closest("[data-brand-act]");if(!btn)return;
    const id=btn.closest("[data-brand]").dataset.brand,b=brands.find(x=>x.id===id),act=btn.dataset.brandAct;if(!b)return;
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

/* Settings: your name and role, what the bell shows, and the MCP connection. Each control changes something real. */
function settingsExtra(){
  const sec=$("#s-settings");if(!sec||$("#wt-settings"))return;
  const old=store.get("wt-settings-v1",null);
  if(old&&typeof old==="object"){
    // v108 saved a second name here that nothing else read.
    const keys={"New messages":"messages","New comments":"comments","Follow-up due":"followups","Post published / failed":"posts","Token expiring":"tokens"},mute={};
    for(const k in keys)if(old.notifs&&old.notifs[k]===false)mute[keys[k]]=true;
    if(!store.get("sm-profile-name","")&&typeof old.name==="string"&&old.name!=="Asad Farooq")store.set("sm-profile-name",old.name.slice(0,60));
    if(store.set("sm-prefs",{role:old.role==="Co-Founder at Pixel2Tech"?"":String(old.role||"").slice(0,80),mute}))localStorage.removeItem("wt-settings-v1");
  }
  const prefs=()=>{const p=store.get("sm-prefs",{});return p&&typeof p==="object"&&!Array.isArray(p)?p:{};};
  const muted=()=>prefs().mute||{};
  const kinds=[["messages","New messages","Direct messages and WhatsApp"],["comments","New comments","Comments you haven’t answered"],
    ["followups","Follow-ups due","Brand outreach and WhatsApp"],["posts","Posts ready or overdue","From your queue"],["tokens","Connections to renew","Accounts that need approval again"]];
  const wrap=document.createElement("div");wrap.id="wt-settings";
  wrap.innerHTML=`
    <div class="wt-setsec" id="wt-set-profile"><h2 class="sectitle">Your profile</h2><form class="wt-card">
      <label class="wt-field">Name<input id="wt-set-name" maxlength="60" autocomplete="name" placeholder="Your name"></label>
      <label class="wt-field">Role<input id="wt-set-role" maxlength="80" autocomplete="organization-title" placeholder="What you do"></label>
      <button type="submit" class="btn">Save profile</button></form></div>
    <div class="wt-setsec" id="wt-set-agent"><h2 class="sectitle">Connect an AI app (MCP)</h2><div class="wt-card">
      <p class="sub" id="wt-mcp-note"></p>
      <label class="wt-field">MCP address<input id="wt-mcp-url" readonly placeholder="Shown after backend login"></label>
      <button type="button" class="ghost" id="wt-mcp-copy">Copy MCP config</button></div></div>`;
  sec.appendChild(wrap);
  // The bell's own switches sit with the other notification settings, not in a second list at the bottom.
  const bell=document.createElement("div");bell.className="wt-card bell-prefs mb4";bell.id="wt-set-notifprefs";
  bell.innerHTML='<p class="sub">Choose what the bell shows.</p>'+kinds.map(([k,t,d])=>`<label class="wt-toggle"><span><b>${t}</b><br><span class="wt-meta">${d}</span></span><input type="checkbox" data-bell="${k}"></label>`).join("");
  const anchor=$("#queue-times-anchor",sec);if(anchor)anchor.before(bell);else wrap.prepend(bell);
  const paint=()=>{
    const m=muted(),on=!!(backend&&backend.token&&backend.url);
    $$("[data-bell]",bell).forEach(i=>{i.checked=!m[i.dataset.bell];});
    $("#wt-set-name",wrap).value=store.get("sm-profile-name","")||"";
    $("#wt-set-role",wrap).value=prefs().role||"";
    $("#wt-mcp-url",wrap).value=on?String(backend.url).replace(/\/+$/,"")+"/api/mcp":"";
    $("#wt-mcp-copy",wrap).disabled=!on;
    $("#wt-mcp-note",wrap).textContent=on?"Paste the config into your AI app and put your backend API key in place of YOUR_API_KEY.":"Your AI app can read the queue and write drafts through your own backend. Log in to the backend first.";
  };
  paint();
  document.addEventListener("click",e=>{if(e.target.closest('[data-s="settings"],[data-more="settings"],[data-pgo],#profile-btn'))setTimeout(paint,0);});
  bell.addEventListener("change",e=>{
    const k=e.target.dataset.bell;if(!k)return;
    const m={...muted()};if(e.target.checked)delete m[k];else m[k]=true;
    if(!store.set("sm-prefs",{...prefs(),mute:m}))return paint();
    paintNotifBadge();
  });
  $("form",wrap).addEventListener("submit",e=>{
    e.preventDefault();
    if(!store.set("sm-profile-name",$("#wt-set-name",wrap).value.trim())||!store.set("sm-prefs",{...prefs(),role:$("#wt-set-role",wrap).value.trim()}))return;
    document.dispatchEvent(new Event("sm-profile-change"));toast("Profile saved");
  });
  $("#wt-mcp-copy",wrap).addEventListener("click",()=>copyText(JSON.stringify({mcpServers:{omnisocial:{type:"streamable-http",url:$("#wt-mcp-url",wrap).value,headers:{Authorization:"Bearer YOUR_API_KEY"}}}},null,2),"MCP config copied"));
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
  setTimeout(dismiss,r?150:650);
}

function init(){
  splash();removeCampaigns();navCounts();
  whatsappExtra();teamExtra();settingsExtra();chatCollapse();
  let t;
  new MutationObserver(()=>{
    clearTimeout(t);
    t=setTimeout(()=>{removeCampaigns();navCounts();},250);
  }).observe(document.getElementById("nav")||document.body,{childList:true,characterData:true,subtree:true}); /* only the sidebar counts, not every change on the page */
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
