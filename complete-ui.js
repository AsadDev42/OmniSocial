/* OmniSocial completion UI (2026-12-19). Self-mounting panel, no build step.
   Add to index.html before </body>:
     <link rel="stylesheet" href="complete-ui.css">
     <script src="complete-ui.js" defer></script>
   Opens from a floating "Complete" button or #complete hash.
   Every tab calls /api/complete/* and shows honest empty/not-connected states. */
(function () {
  "use strict";
  var PLATFORMS = ["Instagram","Facebook Page","Facebook Group","LinkedIn Profile","LinkedIn Page","YouTube","TikTok","X","Threads","Pinterest","Snapchat","WhatsApp Business","Telegram","Discord","Reddit","Google Business Profile","Bluesky","Mastodon","Tumblr","WordPress","Medium","Dev.to","Hashnode","Twitch","Blogger"];
  var TABS = [
    ["analytics","Live Analytics"],["connect","Connect All"],["inbox","DM Inbox"],["comments","Comments"],
    ["whatsapp","WhatsApp Premium"],["competitors","AI Competitors"],["team","Team Roles"],
    ["approvals","Approvals"],["reports","Reports"],["email","Email"],["listening","Listening"],["ai","Own AI"],["mcp","MCP Control"]
  ];
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function api(path, opts) {
    var be = {}; try { be = JSON.parse(localStorage.getItem("sm-backend") || "{}"); } catch (e) {}
    var base = String(be.url || "").replace(/\/$/, "");
    var headers = { "content-type":"application/json" };
    if (be.token) headers.Authorization = "Bearer " + be.token;
    return fetch(base + path, Object.assign({ headers: headers }, opts || {}))
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok:false, code:"offline", message:"Backend not reachable yet. Frontend is ready; deploy backend to go live." }; });
  }
  function empty(box, title, msg) {
    box.innerHTML = ""; var d = el("div","oc-empty");
    d.append(el("b","",title), el("p","",msg)); box.append(d);
  }
  function card(parent, title, body) {
    var c = el("div","oc-card"); c.append(el("h3","",title));
    if (typeof body === "string") c.append(el("p","",body)); else if (body) c.append(body);
    parent.append(c); return c;
  }

  var views = {
    analytics: function (box) {
      box.innerHTML = "<p class='oc-note'>Live numbers for every connected platform. Manual entry is not used here.</p>";
      var grid = el("div","oc-grid"); box.append(grid);
      PLATFORMS.forEach(function (p) { card(grid, p, "Connect account to see live reach, engagement and growth."); });
      api("/api/complete/analytics/live-all").then(function (d) {
        if (!d.ok) { var n = el("p","oc-warn", d.message || "Not connected yet."); box.prepend(n); return; }
        grid.innerHTML = "";
        d.platforms.forEach(function (p) {
          card(grid, p.platform, p.connected ? ("Reach " + (p.reach ?? "—") + " · Engagement " + (p.engagement ?? "—") + " · Followers " + (p.followers ?? "—")) : "Not connected.");
        });
      });
    },
    inbox: function (box) {
      box.innerHTML = "";
      var bar = el("div","oc-bar");
      var sel = el("select","oc-input"); sel.setAttribute("aria-label","Platform filter");
      sel.innerHTML = "<option value=''>All platforms</option>" + PLATFORMS.map(function(p){return "<option>"+p+"</option>";}).join("");
      var list = el("div","oc-list");
      bar.append(sel); box.append(bar, list);
      function load() {
        empty(list,"Loading threads…","");
        api("/api/complete/inbox/all" + (sel.value ? "?platform=" + encodeURIComponent(sel.value) : "")).then(function (d) {
          if (!d.ok) return empty(list,"Inbox not connected yet", d.message || "Connect a platform to receive DMs here — X, Bluesky, Instagram, Facebook and every connected platform in one inbox.");
          if (!d.threads.length) return empty(list,"No messages yet","New DMs from connected platforms will appear here.");
          list.innerHTML = "";
          d.threads.forEach(function (t) {
            var c = card(list, t.platform + " · " + (t.from || "Unknown"), t.preview || "");
            var input = el("input","oc-input"); input.placeholder = "Reply…"; input.setAttribute("aria-label","Reply");
            var fine = el("button","oc-btn ghost","Fine-tune");
            fine.onclick = function () { api("/api/complete/ai/fine_tune",{method:"POST",body:JSON.stringify({text:input.value})}).then(function(d){ if(d.ok) input.value=d.text; }); };
            var send = el("button","oc-btn","Send reply");
            send.onclick = function () { api("/api/complete/inbox/reply",{method:"POST",body:JSON.stringify({platform:t.platform,threadId:t.id,text:input.value})})
              .then(function(d){ send.textContent = d.ok ? "Sent ✓" : (d.message || "Not connected"); }); };
            var row = el("div","oc-row"); row.append(input, fine, send); c.append(row);
          });
        });
      }
      sel.onchange = load; load();
    },
    whatsapp: function (box) {
      box.innerHTML = "<p class='oc-note'><b>Premium add-on, separate pricing.</b> Real automation, not drafts.</p>";
      var grid = el("div","oc-grid"); box.append(grid);
      [["Connect by QR scan","Scan QR from your phone to link WhatsApp, then automation runs live."],
       ["Connect by Meta API","Official WhatsApp Business API for scale, templates and broadcast."],
       ["Personalized agent","Set agent name, tone, guide and daily limits. Agent replies within your rules."],
       ["Live human takeover","Any team member can take over a chat manually; agent pauses instantly."],
       ["Message fine-tune","While typing, one tap polishes your message before sending."],
       ["Limits & safety","Daily caps, opt-out handling and saved replies keep the number safe."]
      ].forEach(function (x) { card(grid, x[0], x[1]); });
      var row = el("div","oc-row"); var out = el("div","oc-list");
      ["qr_scan","meta_api"].forEach(function (m) {
        var b = el("button","oc-btn", m === "qr_scan" ? "Connect with QR" : "Connect with Meta API");
        b.onclick = function () { api("/api/complete/whatsapp/connect",{method:"POST",body:JSON.stringify({method:m})})
          .then(function(d){
            out.innerHTML = "";
            card(out, d.ok ? "WhatsApp " + (d.status || "starting") : "Abhi connected nahi (backend live pending)", d.message || "");
            if (d.qr) { var img = el("img","oc-qr"); img.src = d.qr; img.alt = "WhatsApp QR code — phone se scan karo"; img.width = 220; out.append(img); }
            if (m === "qr_scan" && d.ok) {
              var poll = el("button","oc-btn ghost","Scan ho gaya? Status check");
              poll.onclick = function(){ api("/api/complete/whatsapp/qr/status").then(function(x){ poll.textContent = "Status: " + (x.status || x.message || "unknown"); }); };
              out.append(poll);
            }
          }); };
        row.append(b);
      });
      var agentBtn = el("button","oc-btn ghost","Agent + rules save");
      agentBtn.onclick = function(){ api("/api/complete/whatsapp/agent",{method:"POST",body:JSON.stringify({agent:{enabled:true},rules:{welcome:{enabled:true}}})})
        .then(function(d){ agentBtn.textContent = d.ok ? "Agent saved ✓" : "Backend needed"; }); };
      row.append(agentBtn);
      box.append(row, out);
      api("/api/complete/whatsapp/status").then(function(d){
        if (d.ok) card(out, "WhatsApp status", "Connection: " + (d.connection ? d.connection.method + " · " + d.connection.status : "not connected")
          + " · Meta API configured: " + d.metaApi.configured + " · QR service configured: " + d.qr.configured
          + (d.pending ? " · Pending: backend live" : ""));
      });
    },
    connect: function (box) {
      box.innerHTML = "<p class='oc-note'>Sab platforms connect karo. Jahan developer app/review chahiye, wahan saaf likha hai — code ready hai, credentials deploy par lagenge.</p>";
      var grid = el("div","oc-grid"); box.append(grid);
      PLATFORMS.forEach(function(p){ card(grid,p,"Checking connection route…"); });
      api("/api/complete/connect/catalog").then(function(d){
        if(!d.ok) return;
        grid.innerHTML="";
        d.platforms.forEach(function(p){
          var c=card(grid,p.platform,(p.status==="ready_to_connect"?"Ready to connect":p.status==="manual_route"?"Manual route (API nahi hai)":"Developer app credentials chahiye")
            +" · "+p.auth+(p.appReview!=="none"?" · review: "+p.appReview:"")+(p.note?"\n"+p.note:""));
          var b=el("button","oc-btn",p.status==="manual_route"?"Manual guide":"Connect");
          b.onclick=function(){ b.textContent=p.env.length?("Env: "+p.env.join(", ")):"Connect flow backend se chalega"; };
          c.append(b);
        });
      });
    },
    comments: function (box) {
      box.innerHTML = "<p class='oc-note'>Har platform ke comments ek jagah — YouTube, Instagram, Facebook, TikTok, X sab. DM ki tarah ek hi Comments feature.</p>";
      var list = el("div","oc-list"); box.append(list);
      api("/api/complete/comments/all").then(function(d){
        if(!d.ok) return empty(list,"Comments not connected yet",d.message||"Connect accounts to load comments here.");
        if(!d.comments.length) return empty(list,"No comments yet","New comments from connected platforms will appear here.");
        list.innerHTML="";
        d.comments.forEach(function(c){
          var cardEl=card(list,c.platform+" · "+(c.from||"Unknown"),c.text||"");
          var input=el("input","oc-input"); input.placeholder="Reply…";
          var send=el("button","oc-btn","Reply");
          send.onclick=function(){ api("/api/complete/comments/reply",{method:"POST",body:JSON.stringify({platform:c.platform,commentId:c.id,text:input.value})})
            .then(function(r){ send.textContent=r.ok?"Sent ✓":(r.message||"Not connected"); }); };
          var row=el("div","oc-row"); row.append(input,send); cardEl.append(row);
        });
      });
    },
    competitors: function (box) {
      box.innerHTML = "";
      box.append(el("h3","oc-h","Top 5 competitors"));
      var top = el("div","oc-top5"); box.append(top);
      box.append(el("h3","oc-h","Sab competitors ka mixed content"));
      var mixed = el("div","oc-grid"); box.append(mixed);
      empty(top,"Account connect karo","Connect hote hi AI competitors point out karega, top 5 accounts yahan cards mein ayenge.");
      empty(mixed,"Mixed content yahan ayega","Sirf top 5 ka nahi — 100, 200, 4000 jitne competitors hon, sab ka content engagement ke hisab se mixed ayega.");
      api("/api/complete/competitors/on-connect",{method:"POST",body:"{}"}).then(function(d){
        if(!d.ok || !d.top5 || !d.top5.length) return;
        top.innerHTML=""; mixed.innerHTML="";
        d.top5.forEach(function(c,i){ card(top,"#"+(i+1)+" "+(c.name||c.handle||"Competitor"),
          (c.platform||"")+" · Reach "+(c.reach??"—")+" · Followers "+(c.followers??"—")); });
        (d.mixedContent||[]).forEach(function(p){ card(mixed,(p.competitor||"")+" · "+(p.platform||""),
          (p.caption||p.title||"")+"\nEngagement "+(p.engagement??"—")); });
      });
    },
    team: function (box) {
      box.innerHTML = "<p class='oc-note'><b>Plan limits:</b> Free plan mein team add nahi hota · Mid plan 2 members · Premium unlimited members invite.</p>";
      var wrap = el("div","oc-list"); box.append(wrap);
      api("/api/complete/team/roles").then(function (d) {
        if (!d.ok) return empty(wrap,"Team roles","Owner, Admin, Editor, Viewer and Client reviewer. Deploy backend to manage members live.");
        var table = el("table","oc-table");
        table.innerHTML = "<thead><tr><th>Permission</th>" + d.roles.map(function(r){return "<th>"+r+"</th>";}).join("") + "</tr></thead>";
        var tb = el("tbody");
        d.permissions.forEach(function (p) {
          var tr = el("tr"); tr.innerHTML = "<td>"+p+"</td>" + d.roles.map(function(r){return "<td>"+(d.matrix[r][p]?"✓":"—")+"</td>";}).join("");
          tb.append(tr);
        });
        table.append(tb); wrap.append(table);
      });
      var row = el("div","oc-row");
      var email = el("input","oc-input"); email.placeholder = "teammate@email.com"; email.type = "email";
      var role = el("select","oc-input");
      role.innerHTML = ["admin","editor","viewer","client"].map(function(r){return "<option>"+r+"</option>";}).join("");
      var invite = el("button","oc-btn","Invite member");
      invite.onclick = function () { api("/api/complete/team/invite",{method:"POST",body:JSON.stringify({email:email.value,role:role.value})})
        .then(function(d){ invite.textContent = d.ok ? "Invite pending ✓" : (d.message || "Backend needed"); }); };
      row.append(email, role, invite); box.append(row);
    },
    approvals: function (box) {
      box.innerHTML = "<p class='oc-note'>Multi-level approval, hard gate. Ordered (Editor → Admin → Client) ya parallel quorum. Approve, changes request ya reject — post tab tak publish nahi hoga jab tak approval complete na ho. Client no-login share link se decide karta hai, edit par approval reset ho jata hai.</p>";
      var grid = el("div","oc-grid"); box.append(grid);
      [["Ordered chain","Ek ke baad ek approver. Bari se pehle koi decide nahi kar sakta."],
       ["Parallel + quorum","Sab ek saath review, maslan 3 mein se 2 approve = pass."],
       ["Changes requested","Approver comment ke saath wapas bhejta hai, author fix karke dobara bhejta hai."],
       ["Delegate","Approver apni bari kisi aur ko de sakta hai, audit trail ke saath."],
       ["Client share link","Token wala link, 7 din expiry, bina login approve/reject."],
       ["Reminders + expiry","24 ghante pending ho to email reminder, 72 ghante par expire."]
      ].forEach(function(x){ card(grid,x[0],x[1]); });
      var row=el("div","oc-row");
      var title=el("input","oc-input"); title.placeholder="Post title";
      var mode=el("select","oc-input"); mode.innerHTML="<option>ordered</option><option>parallel</option>";
      var btn=el("button","oc-btn","Request approval");
      var out=el("div","oc-list");
      btn.onclick=function(){ api("/api/complete/approvals",{method:"POST",body:JSON.stringify({post:{id:"draft",title:title.value||"Untitled"},mode:mode.value,chain:[{role:"editor"},{role:"admin"},{role:"client"}]})})
        .then(function(d){ out.innerHTML=""; card(out,d.ok?("Approval pending — next: "+d.state.nextApprover):"Backend needed",d.ok?("Share token: "+d.approval.shareToken+" · expires "+d.state.expiresAt.slice(0,10)):(d.message||"Deploy backend to run approvals.")); }); };
      row.append(title,mode,btn); box.append(row,out);
    },
    reports: function (box) {
      box.innerHTML = "";
      var row = el("div","oc-row");
      var email = el("input","oc-input"); email.placeholder = "client@email.com"; email.type = "email";
      var cadence = el("select","oc-input");
      cadence.innerHTML = ["daily","weekly","monthly"].map(function(c){return "<option>"+c+"</option>";}).join("");
      var btn = el("button","oc-btn","Schedule report email");
      btn.onclick = function () { api("/api/complete/reports/schedule",{method:"POST",body:JSON.stringify({email:email.value,cadence:cadence.value,whiteLabel:true})})
        .then(function(d){ btn.textContent = d.ok ? ("Scheduled ✓ next " + d.schedule.nextRunAt.slice(0,10)) : (d.message || "Backend needed"); }); };
      row.append(email, cadence, btn); box.append(row);
      card(box,"Branded / white-label","Reports carry your logo and colors. PDF, CSV, Excel and PowerPoint exports stay available for download.");
    },
    email: function (box) {
      box.innerHTML = "<p class='oc-note'>Company email se automated templates signup/sign-in email par jate hain (third-party nahi, company mail server live par connect hoga): post scheduled/published/failed, comment, DM, payment, onboarding, account connected thank-you, team invite, approval, report ready, plan limits, WhatsApp aur security.</p>";
      var list = el("div","oc-list"); box.append(list);
      empty(list,"Loading email templates…","");
      api("/api/complete/email/catalog").then(function(d){
        if(!d.ok) return empty(list,"Email templates backend se load honge",d.message||"Backend live + company email connect honay par send hoga. Templates code mein ready hain.");
        list.innerHTML="";
        var cats={}; d.templates.forEach(function(t){ (cats[t.category]=cats[t.category]||[]).push(t); });
        Object.keys(cats).forEach(function(c){
          card(list,c+(d.lockedOn.includes(c)?" (always on)":""),cats[c].map(function(t){return t.id+" — "+t.subjectExample;}).join("\n"));
        });
        var row=el("div","oc-row");
        var to=el("input","oc-input"); to.placeholder="your sign-in email"; to.type="email";
        var sel=el("select","oc-input"); sel.innerHTML=d.templates.map(function(t){return "<option>"+t.id+"</option>";}).join("");
        var prev=el("button","oc-btn ghost","Preview");
        var out=el("div","oc-list");
        prev.onclick=function(){ api("/api/complete/email/preview",{method:"POST",body:JSON.stringify({template:sel.value,data:{name:"Asad",platform:"Instagram"}})})
          .then(function(r){ out.innerHTML=""; if(r.ok) card(out,r.subject,r.text); }); };
        var test=el("button","oc-btn","Send test email");
        test.onclick=function(){ api("/api/complete/email/test",{method:"POST",body:JSON.stringify({to:to.value,template:sel.value})})
          .then(function(r){ test.textContent=r.sent?"Sent ✓":(r.message||"Mailer not connected"); }); };
        row.append(to,sel,prev,test); box.append(row,out);
      });
    },
    listening: function (box) {
      empty(box,"Social listening","Brand and keyword mentions with sentiment and spike alerts. Backend poller is ready; connect provider keys at deploy for continuous monitoring.");
    },
    ai: function (box) {
      box.innerHTML = "<p class='oc-note'>OmniSocial's own AI. Works without paid keys: local rules now, free Ollama model when backend is deployed, hosted key optional.</p>";
      var input = el("textarea","oc-input"); input.rows = 4; input.placeholder = "Write a message or topic…";
      var out = el("div","oc-list");
      var row = el("div","oc-row");
      [["fine_tune","Fine-tune message"],["caption","Generate captions"]].forEach(function (x) {
        var b = el("button","oc-btn", x[1]);
        b.onclick = function () {
          api("/api/complete/ai/" + x[0], { method:"POST", body:JSON.stringify({ text:input.value, topic:input.value }) })
            .then(function (d) {
              out.innerHTML = "";
              if (!d.ok) return empty(out,"AI unavailable", d.message || "Backend needed for AI endpoint.");
              card(out, "Engine: " + d.engine, d.text || (d.options || []).join("\n"));
            });
        };
        row.append(b);
      });
      box.append(input, row, out);
    },
    mcp: function (box) {
      box.innerHTML = "";
      var list = el("div","oc-list"); box.append(list);
      ["omnisocial_publish_now","omnisocial_dm_reply","omnisocial_inbox_all","omnisocial_live_analytics",
       "omnisocial_competitor_analysis","omnisocial_ai","omnisocial_team_roles","omnisocial_whatsapp_plan",
       "omnisocial_schedule_report","omnisocial_listening_score"]
        .forEach(function (n) { card(list, n, "MCP tool — control OmniSocial from your AI client."); });
    }
  };

  function mount() {
    if (document.getElementById("oc-root")) return;
    var root = el("div"); root.id = "oc-root";
    var fab = el("button","oc-fab","Complete"); fab.setAttribute("aria-label","Open OmniSocial completion panel");
    var panel = el("section","oc-panel"); panel.hidden = true;
    panel.setAttribute("aria-label","OmniSocial completion");
    var head = el("div","oc-head");
    head.append(el("h2","","OmniSocial Complete"));
    var close = el("button","oc-btn ghost","Close"); close.onclick = function () { panel.hidden = true; };
    head.append(close);
    var nav = el("nav","oc-nav"); var body = el("div","oc-body");
    TABS.forEach(function (t, i) {
      var b = el("button","oc-tab" + (i === 0 ? " active" : ""), t[1]);
      b.onclick = function () {
        nav.querySelectorAll(".oc-tab").forEach(function (x) { x.classList.remove("active"); });
        b.classList.add("active"); views[t[0]](body);
      };
      nav.append(b);
    });
    panel.append(head, nav, body);
    fab.onclick = function () { panel.hidden = !panel.hidden; if (!panel.hidden) views.analytics(body); };
    root.append(fab, panel);
    document.body.append(root);
    if (location.hash === "#complete") fab.click();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();

/* ===== Audit fixes 2026-12-19 (chunk C, overlay-only) =====
   Non-destructive DOM enhancements; every change is idempotent and
   reversible (classes/attributes only, nothing deleted). Main-app
   structural fixes are listed in docs/AUDIT-FIXES-2026-12-19.md. */
(function () {
  "use strict";
  var DANGER = /\b(delete|remove|saaf|clear all|disconnect|revoke|erase)\b/i;
  var DANGER_EXCLUDE = /\b(filter|search|selection)\b/i;
  var TOAST_MIN_MS = 6000;

  function label(el) { return (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " "); }

  /* 1. Danger styling: destructive buttons must not look ghost. */
  function tagDanger(root) {
    root.querySelectorAll("button, [role='button'], input[type='button'], input[type='submit']").forEach(function (b) {
      if (b.dataset.ocDanger) return;
      var t = label(b) || b.value || "";
      if (DANGER.test(t) && !DANGER_EXCLUDE.test(t)) {
        b.classList.add("oc-danger"); b.dataset.ocDanger = "1";
      }
    });
  }

  /* 2. Duplicate chips + duplicate post controls: within ONE container,
        hide later exact-label duplicates (kept in DOM, reversible). */
  function dedupeIn(container, selector) {
    var seen = {};
    container.querySelectorAll(":scope > " + selector).forEach(function (el) {
      var key = label(el).toLowerCase();
      if (!key) return;
      if (seen[key]) { el.classList.add("oc-collapsed"); el.dataset.ocDeduped = "1"; el.setAttribute("aria-hidden", "true"); }
      else seen[key] = el;
    });
  }
  function dedupe(root) {
    root.querySelectorAll(".chips").forEach(function (c) { dedupeIn(c, "*"); });
    root.querySelectorAll(".composer-actions,.composer-tools,.row-end,.row-end3,.row-end6,.bulkbar,.toolbar")
      .forEach(function (c) { dedupeIn(c, "button"); });
  }

  /* 3. Composer advanced collapse: .composer-extra starts collapsed
        behind one clear toggle; choice remembered per browser. */
  function composerCollapse(root) {
    root.querySelectorAll(".composer-extra").forEach(function (sec) {
      if (sec.dataset.ocCollapse) return;
      sec.dataset.ocCollapse = "1";
      if (!sec.id) sec.id = "oc-composer-advanced";
      var open = false;
      try { open = localStorage.getItem("oc-composer-advanced") === "open"; } catch (e) {}
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "btn ghost oc-advanced-toggle";
      btn.setAttribute("aria-controls", sec.id);
      function sync() {
        sec.classList.toggle("oc-collapsed", !open);
        btn.setAttribute("aria-expanded", String(open));
        btn.textContent = open ? "Hide advanced options" : "Advanced options";
      }
      btn.onclick = function () {
        open = !open;
        try { localStorage.setItem("oc-composer-advanced", open ? "open" : "closed"); } catch (e) {}
        sync();
      };
      sec.parentNode.insertBefore(btn, sec);
      sync();
    });
  }

  /* 4. Library grouping: quick-jump nav over existing h2 sections. */
  function libraryNav(root) {
    root.querySelectorAll("h1.pagetitle").forEach(function (h1) {
      if (!/library/i.test(h1.textContent)) return;
      var scope = h1.closest("section,main,div") || document.body;
      if (scope.querySelector(".oc-libnav")) return;
      var heads = scope.querySelectorAll("h2.sectitle");
      if (heads.length < 3) return;
      var nav = document.createElement("nav");
      nav.className = "oc-libnav"; nav.setAttribute("aria-label", "Library sections");
      heads.forEach(function (h, i) {
        if (!h.id) h.id = "oc-library-" + i;
        var a = document.createElement("a");
        a.href = "#" + h.id; a.textContent = h.textContent.trim();
        nav.append(a);
      });
      h1.after(nav);
    });
  }

  /* 5. Settings nav correctness: aria-current follows hash/visible
        section; nav items get focusable semantics if missing. */
  function settingsNav(root) {
    root.querySelectorAll(".settings-layout nav, .settings-layout [role='navigation']").forEach(function (nav) {
      var items = nav.querySelectorAll("a,button,[role='tab']");
      if (!items.length) return;
      var hash = (location.hash || "").replace("#", "");
      var matched = null;
      items.forEach(function (it) {
        if (it.tagName !== "A" && it.tagName !== "BUTTON" && !it.hasAttribute("tabindex")) it.setAttribute("tabindex", "0");
        var target = (it.getAttribute("href") || it.dataset.target || it.dataset.section || "").replace("#", "");
        var text = label(it).toLowerCase();
        if (hash && (target === hash || text === hash.toLowerCase())) matched = it;
        if (it.classList.contains("active") && !matched) matched = it;
      });
      items.forEach(function (it) {
        if (it === matched) it.setAttribute("aria-current", "page");
        else it.removeAttribute("aria-current");
      });
      nav.dataset.ocSettingsChecked = matched ? "current:" + label(matched) : "no-current-found";
    });
  }

  /* 6. Toast longer: keep toast visible at least 6s unless user
        clicks it to dismiss. Fights no app state, only visibility. */
  var toastTimers = new WeakMap();
  function watchToasts(root) {
    root.querySelectorAll("[id*='toast'],[class*='toast']").forEach(function (t) {
      if (t.dataset.ocToast) return;
      t.dataset.ocToast = "1";
      t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite");
      var shownAt = 0, dismissed = false;
      t.addEventListener("click", function () { dismissed = true; });
      new MutationObserver(function () {
        var visible = t.offsetParent !== null && getComputedStyle(t).visibility !== "hidden" && getComputedStyle(t).opacity !== "0";
        if (visible && t.textContent.trim()) { shownAt = Date.now(); dismissed = false; }
        else if (!visible && shownAt && !dismissed && Date.now() - shownAt < TOAST_MIN_MS) {
          t.style.visibility = "visible"; t.style.opacity = "1"; t.removeAttribute("hidden");
          clearTimeout(toastTimers.get(t));
          toastTimers.set(t, setTimeout(function () {
            t.style.visibility = ""; t.style.opacity = ""; shownAt = 0;
          }, TOAST_MIN_MS - (Date.now() - shownAt)));
        }
      }).observe(t, { attributes: true, attributeFilter: ["class", "style", "hidden"], childList: true, subtree: true, characterData: true });
    });
  }

  /* 7. Roman Urdu disclosure inside the completion panel itself. */
  function disclose(root) {
    root.querySelectorAll(".oc-panel").forEach(function (p) {
      if (p.querySelector(".oc-lang-note")) return;
      var n = document.createElement("p");
      n.className = "oc-note oc-lang-note";
      n.textContent = "Note: kuch labels Roman Urdu mein hain (some labels are in Roman Urdu).";
      var head = p.querySelector(".oc-head");
      if (head) head.after(n); else p.prepend(n);
    });
  }

  function run() {
    try {
      tagDanger(document); dedupe(document); composerCollapse(document);
      libraryNav(document); settingsNav(document); watchToasts(document); disclose(document);
    } catch (e) { /* overlay must never break the main app */ }
  }
  var pending = null;
  function schedule() { clearTimeout(pending); pending = setTimeout(run, 250); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("hashchange", schedule);
})();
