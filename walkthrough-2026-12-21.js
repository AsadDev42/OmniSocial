/* Walkthrough fixes 2026-12-21 + GSD v106 hardening:
   - Single delegated pointerdown listener (fixes per-card listener leak)
   - Persistent localStorage for Inbox/Comments replies+reactions, WhatsApp tools, Settings profile/notifs/agent
   - Re-attaches desktop platform rail toggle after inbox re-renders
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

/* Single delegated outside-click listener to close open react pills (zero memory leak). */
let delegatedInstalled=false;
function ensureDelegatedListeners(){
  if(delegatedInstalled)return;
  delegatedInstalled=true;
  document.addEventListener("pointerdown",e=>{
    $$(".wt-cardwrap.react-open").forEach(c=>{if(!c.contains(e.target))c.classList.remove("react-open");});
  });
}

/* Campaigns remove (Asad 2026-12-21: no ads section). Agent/MCP lives in Settings below. */
function removeCampaigns(){
  $$("#nav button").forEach(b=>{if(/campaign/i.test(b.textContent))b.remove();});
  const s=$("#s-campaigns");if(s)s.remove();
  if(location.hash==="#campaigns")history.replaceState(null,"","#dashboard");
}

/* Messages + Comments cards: ONE card, hover/long-press reactions, inline footer actions,
   Read more expands conversation in place, replies & reactions persist in sm-inbox. */
