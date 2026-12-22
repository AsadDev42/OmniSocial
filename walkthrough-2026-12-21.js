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
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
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

/* Sites & Funnels: AI code + publish basics */
function sitesExtra(){
  const sec=$("#s-sites");if(!sec||$("#wt-sites-extra"))return;
  const d=document.createElement("div");d.id="wt-sites-extra";
  d.innerHTML=`<div class="wt-grid">
    <div class="wt-card"><h3>Generate with AI</h3><p>Describe a section; AI writes code for review. Nothing publishes automatically.</p>
      <label class="wt-field">Prompt<textarea rows="2" placeholder="e.g. Pricing section, 3 plans, violet buttons"></textarea></label>
      <div class="wt-row"><button type="button" class="wt-btn primary" data-site="ai">Generate code</button></div>
      <textarea class="wt-editor" aria-label="Generated code" placeholder="Generated HTML/CSS appears here."></textarea><div class="wt-status" role="status"></div></div>
    <div class="wt-card"><h3>Publish checklist</h3>
      ${[["Domain + DNS","Needs your domain"],["SEO title & description","Per page"],["Form → Contacts","Leads land in Contacts"],["Mobile preview","Check before publish"]].map(c=>`<div class="wt-check"><span><b>${c[0]}</b><br><span class="wt-meta">${c[1]}</span></span></div>`).join("")}
      <div class="wt-row"><button type="button" class="wt-btn primary" data-site="pub">Publish</button></div><div class="wt-status" role="status"></div></div></div>`;
  sec.appendChild(d);
  d.onclick=e=>{
    const b=e.target.closest("[data-site]");if(!b)return;
    const st=$(".wt-status",b.closest(".wt-card"));
    st.textContent=b.dataset.site==="ai"
      ?"AI generation needs the backend AI key — prompt ready, nothing fake-generated."
      :"Not published — domain/backend pending. Nothing went live.";
  };
}

/* Contacts logic banner */
function contactsExtra(){
  const sec=$("#s-contacts");if(!sec||$("#wt-contacts-extra"))return;
  const d=document.createElement("div");d.id="wt-contacts-extra";d.className="wt-card";
  d.innerHTML=`<h3>How contacts get here</h3><p>Funnel form, DM or WhatsApp message → contact is created here with its source and pipeline stage (New lead → Talking → Call booked → Quote → Won). Open a contact for full funnel/pipeline detail.</p>`;
  const sub=$(".sub",sec);if(sub)sub.after(d);else sec.prepend(d);
}

/* WhatsApp Single-Page 4-Tab Workspace Hub (v108 Unslop):
   Organizes Chats, Automation, Tools & Profile, and Setup on one calm screen
   without removing or breaking any existing DOM IDs or backend hooks. */
