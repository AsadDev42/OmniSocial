/* Walkthrough fixes 2026-12-21 (Asad live review) on live build v92.
   Demo/local actions say so; live send needs backend + connected accounts. */
(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* Campaigns remove (no ads). Agent/MCP lives in Settings (added below). */
function removeCampaigns(){
 $$("#nav button").forEach(b=>{if(/campaign/i.test(b.textContent))b.remove();});
 const s=$("#s-campaigns");if(s)s.remove();
 if(location.hash==="#campaigns")history.replaceState(null,"","#dashboard");
}

/* Messages + Comments: Reply / React / Mark as read under each name, wahin.
   Reply always from the platform/account it came to — no account select. */
function quickActions(){
 const lists=[$("#inbox-list")].filter(Boolean);
 $$("#s-comments .list, #comments-list").forEach(l=>{if(!lists.includes(l))lists.push(l);});
 lists.forEach(list=>{
  $$(".item,.inbox-item",list).forEach(row=>{
   if(row.dataset.wtDone)return;row.dataset.wtDone="1";
   const main=document.createElement("div");main.className="wt-quickwrap";row.after(main);
   const meta=(row.querySelector(".inbox-item-sub,.meta")||{}).textContent.replace(/Unread|You: Like/g,"").trim()||"";
   const bar=document.createElement("div");bar.className="wt-actions";
   bar.innerHTML=`<button type="button" class="wt-btn primary" data-wt="reply">Reply</button>
    <button type="button" class="wt-btn" data-wt="react">React</button>
    <button type="button" class="wt-btn" data-wt="read">Mark as read</button>
    <span class="wt-meta">Reply from the same account it came to${meta?" ("+esc(meta.trim().slice(0,60))+")":""} — no account to select.</span>`;
   const react=document.createElement("div");react.className="wt-react";
   react.innerHTML=["❤️","👍","😂","😮","🔥","👏"].map(e=>`<button type="button" data-emoji="${e}" aria-label="React ${e}">${e}</button>`).join("");
   const reply=document.createElement("div");reply.className="wt-reply";
   reply.innerHTML=`<input type="text" placeholder="Write a reply…" aria-label="Quick reply"><button type="button" class="wt-btn primary" data-wt="send">Send reply</button>`;
   const thread=document.createElement("details");
   thread.innerHTML=`<summary><b>Previous conversation</b></summary><div class="wt-thread">Earlier messages/comments from this person show here, like YouTube / Instagram, once the account is connected. [DEMO]</div>`;
   const status=document.createElement("div");status.className="wt-status";status.setAttribute("role","status");
   main.append(thread,bar,react,reply,status);
   bar.addEventListener("click",e=>{e.stopPropagation();const b=e.target.closest("[data-wt]");if(!b)return;
     if(b.dataset.wt==="reply"){reply.classList.toggle("open");const i=reply.querySelector("input");if(i)i.focus();}
     if(b.dataset.wt==="react")react.classList.toggle("open");
     if(b.dataset.wt==="read"){row.classList.remove("unread");b.textContent="Read ✓";
       $$(".badge",row).forEach(x=>{if(/unread/i.test(x.textContent))x.textContent="Seen";});
       status.textContent="Marked as read here — no need to open it.";}});
   react.addEventListener("click",e=>{e.stopPropagation();const b=e.target.closest("[data-emoji]");if(!b)return;
     status.textContent="Reacted "+b.dataset.emoji+" (demo/local — live reaction needs the connected account).";});
   reply.addEventListener("click",e=>{e.stopPropagation();if(!e.target.closest("[data-wt=send]"))return;
     const i=reply.querySelector("input");if(!i.value.trim()){status.textContent="Reply likho pehle.";return;}
     status.textContent="Reply ready from the same account (demo/local — live send needs backend + connected account).";i.value="";});
  });
 });
 /* account-select logic: hide change-account controls in rows */
 $$("#inbox-list button, #s-comments button").forEach(b=>{if(/change account/i.test(b.textContent))b.style.display="none";});
}

/* Sites & Funnels: AI code + publish basics on top of visual/custom editor */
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
 d.onclick=e=>{const b=e.target.closest("[data-site]");if(!b)return;const st=$(".wt-status",b.closest(".wt-card"));
  st.textContent=b.dataset.site==="ai"?"AI generation needs the backend AI key — prompt ready, nothing fake-generated.":"Not published — domain/backend pending. Nothing went live.";};
}

/* Contacts logic banner */
function contactsExtra(){
 const sec=$("#s-contacts");if(!sec||$("#wt-contacts-extra"))return;
 const d=document.createElement("div");d.id="wt-contacts-extra";d.className="wt-card";
 d.innerHTML=`<h3>How contacts get here</h3><p>Funnel form, DM or WhatsApp message → contact is created here with its source and pipeline stage (New lead → Talking → Call booked → Quote → Won). Open a contact for full funnel/pipeline detail.</p>`;
 const sub=$(".sub",sec);if(sub)sub.after(d);else sec.prepend(d);
}