function quickActions(){
  ensureDelegatedListeners();
  const lists=[$("#inbox-list"),$("#cm-list")].filter(Boolean);
  let inboxData=[];try{inboxData=JSON.parse(localStorage.getItem("sm-inbox"))||[];}catch(e){}
  lists.forEach(list=>{
    $$(".inbox-item",list).forEach(row=>{
      if(row.closest(".wt-cardwrap"))return;
      const card=document.createElement("div");
      card.className="wt-cardwrap"+(row.classList.contains("unread")?" unread":"");
      row.before(card);card.appendChild(row);
      const id=row.dataset.id;
      const item=inboxData.find(x=>String(x.id)===String(id))||{};
      const name=(row.querySelector(".inbox-item-top b")||{}).textContent||item.sender||"";
      const others=inboxData.filter(x=>String(x.id)!==String(id)&&x.sender&&x.sender===item.sender);
      const thread=document.createElement("div");thread.className="wt-conv";thread.hidden=true;
      const bubbles=[];
      const whoIn=esc(name||"Them");
      others.slice().reverse().forEach(x=>{
        bubbles.push(`<div class="wt-bub in"><span class="wt-who">${whoIn}</span>${esc(x.message||"")}</div>`);
        if(x.reply)bubbles.push(`<div class="wt-bub out"><span class="wt-who">You</span>${esc(x.reply)}</div>`);
      });
      if(item.message)bubbles.push(`<div class="wt-bub in"><span class="wt-who">${whoIn}</span>${esc(item.message)}</div>`);
      if(item.reply)bubbles.push(`<div class="wt-bub out"><span class="wt-who">You</span>${esc(item.reply)}</div>`);
      if(Array.isArray(item.wtReplies)){
        item.wtReplies.forEach(r=>{
          if(r&&r.text)bubbles.push(`<div class="wt-bub out"><span class="wt-who">You</span>${esc(r.text)}</div>`);
        });
      }
      thread.innerHTML=bubbles.join("")||`<div class="wt-bub in"><span class="wt-who">${whoIn}</span>${esc((row.querySelector(".inbox-item-text")||{}).textContent||"")}</div>`;
      const when=row.querySelector(".inbox-item-when"),main=row.querySelector(".inbox-item-main");
      if(when&&main&&when.textContent.trim()){when.classList.add("wt-when-moved");main.appendChild(when);}
      else if(when)when.remove();

      const pill=document.createElement("div");pill.className="wt-react-pop";
      pill.setAttribute("role","group");pill.setAttribute("aria-label","React to this message");
      pill.innerHTML=["❤️","👍","😂","😮","🔥"].map(e=>`<button type="button" data-emoji="${e}" aria-label="React ${e}">${e}</button>`).join("");
      card.appendChild(pill);
      let pressTimer=null,longPressed=false;
      const closePill=()=>card.classList.remove("react-open");
      card.addEventListener("pointerdown",e=>{
        if(e.pointerType==="mouse")return;
        if(e.target.closest("button,input,textarea,select,a"))return;
        longPressed=false;
        pressTimer=setTimeout(()=>{
          longPressed=true;
          $$(".wt-cardwrap.react-open").forEach(c=>{if(c!==card)c.classList.remove("react-open");});
          card.classList.add("react-open");
          if(navigator.vibrate)navigator.vibrate(12);
        },450);
      });
      ["pointerup","pointercancel","pointerleave"].forEach(ev=>
        card.addEventListener(ev,()=>{if(pressTimer){clearTimeout(pressTimer);pressTimer=null;}}));
      card.addEventListener("contextmenu",e=>{if(longPressed)e.preventDefault();});

      const bar=document.createElement("div");bar.className="wt-actions";
      const readLabel=item.status==="read"||item.status==="replied"?"Read ✓":"Mark as read";
      bar.innerHTML=`<button type="button" class="wt-readmore" data-wt="more" aria-expanded="false">Read more</button>
        <span class="wt-actions-right"><button type="button" class="wt-btn" data-wt="read">${readLabel}</button>
        <button type="button" class="wt-btn primary" data-wt="reply">Reply</button></span>`;
      const reply=document.createElement("div");reply.className="wt-reply";
      reply.innerHTML=`<input type="text" placeholder="Write a reply…" aria-label="Reply to ${esc(name)}"><button type="button" class="wt-btn primary" data-wt="send">Send</button>`;
      const status=document.createElement("div");status.className="wt-status";status.setAttribute("role","status");
      if(item.reaction)status.textContent="Reacted "+item.reaction;
      card.append(thread,bar,reply,status);

      const updateStoredItem=mutator=>{
        try{
          const d=JSON.parse(localStorage.getItem("sm-inbox"))||[];
          const it=d.find(x=>String(x.id)===String(id));
          if(it){mutator(it);localStorage.setItem("sm-inbox",JSON.stringify(d));}
        }catch(err){}
      };
      const sendReply=()=>{
        const i=reply.querySelector("input");
        const val=(i&&i.value||"").trim();
        if(!val)return;
        const bub=document.createElement("div");bub.className="wt-bub out";bub.innerHTML='<span class="wt-who">You</span>'+esc(val);
        thread.appendChild(bub);thread.hidden=false;card.classList.add("expanded");
        const moreBtn=$("[data-wt='more']",bar);
        if(moreBtn){moreBtn.textContent="Read less";moreBtn.setAttribute("aria-expanded","true");}
        updateStoredItem(it=>{
          it.reply=val;
          if(!Array.isArray(it.wtReplies))it.wtReplies=[];
          it.wtReplies.push({text:val,at:new Date().toISOString()});
          if(it.status==="new"||it.status==="read")it.status="replied";
        });
        status.textContent="Reply saved on this device [DEMO — live send needs connected account].";
        i.value="";
      };
      const replyInput=reply.querySelector("input");
      if(replyInput){
        replyInput.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();sendReply();}});
      }
      card.addEventListener("click",e=>{
        if(longPressed&&!e.target.closest("[data-emoji]")){longPressed=false;e.preventDefault();e.stopPropagation();return;}
        const em=e.target.closest("[data-emoji]");
        if(em){
          e.stopPropagation();closePill();
          const chosen=em.dataset.emoji;
          updateStoredItem(it=>{it.reaction=chosen;});
          status.textContent="Reacted "+chosen;
          return;
        }
        const b=e.target.closest("[data-wt]");if(!b)return;e.stopPropagation();
        if(b.dataset.wt==="more"){
          const open=thread.hidden;thread.hidden=!open;card.classList.toggle("expanded",open);
          b.textContent=open?"Read less":"Read more";b.setAttribute("aria-expanded",String(open));
        }
        if(b.dataset.wt==="reply"){reply.classList.toggle("open");const i=reply.querySelector("input");if(i)i.focus();}
        if(b.dataset.wt==="read"){
          card.classList.remove("unread");row.classList.remove("unread");b.textContent="Read ✓";
          $$(".badge",row).forEach(x=>{if(/unread/i.test(x.textContent))x.textContent="Seen";});
          updateStoredItem(it=>{if(it.status==="new")it.status="read";});
        }
        if(b.dataset.wt==="send")sendReply();
      });
    });
  });
  $$(".chat-account").forEach(sel=>{
    const t=document.createElement("span");t.textContent=sel.value||"";
    t.className="wt-acct";sel.replaceWith(t);
  });
}