function whatsappExtra(){
  const sec=$("#s-whatsapp");if(!sec||$("#wa-hub-tabs"))return;
  const WA_KEY="wt-wa-tools-v1";
  const saved=store.get(WA_KEY,{
    profile:{name:"Pixel2Tech",about:"Video editing & design studio",hours:"Mon–Sat, 10 AM – 8 PM PKT"},
    automation:{},
    scheduled:[],
    rules:[],
  });
  const autoItems=["Welcome message","Away message","Keyword reply: price","Broadcast to labelled, opted-in contacts"];

  // 1. Compact Header + 4-Tab Bar
  const oldTitle=$(".pagetitle",sec),oldSub=$(".pagetitle + .sub",sec);
  const head=document.createElement("div");head.id="wa-hub-head";head.className="wa-hub-head";
  const headLeft=document.createElement("div");headLeft.className="wa-hub-head-left";
  if(oldTitle)headLeft.appendChild(oldTitle);
  const modePill=document.createElement("span");modePill.id="wa-hub-mode-pill";modePill.className="wa-hub-mode-pill";
  modePill.textContent="Local workspace";
  headLeft.appendChild(modePill);
  const headActs=document.createElement("div");headActs.className="wa-hub-head-acts";
  const ctaRow=$("#wa-inbox-cta-row",sec);
  if(ctaRow)headActs.appendChild(ctaRow);
  const inboxTools=$(".wa-inbox-tools",sec);
  if(inboxTools)headActs.appendChild(inboxTools);
  head.append(headLeft,headActs);
  if(oldSub)oldSub.remove();

  const tabBar=document.createElement("div");tabBar.id="wa-hub-tabs";tabBar.className="wa-hub-tabs";
  tabBar.setAttribute("role","tablist");tabBar.setAttribute("aria-label","WhatsApp workspace sections");
  const TABS=[
    ["chats","Chats"],
    ["automation","Automation"],
    ["tools","Tools & Profile"],
    ["setup","Setup"]
  ];
  tabBar.innerHTML=TABS.map(([id,lbl],i)=>`<button type="button" class="wa-hub-tab" role="tab" id="wa-tab-${id}" data-wa-tab="${id}" aria-controls="wa-panel-${id}" aria-selected="${i===0?"true":"false"}">${esc(lbl)}</button>`).join("");

  // 2. Build 4 dedicated panels
  const pChats=document.createElement("div");pChats.id="wa-panel-chats";pChats.className="wa-hub-panel";pChats.setAttribute("role","tabpanel");pChats.setAttribute("aria-labelledby","wa-tab-chats");
  const pAuto=document.createElement("div");pAuto.id="wa-panel-automation";pAuto.className="wa-hub-panel";pAuto.setAttribute("role","tabpanel");pAuto.setAttribute("aria-labelledby","wa-tab-automation");pAuto.hidden=true;
  const pTools=document.createElement("div");pTools.id="wa-panel-tools";pTools.className="wa-hub-panel";pTools.setAttribute("role","tabpanel");pTools.setAttribute("aria-labelledby","wa-tab-tools");pTools.hidden=true;
  const pSetup=document.createElement("div");pSetup.id="wa-panel-setup";pSetup.className="wa-hub-panel";pSetup.setAttribute("role","tabpanel");pSetup.setAttribute("aria-labelledby","wa-tab-setup");pSetup.hidden=true;

  // 3. Dock existing live DOM blocks into their clean tab panels (zero cloning, zero broken listeners!)
  const waInbox=$("#wa-inbox",sec);
  const rulePreview=$("#wa-rule-preview",sec);
  const connMethods=$(".wa-connection-methods",sec);
  const companion=$("#wa-companion",sec);
  const allDetails=$$(":scope > details.wa-companion",sec);
  const agentPrefs=allDetails.find(d=>d!==companion);
  const related=$(".wa-related",sec);

  // Move triage bar directly into .wa-list-pane top so search + filter pills live cleanly above the chat list
  const triageBar=$("#wa-triage-bar",sec),listPane=$(".wa-list-pane",sec);
  if(triageBar&&listPane)listPane.prepend(triageBar);
  if(waInbox)pChats.appendChild(waInbox);

  // Automation tab grid
  const autoGrid=document.createElement("div");autoGrid.className="wa-hub-grid";
  if(rulePreview){
    rulePreview.hidden=false;rulePreview.open=true;rulePreview.classList.add("wa-hub-card");
    autoGrid.appendChild(rulePreview);
  }
  if(agentPrefs){
    agentPrefs.open=true;agentPrefs.classList.add("wa-hub-card");
    autoGrid.appendChild(agentPrefs);
  }
  const autoExtra=document.createElement("div");autoExtra.id="wt-wa-auto-extra";autoExtra.className="wa-hub-subgrid";
  autoExtra.innerHTML=`
    <div class="wt-card"><h3>Quick automations</h3>
      ${autoItems.map((a,idx)=>`<div class="wt-toggle"><span>${esc(a)}</span><input type="checkbox" data-wa-auto="${idx}" ${saved.automation&&saved.automation[a]?"checked":""} aria-label="${esc(a)}"></div>`).join("")}
      <div class="wt-status" role="status"></div></div>
    <div class="wt-card"><h3>Custom logic &amp; CRM rules</h3>
      <label class="wt-field">Rule (if message contains → reply)<input id="wt-wa-rule" placeholder="price → send rate list"></label>
      <label class="wt-field">Save to contact field<select id="wt-wa-field"><option>Contact stage</option><option>Budget</option><option>City</option><option>Custom field…</option></select></label>
      <div class="wt-row"><button type="button" class="wt-btn primary" data-wa="logic">Save rule</button></div>
      <div class="wt-status" role="status"></div>
      <ul class="wa-saved-list" id="wt-wa-rules-list"></ul></div>`;
  autoGrid.appendChild(autoExtra);
  pAuto.appendChild(autoGrid);

  // Tools & Profile tab grid
  const toolsGrid=document.createElement("div");toolsGrid.id="wt-wa-extra";toolsGrid.className="wa-hub-grid";
  toolsGrid.innerHTML=`
    <div class="wt-card"><h3>Schedule message &amp; labels</h3>
      <label class="wt-field">Message<input id="wt-wa-msg" placeholder="Type a follow-up message"></label>
      <label class="wt-field">Send at<input id="wt-wa-when" placeholder="Tomorrow 10:00 AM"></label>
      <label class="wt-field">Label<select id="wt-wa-label"><option>New lead</option><option>Hot lead</option><option>Customer</option><option>Follow-up</option></select></label>
      <div class="wt-row"><button type="button" class="wt-btn primary" data-wa="sched">Schedule message</button>
      <button type="button" class="wt-btn" data-wa="save">Save to Contacts</button></div>
      <div class="wt-status" role="status"></div>
      <ul class="wa-saved-list" id="wt-wa-sched-list"></ul></div>
    <div class="wt-card"><h3>WhatsApp Business profile</h3>
      <div class="wa-profile-preview" id="wt-wa-profile-preview"></div>
      <label class="wt-field">Display name<input id="wt-wa-pname" value="${esc(saved.profile?.name||"Pixel2Tech")}"></label>
      <label class="wt-field">About<input id="wt-wa-pabout" value="${esc(saved.profile?.about||"Video editing & design studio")}"></label>
      <label class="wt-field">Business hours<input id="wt-wa-phours" value="${esc(saved.profile?.hours||"Mon–Sat, 10 AM – 8 PM PKT")}"></label>
      <div class="wt-row"><button type="button" class="wt-btn primary" data-wa="profile">Save profile</button></div>
      <div class="wt-status" role="status"></div></div>`;
  pTools.appendChild(toolsGrid);

  // Setup tab stack
  const setupStack=document.createElement("div");setupStack.className="wa-setup-stack";
  if(connMethods){connMethods.classList.add("wa-hub-card");setupStack.appendChild(connMethods);}
  if(companion){companion.open=true;companion.classList.add("wa-hub-card");setupStack.appendChild(companion);}
  if(related)setupStack.appendChild(related);
  pSetup.appendChild(setupStack);

  sec.prepend(head,tabBar,pChats,pAuto,pTools,pSetup);
  sec.dataset.waActiveTab="chats";

  const paintLists=()=>{
    const sList=$("#wt-wa-sched-list",pTools);
    if(sList){
      sList.innerHTML=(saved.scheduled||[]).map((it,idx)=>`<li><span><b>${esc(it.msg)}</b><small>${esc(it.when)} · ${esc(it.label)}</small></span><button type="button" class="plain small danger" data-wa-del-sched="${idx}" aria-label="Remove scheduled message">Remove</button></li>`).join("");
    }
    const rList=$("#wt-wa-rules-list",pAuto);
    if(rList){
      rList.innerHTML=(saved.rules||[]).map((it,idx)=>`<li><span><b>${esc(it.rule)}</b><small>Saves to: ${esc(it.field)}</small></span><button type="button" class="plain small danger" data-wa-del-rule="${idx}" aria-label="Remove rule">Remove</button></li>`).join("");
    }
    const prev=$("#wt-wa-profile-preview",pTools);
    if(prev){
      const p=saved.profile||{name:"Pixel2Tech",about:"Video editing & design studio",hours:"Mon–Sat, 10 AM – 8 PM PKT"};
      prev.innerHTML=`<span class="wa-row-ava">${esc((p.name||"P2").slice(0,2).toUpperCase())}</span><div><b>${esc(p.name||"Pixel2Tech")}</b><small>${esc(p.about||"")} · ${esc(p.hours||"")}</small></div>`;
    }
  };
  paintLists();

  const setTab=tab=>{
    const valid=TABS.some(t=>t[0]===tab)?tab:"chats";
    sec.dataset.waActiveTab=valid;
    $$("[data-wa-tab]",tabBar).forEach(b=>b.setAttribute("aria-selected",String(b.dataset.waTab===valid)));
    pChats.hidden=valid!=="chats";
    pAuto.hidden=valid!=="automation";
    pTools.hidden=valid!=="tools";
    pSetup.hidden=valid!=="setup";
    if(valid==="automation"&&rulePreview){rulePreview.hidden=false;rulePreview.open=true;}
    if(valid==="setup"&&companion){companion.open=true;}
  };
  tabBar.addEventListener("click",e=>{
    const b=e.target.closest("[data-wa-tab]");
    if(b)setTab(b.dataset.waTab);
  });

  // Wire setup jump from inbox error setup button
  $("#wa-inbox-setup-btn",sec)?.addEventListener("click",()=>setTab("setup"));

  // Sync live mode pill with #wa-inbox-status
  const statusEl=$("#wa-inbox-status",sec);
  const syncModePill=()=>{
    if(!statusEl)return;
    const t=(statusEl.textContent||"").trim();
    modePill.textContent=/workspace|connected/i.test(t)&&!/connect whatsapp|sign in|saved on this device/i.test(t)?"Connected workspace":"Saved on this device";
  };
  syncModePill();
  if(statusEl)new MutationObserver(syncModePill).observe(statusEl,{childList:true,characterData:true,subtree:true});

  // Event handlers for Automation & Tools cards
  const onChange=e=>{
    const cb=e.target.closest("[data-wa-auto]");if(!cb)return;
    const label=autoItems[Number(cb.dataset.waAuto)];if(!label)return;
    saved.automation=saved.automation||{};saved.automation[label]=cb.checked;
    store.set(WA_KEY,saved);
    const st=$(".wt-status",cb.closest(".wt-card"));
    if(st)st.textContent=`${label}: ${cb.checked?"on":"off"} (saved on this device).`;
  };
  pAuto.addEventListener("change",onChange);

  const onClick=e=>{
    const delS=e.target.closest("[data-wa-del-sched]");
    if(delS){
      saved.scheduled.splice(Number(delS.dataset.waDelSched),1);
      store.set(WA_KEY,saved);paintLists();return;
    }
    const delR=e.target.closest("[data-wa-del-rule]");
    if(delR){
      saved.rules.splice(Number(delR.dataset.waDelRule),1);
      store.set(WA_KEY,saved);paintLists();return;
    }
    const b=e.target.closest("[data-wa]");if(!b)return;
    const st=$(".wt-status",b.closest(".wt-card"));
    if(b.dataset.wa==="sched"){
      const msg=($("#wt-wa-msg",pTools)?.value||"").trim();
      const when=($("#wt-wa-when",pTools)?.value||"").trim()||"Next available slot";
      const label=$("#wt-wa-label",pTools)?.value||"New lead";
      if(!msg){st.textContent="Write a message first before scheduling.";return;}
      saved.scheduled.push({id:"was_"+Date.now(),msg,when,label,createdAt:new Date().toISOString()});
      store.set(WA_KEY,saved);$("#wt-wa-msg",pTools).value="";paintLists();
      st.textContent=`Scheduled (${saved.scheduled.length} saved on this device — live send needs WhatsApp connected).`;
    }else if(b.dataset.wa==="save"){
      const label=$("#wt-wa-label",pTools)?.value||"New lead";
      const note=($("#wt-wa-msg",pTools)?.value||"").trim();
      const name=(($("#wa-inbox-thread-title",sec)?.textContent||"").trim())||note.slice(0,40)||"WhatsApp lead";
      try{
        const contacts=store.get("sm-contacts",[]);
        if(Array.isArray(contacts)){
          contacts.unshift({id:"wa_"+Date.now(),name,source:"WhatsApp",stage:label,notes:note||"Saved from WhatsApp tools",tags:[label],createdAt:new Date().toISOString()});
          store.set("sm-contacts",contacts);
        }
      }catch{}
      st.textContent=`Saved "${name}" (${label}) to Contacts on this device.`;
    }else if(b.dataset.wa==="profile"){
      saved.profile={
        name:($("#wt-wa-pname",pTools)?.value||"").trim()||"Pixel2Tech",
        about:($("#wt-wa-pabout",pTools)?.value||"").trim(),
        hours:($("#wt-wa-phours",pTools)?.value||"").trim(),
      };
      store.set(WA_KEY,saved);paintLists();
      st.textContent="Business profile saved on this device; live sync needs WhatsApp connection.";
    }else if(b.dataset.wa==="logic"){
      const rule=($("#wt-wa-rule",pAuto)?.value||"").trim();
      const field=$("#wt-wa-field",pAuto)?.value||"Contact stage";
      if(!rule){st.textContent="Enter a rule first (e.g. price → send rate list).";return;}
      saved.rules.push({id:"war_"+Date.now(),rule,field,createdAt:new Date().toISOString()});
      store.set(WA_KEY,saved);$("#wt-wa-rule",pAuto).value="";paintLists();
      st.textContent=`Rule saved (${saved.rules.length} total on this device). Runs live when WhatsApp is connected.`;
    }
  };
  pAuto.addEventListener("click",onClick);
  pTools.addEventListener("click",onClick);
}