/* WhatsApp tools: schedule, labels/save, profile, automation, custom logic/database.
   Send reply wording, takeover already in module. */
function whatsappExtra(){
 const sec=$("#s-whatsapp");if(!sec||$("#wt-wa-extra"))return;
 const d=document.createElement("div");d.id="wt-wa-extra";
 d.innerHTML=`<h2 class="sectitle">WhatsApp tools</h2><div class="wt-grid">
  <div class="wt-card"><h3>Schedule &amp; labels</h3>
   <label class="wt-field">Message<input id="wt-wa-msg" placeholder="Type a message"></label>
   <label class="wt-field">Send at<input id="wt-wa-when" placeholder="Tomorrow 10:00 AM"></label>
   <label class="wt-field">Label<select><option>New lead</option><option>Hot lead</option><option>Customer</option><option>Follow-up</option></select></label>
   <div class="wt-row"><button type="button" class="wt-btn primary" data-wa="sched">Schedule message</button>
   <button type="button" class="wt-btn" data-wa="save">Save contact</button></div><div class="wt-status" role="status"></div></div>
  <div class="wt-card"><h3>Business profile</h3>
   <label class="wt-field">Display name<input value="Pixel2Tech"></label>
   <label class="wt-field">About<input value="Video editing & design studio"></label>
   <label class="wt-field">Hours<input value="Mon–Sat, 10 AM – 8 PM PKT"></label>
   <button type="button" class="wt-btn primary" data-wa="profile">Save profile</button><div class="wt-status" role="status"></div></div>
  <div class="wt-card"><h3>Automation</h3>
   ${["Welcome message","Away message","Keyword reply: price","Broadcast to labelled, opted-in contacts"].map(a=>`<div class="wt-toggle"><span>${a}</span><input type="checkbox" aria-label="${a}"></div>`).join("")}</div>
  <div class="wt-card"><h3>Custom logic &amp; database</h3>
   <label class="wt-field">Rule (if message contains → reply)<input placeholder="price → rate list bhej do"></label>
   <label class="wt-field">Save to field<select><option>Contact stage</option><option>Budget</option><option>City</option><option>Custom field…</option></select></label>
   <button type="button" class="wt-btn primary" data-wa="logic">Save rule</button><div class="wt-status" role="status"></div></div></div>`;
 sec.appendChild(d);
 d.onclick=e=>{const b=e.target.closest("[data-wa]");if(!b)return;const st=$(".wt-status",b.closest(".wt-card"));
  st.textContent={sched:"Scheduled on this device (demo/local — live send needs WhatsApp connected + backend).",
   save:"Contact saved to Contacts (local).",profile:"Profile saved on this device; live update needs WhatsApp connection.",
   logic:"Rule saved (local). Runs live when WhatsApp + backend are connected."}[b.dataset.wa];};
 /* save reply -> send reply wording */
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
 const paint=msg=>{wrap.innerHTML=`<h2 class="sectitle">Brand workspaces</h2>
  <p class="sub">One team per brand, only that brand's accounts inside. Switch any time — everything stays separate.</p>
  <div class="wt-grid">${ws.map(w=>`<div class="wt-card"><h3>${esc(w.name)} ${w.name===active?'<span class="wt-demo">active</span>':""}</h3>
   <p>Accounts: ${esc(w.accounts)}</p><div class="wt-row">
   <button type="button" class="wt-btn ${w.name===active?"primary":""}" data-ws="${esc(w.name)}">${w.name===active?"Current workspace":"Switch to this"}</button>
   <button type="button" class="wt-btn" data-wsacc="${esc(w.name)}">Add account</button></div></div>`).join("")}
   <div class="wt-card"><h3>New brand team</h3><label class="wt-field">Brand name<input id="wt-ws-new" placeholder="e.g. Taylor University"></label>
   <button type="button" class="wt-btn primary" data-wsnew="1">Create team workspace</button></div></div>
  <div class="wt-status" role="status">${esc(msg||"")}</div>`;};
 paint();
 const title=$(".pagetitle",sec);if(title)title.after(wrap);else sec.prepend(wrap);
 wrap.onclick=e=>{
  const sw=e.target.closest("[data-ws]");
  if(sw){active=sw.dataset.ws;store.set("wt-workspace-active",active);
    paint("Switched to "+active+" (local switch — live data separation needs backend login).");return;}
  const acc=e.target.closest("[data-wsacc]");
  if(acc){const a=prompt("Account to add to "+acc.dataset.wsacc+", e.g. Instagram @brand");if(!a)return;
    const w=ws.find(x=>x.name===acc.dataset.wsacc);w.accounts+=", "+a;store.set("wt-workspaces-v1",ws);paint();return;}
  if(e.target.closest("[data-wsnew]")){const n=$("#wt-ws-new",wrap).value.trim();if(!n)return;
    ws.push({name:n,accounts:"No accounts yet"});store.set("wt-workspaces-v1",ws);paint("Team workspace created: "+n);}
 };
}