function navCounts(){
  $$("#nav .count").forEach(c=>{
    const t=c.textContent.trim();const m=t.match(/^(\d+)/);
    if(m&&t!==m[1]){c.title=t;c.textContent=m[1];}
  });
}

/* Desktop platforms rail collapsible (re-attaches if inbox re-renders innerHTML).
   Mobile uses the horizontal scrollable pill strip so toggle is CSS-hidden on mobile. */
function railCollapse(){
  [["inbox-rail","#s-inbox"],["cm-rail","#s-comments"]].forEach(([id])=>{
    const rail=document.getElementById(id);
    if(!rail||rail.querySelector(".wt-rail-toggle"))return;
    const host=rail.closest(".inbox-pane")||rail.closest("section")||rail.parentElement;
    if(!host)return;
    const key="wt-rail-collapsed-"+id;
    const saved=store.get(key,null);
    const btn=document.createElement("button");btn.type="button";btn.className="wt-rail-toggle";
    const paint=()=>{
      const c=host.classList.contains("wt-rail-collapsed");
      btn.textContent=c?"›":"‹ Platforms";
      btn.setAttribute("aria-expanded",String(!c));
      btn.setAttribute("aria-label",c?"Show platform names":"Collapse platforms to icons");
    };
    btn.onclick=()=>{
      host.classList.toggle("wt-rail-collapsed");
      store.set(key,host.classList.contains("wt-rail-collapsed"));
      paint();
    };
    rail.prepend(btn);
    if(saved===true)host.classList.add("wt-rail-collapsed");
    paint();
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

/* WhatsApp tools: schedule, labels/save, profile, automation, custom logic/database —
   genuinely persists in localStorage (wt-wa-tools-v1 + sm-contacts). */
function whatsappExtra(){
  const sec=$("#s-whatsapp");if(!sec||$("#wt-wa-extra"))return;
  const WA_KEY="wt-wa-tools-v1";
  const saved=store.get(WA_KEY,{
    profile:{name:"Pixel2Tech",about:"Video editing & design studio",hours:"Mon–Sat, 10 AM – 8 PM PKT"},
    automation:{},
    scheduled:[],
    rules:[],
  });
  const autoItems=["Welcome message","Away message","Keyword reply: price","Broadcast to labelled, opted-in contacts"];
  const d=document.createElement("div");d.id="wt-wa-extra";
  d.innerHTML=`<h2 class="sectitle">WhatsApp tools</h2><div class="wt-grid">
    <div class="wt-card"><h3>Schedule &amp; labels</h3>
      <label class="wt-field">Message<input id="wt-wa-msg" placeholder="Type a message"></label>
      <label class="wt-field">Send at<input id="wt-wa-when" placeholder="Tomorrow 10:00 AM"></label>
      <label class="wt-field">Label<select id="wt-wa-label"><option>New lead</option><option>Hot lead</option><option>Customer</option><option>Follow-up</option></select></label>
      <div class="wt-row"><button type="button" class="wt-btn primary" data-wa="sched">Schedule message</button>
      <button type="button" class="wt-btn" data-wa="save">Save contact</button></div><div class="wt-status" role="status">${saved.scheduled.length?esc(saved.scheduled.length+" scheduled message(s) saved on this device."):""}</div></div>
    <div class="wt-card"><h3>Business profile</h3>
      <label class="wt-field">Display name<input id="wt-wa-pname" value="${esc(saved.profile?.name||"Pixel2Tech")}"></label>
      <label class="wt-field">About<input id="wt-wa-pabout" value="${esc(saved.profile?.about||"Video editing & design studio")}"></label>
      <label class="wt-field">Hours<input id="wt-wa-phours" value="${esc(saved.profile?.hours||"Mon–Sat, 10 AM – 8 PM PKT")}"></label>
      <button type="button" class="wt-btn primary" data-wa="profile">Save profile</button><div class="wt-status" role="status"></div></div>
    <div class="wt-card"><h3>Automation</h3>
      ${autoItems.map((a,idx)=>`<div class="wt-toggle"><span>${esc(a)}</span><input type="checkbox" data-wa-auto="${idx}" ${saved.automation&&saved.automation[a]?"checked":""} aria-label="${esc(a)}"></div>`).join("")}
      <div class="wt-status" role="status"></div></div>
    <div class="wt-card"><h3>Custom logic &amp; database</h3>
      <label class="wt-field">Rule (if message contains → reply)<input id="wt-wa-rule" placeholder="price → send rate list"></label>
      <label class="wt-field">Save to field<select id="wt-wa-field"><option>Contact stage</option><option>Budget</option><option>City</option><option>Custom field…</option></select></label>
      <button type="button" class="wt-btn primary" data-wa="logic">Save rule</button><div class="wt-status" role="status">${saved.rules.length?esc(saved.rules.length+" rule(s) saved on this device."):""}</div></div></div>`;
  sec.appendChild(d);
  d.addEventListener("change",e=>{
    const cb=e.target.closest("[data-wa-auto]");if(!cb)return;
    const label=autoItems[Number(cb.dataset.waAuto)];
    if(!label)return;
    saved.automation=saved.automation||{};
    saved.automation[label]=cb.checked;
    store.set(WA_KEY,saved);
    const st=$(".wt-status",cb.closest(".wt-card"));
    if(st)st.textContent=`${label}: ${cb.checked?"on":"off"} (saved on this device).`;
  });
  d.onclick=e=>{
    const b=e.target.closest("[data-wa]");if(!b)return;
    const st=$(".wt-status",b.closest(".wt-card"));
    if(b.dataset.wa==="sched"){
      const msg=($("#wt-wa-msg",d)?.value||"").trim();
      const when=($("#wt-wa-when",d)?.value||"").trim()||"Next available slot";
      const label=$("#wt-wa-label",d)?.value||"New lead";
      if(!msg){st.textContent="Write a message first before scheduling.";return;}
      saved.scheduled.push({id:"was_"+Date.now(),msg,when,label,createdAt:new Date().toISOString()});
      store.set(WA_KEY,saved);
      $("#wt-wa-msg",d).value="";
      st.textContent=`Scheduled (${saved.scheduled.length} saved on this device — live send needs WhatsApp connected + backend).`;
    }else if(b.dataset.wa==="save"){
      const label=$("#wt-wa-label",d)?.value||"New lead";
      const note=($("#wt-wa-msg",d)?.value||"").trim();
      const name=(($("#s-whatsapp .wa-thread-head h3")?.textContent||"").trim())||note.slice(0,40)||"WhatsApp lead";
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
        name:($("#wt-wa-pname",d)?.value||"").trim()||"Pixel2Tech",
        about:($("#wt-wa-pabout",d)?.value||"").trim(),
        hours:($("#wt-wa-phours",d)?.value||"").trim(),
      };
      store.set(WA_KEY,saved);
      st.textContent="Business profile saved on this device; live update needs WhatsApp connection.";
    }else if(b.dataset.wa==="logic"){
      const rule=($("#wt-wa-rule",d)?.value||"").trim();
      const field=$("#wt-wa-field",d)?.value||"Contact stage";
      if(!rule){st.textContent="Enter a rule first (e.g. price → send rate list).";return;}
      saved.rules.push({id:"war_"+Date.now(),rule,field,createdAt:new Date().toISOString()});
      store.set(WA_KEY,saved);
      $("#wt-wa-rule",d).value="";
      st.textContent=`Rule saved (${saved.rules.length} total on this device). Runs live when WhatsApp + backend are connected.`;
    }
  };
  $$("#s-whatsapp button").forEach(b=>{if(/save reply/i.test(b.textContent))b.textContent=b.textContent.replace(/save reply/i,"Send reply");});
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
  const title=$(".pagetitle",sec);if(title)title.after(wrap);else sec.prepend(wrap);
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
  splash();removeCampaigns();navCounts();railCollapse();quickActions();
  sitesExtra();contactsExtra();whatsappExtra();teamExtra();settingsExtra();chatCollapse();
  let t;
  new MutationObserver(()=>{
    clearTimeout(t);
    t=setTimeout(()=>{removeCampaigns();navCounts();railCollapse();quickActions();},250);
  }).observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