/* Team brand workspaces + switch */
function teamExtra(){
  const sec=$("#s-team");if(!sec||$("#wt-team"))return;
  let ws=store.get("wt-workspaces-v1",null)||[
    {name:"Pixel2Tech",accounts:"Instagram, Facebook, LinkedIn, YouTube"},
    {name:"The Neon Company",accounts:"Instagram, Facebook"},
    {name:"Personal brand",accounts:"Instagram, TikTok"}];
  let active=store.get("wt-workspace-active","Pixel2Tech");
  const wrap=document.createElement("div");wrap.id="wt-team";
  const paint=msg=>{
    wrap.innerHTML=`<h2 class="sectitle">Brand workspaces</h2>
      <p class="sub">One team per brand, only that brand's accounts inside. Switch any time — everything stays separate.</p>
      <div class="wt-grid">${ws.map(w=>`<div class="wt-card"><h3>${esc(w.name)} ${w.name===active?'<span class="wt-demo">active</span>':""}</h3>
        <p>Accounts: ${esc(w.accounts)}</p><div class="wt-row">
        <button type="button" class="wt-btn ${w.name===active?"primary":""}" data-ws="${esc(w.name)}">${w.name===active?"Current workspace":"Switch to this"}</button>
        <button type="button" class="wt-btn" data-wsacc="${esc(w.name)}">Add account</button></div></div>`).join("")}
        <div class="wt-card"><h3>New brand team</h3><label class="wt-field">Brand name<input id="wt-ws-new" placeholder="e.g. Taylor University"></label>
        <button type="button" class="wt-btn primary" data-wsnew="1">Create team workspace</button></div></div>
      <div class="wt-status" role="status">${esc(msg||"")}</div>`;
  };
  paint();
  const sub=$(".pagetitle + .sub",sec)||$(".pagetitle",sec);if(sub)sub.after(wrap);else sec.prepend(wrap);
  wrap.onclick=e=>{
    const sw=e.target.closest("[data-ws]");
    if(sw){active=sw.dataset.ws;store.set("wt-workspace-active",active);
      paint("Switched to "+active+" (local switch — live data separation needs backend login).");return;}
    const acc=e.target.closest("[data-wsacc]");
    if(acc){const a=prompt("Account to add to "+acc.dataset.wsacc+", e.g. Instagram @brand");if(!a)return;
      const w=ws.find(x=>x.name===acc.dataset.wsacc);if(w){w.accounts+=", "+a;store.set("wt-workspaces-v1",ws);paint();}return;}
    if(e.target.closest("[data-wsnew]")){const n=($("#wt-ws-new",wrap)?.value||"").trim();if(!n)return;
      ws.push({name:n,accounts:"No accounts yet"});store.set("wt-workspaces-v1",ws);paint("Team workspace created: "+n);}
  };
}