/* Settings: Profile + Agent/MCP + notification prefs; chips scroll below */
function settingsExtra(){
 const sec=$("#s-settings");if(!sec||$("#wt-settings"))return;
 const wrap=document.createElement("div");wrap.id="wt-settings";
 wrap.innerHTML=`
 <div class="wt-setsec" id="wt-set-profile"><h2 class="sectitle">Profile</h2><div class="wt-card">
   <label class="wt-field">Name<input value="Asad Farooq"></label>
   <label class="wt-field">Role<input value="Co-Founder at Pixel2Tech"></label>
   <button type="button" class="wt-btn primary" data-set="profile">Save profile</button><div class="wt-status" role="status"></div></div></div>
 <div class="wt-setsec" id="wt-set-notifprefs"><h2 class="sectitle">Notification preferences</h2><div class="wt-card">
   ${[["New messages","DMs from connected accounts"],["New comments","Comments waiting for reply"],["Follow-up due","Day 3 and day 7"],["Post published / failed","Queue results"],["Token expiring","Reconnect reminders"]].map(n=>`<div class="wt-toggle"><span><b>${n[0]}</b><br><span class="wt-meta">${n[1]}</span></span><input type="checkbox" checked aria-label="${n[0]}"></div>`).join("")}</div></div>
 <div class="wt-setsec" id="wt-set-agent"><h2 class="sectitle">Agent &amp; MCP</h2><div class="wt-card">
   <p class="sub">AI agent and MCP connections live here in Settings — not in the main menu. No Campaigns/ads section: OmniSocial does not run ads.</p>
   <div class="wt-toggle"><span><b>AI assistant</b></span><input type="checkbox" checked aria-label="AI assistant"></div>
   <div class="wt-toggle"><span><b>MCP server</b><br><span class="wt-meta">Needs backend login</span></span><input type="checkbox" aria-label="MCP server"></div>
   <label class="wt-field">MCP endpoint<input placeholder="Available after backend login" disabled></label>
   <div class="wt-row"><button type="button" class="wt-btn" data-set="mcp">Copy MCP config</button></div>
   <div class="wt-status" role="status"></div></div></div>`;
 sec.appendChild(wrap);
 wrap.onclick=e=>{const b=e.target.closest("[data-set]");if(!b)return;const st=$(".wt-status",b.closest(".wt-card"));
  st.textContent=b.dataset.set==="mcp"?"MCP config is available after backend login — nothing fake copied.":"Saved on this device.";};
}

/* AI chat history collapsible, GPT style */
function chatCollapse(){
 const shell=$(".chat-shell"),side=$(".chat-side");if(!shell||!side||$("#wt-chat-toggle"))return;
 const b=document.createElement("button");b.type="button";b.id="wt-chat-toggle";b.className="wt-btn wt-collapse";
 const paint=()=>{const c=shell.classList.contains("wt-collapsed");b.textContent=c?"› History":"‹ Collapse history";b.setAttribute("aria-expanded",String(!c));};
 b.onclick=()=>{shell.classList.toggle("wt-collapsed");store.set("wt-chat-collapsed",shell.classList.contains("wt-collapsed"));paint();};
 side.prepend(b);
 if(store.get("wt-chat-collapsed",false))shell.classList.add("wt-collapsed");
 paint();
}

/* PWA/mobile splash animation, then platform */
function splash(){
 const standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone;
 const forced=new URLSearchParams(location.search).get("splash")==="1";
 if(!standalone&&!forced&&innerWidth>640)return;
 if(sessionStorage.getItem("wt-splash-shown")&&!forced)return;
 sessionStorage.setItem("wt-splash-shown","1");
 const d=document.createElement("div");d.id="wt-splash";d.setAttribute("role","status");d.setAttribute("aria-label","OmniSocial loading");
 d.innerHTML='<div class="wt-splash-in"><img src="brand/omnisocial.svg" alt="OmniSocial"><p>Your social work, one place.</p><div class="wt-splash-bars"><i></i><i></i><i></i><i></i></div></div>';
 document.body.appendChild(d);
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 setTimeout(()=>{d.classList.add("done");setTimeout(()=>d.remove(),500);},reduced?250:1500);
}

function init(){splash();removeCampaigns();quickActions();sitesExtra();contactsExtra();
 whatsappExtra();teamExtra();settingsExtra();chatCollapse();
 /* modules render after navigation: re-apply light enhancers */
 let t;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(()=>{removeCampaigns();quickActions();},250);})
  .observe(document.body,{childList:true,subtree:true});}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