/* Settings: Profile + Agent/MCP + notification prefs — genuinely persisted in localStorage. */
function settingsExtra(){
  const sec=$("#s-settings");if(!sec||$("#wt-settings"))return;
  const SET_KEY="wt-settings-v1";
  const notifDefs=[
    ["New messages","DMs from connected accounts"],
    ["New comments","Comments waiting for reply"],
    ["Follow-up due","Day 3 and day 7"],
    ["Post published / failed","Queue results"],
    ["Token expiring","Reconnect reminders"],
  ];
  const saved=store.get(SET_KEY,{
    name:"Asad Farooq",
    role:"Co-Founder at Pixel2Tech",
    notifs:Object.fromEntries(notifDefs.map(n=>[n[0],true])),
    aiAssistant:true,
    mcpServer:false,
  });
  const wrap=document.createElement("div");wrap.id="wt-settings";
  wrap.innerHTML=`
    <div class="wt-setsec" id="wt-set-profile"><h2 class="sectitle">Profile</h2><div class="wt-card">
      <label class="wt-field">Name<input id="wt-set-name" value="${esc(saved.name||"Asad Farooq")}"></label>
      <label class="wt-field">Role<input id="wt-set-role" value="${esc(saved.role||"Co-Founder at Pixel2Tech")}"></label>
      <button type="button" class="wt-btn primary" data-set="profile">Save profile</button><div class="wt-status" role="status"></div></div></div>
    <div class="wt-setsec" id="wt-set-notifprefs"><h2 class="sectitle">Notification preferences</h2><div class="wt-card">
      ${notifDefs.map((n,idx)=>`<div class="wt-toggle"><span><b>${esc(n[0])}</b><br><span class="wt-meta">${esc(n[1])}</span></span><input type="checkbox" data-set-notif="${idx}" ${(saved.notifs&&saved.notifs[n[0]]===false)?"":"checked"} aria-label="${esc(n[0])}"></div>`).join("")}
      <div class="wt-status" role="status"></div></div></div>
    <div class="wt-setsec" id="wt-set-agent"><h2 class="sectitle">Agent &amp; MCP</h2><div class="wt-card">
      <p class="sub">AI agent and MCP connections live here in Settings — not in the main menu. No Campaigns/ads section: OmniSocial does not run ads.</p>
      <div class="wt-toggle"><span><b>AI assistant</b></span><input type="checkbox" id="wt-set-ai" ${saved.aiAssistant===false?"":"checked"} aria-label="AI assistant"></div>
      <div class="wt-toggle"><span><b>MCP server</b><br><span class="wt-meta">Needs backend login</span></span><input type="checkbox" id="wt-set-mcp" ${saved.mcpServer?"checked":""} aria-label="MCP server"></div>
      <label class="wt-field">MCP endpoint<input placeholder="Available after backend login" disabled></label>
      <div class="wt-row"><button type="button" class="wt-btn" data-set="mcp">Copy MCP config</button></div>
      <div class="wt-status" role="status"></div></div></div>`;
  sec.appendChild(wrap);
  wrap.addEventListener("change",e=>{
    const ncb=e.target.closest("[data-set-notif]");
    if(ncb){
      const key=notifDefs[Number(ncb.dataset.setNotif)][0];
      saved.notifs=saved.notifs||{};
      saved.notifs[key]=ncb.checked;
      store.set(SET_KEY,saved);
      const st=$(".wt-status",ncb.closest(".wt-card"));
      if(st)st.textContent=`${key}: ${ncb.checked?"enabled":"muted"} (saved on this device).`;
      return;
    }
    if(e.target.id==="wt-set-ai"||e.target.id==="wt-set-mcp"){
      saved.aiAssistant=!!$("#wt-set-ai",wrap)?.checked;
      saved.mcpServer=!!$("#wt-set-mcp",wrap)?.checked;
      store.set(SET_KEY,saved);
      const st=$(".wt-status",e.target.closest(".wt-card"));
      if(st)st.textContent="Agent & MCP preferences saved on this device.";
    }
  });
  wrap.onclick=e=>{
    const b=e.target.closest("[data-set]");if(!b)return;
    const st=$(".wt-status",b.closest(".wt-card"));
    if(b.dataset.set==="profile"){
      saved.name=($("#wt-set-name",wrap)?.value||"").trim()||"Asad Farooq";
      saved.role=($("#wt-set-role",wrap)?.value||"").trim();
      store.set(SET_KEY,saved);
      const ava=$("#profile-btn .sup-ava");
      if(ava){
        const initials=saved.name.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join("")||"AF";
        ava.textContent=initials;
      }
      st.textContent="Profile saved on this device.";
    }else if(b.dataset.set==="mcp"){
      st.textContent="MCP config is available after backend login — nothing fake copied.";
    }
  };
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
    store.set("wt-chat-collapsed",shell.classList.contains("wt-collapsed"));
    paint();
  };
  side.prepend(b);
  if(store.get("wt-chat-collapsed",false))shell.classList.add("wt-collapsed");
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
  sitesExtra();contactsExtra();whatsappExtra();teamExtra();settingsExtra();chatCollapse();
  let t;
  new MutationObserver(()=>{
    clearTimeout(t);
    t=setTimeout(()=>{removeCampaigns();navCounts();},250);
  }).observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
