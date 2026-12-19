/* OmniSocial completion UI (2026-12-19, chunk A). Ek product, ek nav,
   ek zaban: panel ki apni tab-nav/FAB nahi hai — host app ke main nav mein
   data-oc-view="connect|analytics|inbox|comments|whatsapp|competitors|team|
   approvals|reports|email|ai" buttons lagao, panel wahi se khulta hai.
   Panel ke sab labels Roman Urdu mein hain. #complete hash = Account joro.
   MCP/Listening tabs hata diye (dead cards thay, koi action nahi tha). */
(function () {
  "use strict";
  var PLATFORMS = ["Instagram","Facebook Page","Facebook Group","LinkedIn Profile","LinkedIn Page","YouTube","TikTok","X","Threads","Pinterest","Snapchat","WhatsApp Business","Telegram","Discord","Reddit","Google Business Profile","Bluesky","Mastodon","Tumblr","WordPress","Medium","Dev.to","Hashnode","Twitch","Blogger"];
  var TITLES = { connect:"Account joro", analytics:"Live numbers", inbox:"Messages",
    comments:"Comments", whatsapp:"WhatsApp joro", competitors:"Competitors",
    team:"Team", approvals:"Approval", reports:"Reports", email:"Email", ai:"Apni AI" };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function api(path, opts) {
    var be = {}; try { be = JSON.parse(localStorage.getItem("sm-backend") || "{}"); } catch (e) {}
    var base = String(be.url || "").replace(/\/$/, "");
    var headers = { "content-type":"application/json" };
    if (be.token) headers.Authorization = "Bearer " + be.token;
    return fetch(base + path, Object.assign({ headers: headers }, opts || {}))
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok:false, code:"offline", message:"Backend abhi live nahi hai. Screen tayyar hai; backend deploy hote hi ye chalega." }; });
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
      /* Sirf connected accounts, numbers auto. Manual entry nahi,
         ghair-connected platforms ke khali cards nahi. */
      box.innerHTML = "<p class='oc-note'>Numbers connected accounts se khud (auto) ate hain. Manual likhna band hai.</p>";
      var grid = el("div","oc-grid"); box.append(grid);
      empty(grid,"Live numbers load ho rahe hain…","");
      api("/api/complete/analytics/live-all").then(function (d) {
        grid.innerHTML = "";
        var live = d.ok ? (d.platforms || []).filter(function (p) { return p.connected; }) : [];
        if (!live.length) {
          empty(grid,"Abhi koi account connected nahi",
            d.ok ? "Pehle account joro, phir us ke live numbers yahan khud ayenge."
                 : (d.message || "Backend live hote hi connected accounts ke numbers yahan khud ayenge."));
          var b = el("button","oc-btn oc-big","Account joro");
          b.onclick = function () { openView("connect"); };
          grid.append(b); return;
        }
        live.forEach(function (p) {
          card(grid, p.platform, "Reach " + (p.reach ?? "—") + " · Engagement " + (p.engagement ?? "—") + " · Followers " + (p.followers ?? "—"));
        });
      });
    },
    inbox: function (box) {
      box.innerHTML = "";
      var bar = el("div","oc-bar");
      var sel = el("select","oc-input"); sel.setAttribute("aria-label","Platform chuno");
      sel.innerHTML = "<option value=''>Sab platforms</option>" + PLATFORMS.map(function(p){return "<option>"+p+"</option>";}).join("");
      var list = el("div","oc-list");
      bar.append(sel); box.append(bar, list);
      function load() {
        empty(list,"Messages load ho rahe hain…","");
        api("/api/complete/inbox/all" + (sel.value ? "?platform=" + encodeURIComponent(sel.value) : "")).then(function (d) {
          if (!d.ok) return empty(list,"Abhi koi account connected nahi", d.message || "Account joro, phir sab platforms ke messages ek hi jagah ayenge.");
          if (!d.threads.length) return empty(list,"Abhi koi message nahi","Connected accounts ke naye messages yahan ayenge.");
          list.innerHTML = "";
          d.threads.forEach(function (t) {
            var c = card(list, t.platform + " · " + (t.from || "Naam nahi"), t.preview || "");
            var input = el("input","oc-input"); input.placeholder = "Jawab likho…"; input.setAttribute("aria-label","Jawab");
            var fine = el("button","oc-btn ghost","Behtar karo");
            fine.onclick = function () { api("/api/complete/ai/fine_tune",{method:"POST",body:JSON.stringify({text:input.value})}).then(function(d){ if(d.ok) input.value=d.text; }); };
            var send = el("button","oc-btn","Jawab bhejo");
            send.onclick = function () { api("/api/complete/inbox/reply",{method:"POST",body:JSON.stringify({platform:t.platform,threadId:t.id,text:input.value})})
              .then(function(d){ send.textContent = d.ok ? "Bhej diya ✓" : (d.message || "Connected nahi hai"); }); };
            var row = el("div","oc-row"); row.append(input, fine, send); c.append(row);
          });
        });
      }
      sel.onchange = load; load();
    },
    whatsapp: function (box) {
      box.innerHTML = "<p class='oc-note'><b>Premium add-on hai, alag price.</b> Asli automation hai, sirf draft nahi. Pehle joro:</p>";
      var grid = el("div","oc-grid"); box.append(grid);
      [["QR scan se joro","Phone se QR scan karo, phir automation live chalegi."],
       ["Meta API se joro","Official WhatsApp Business API — zyada scale, templates aur broadcast ke liye."],
       ["Apna agent","Agent ka naam, lehja, guide aur roz ki limit set karo. Agent tumhare rules mein jawab dega."],
       ["Khud sambhalo","Team ka koi bhi chat khud le sakta hai; agent foran ruk jata hai."],
       ["Message behtar karo","Likhte hue ek tap se message saaf aur behtar ho jata hai."],
       ["Limit aur safety","Roz ki limit, opt-out aur saved replies number ko safe rakhte hain."]
      ].forEach(function (x) { card(grid, x[0], x[1]); });
      var row = el("div","oc-row"); var out = el("div","oc-list");
      ["qr_scan","meta_api"].forEach(function (m) {
        var b = el("button","oc-btn oc-big" + (m === "qr_scan" ? "" : " ghost"), m === "qr_scan" ? "QR se WhatsApp joro" : "Meta API se joro");
        b.onclick = function () { api("/api/complete/whatsapp/connect",{method:"POST",body:JSON.stringify({method:m})})
          .then(function(d){
            out.innerHTML = "";
            card(out, d.ok ? "WhatsApp " + (d.status || "shuru ho raha hai") : "Abhi connected nahi (backend live baaki hai)", d.message || "");
            if (d.qr) { var img = el("img","oc-qr"); img.src = d.qr; img.alt = "WhatsApp QR code — phone se scan karo"; img.width = 220; out.append(img); }
            if (m === "qr_scan" && d.ok) {
              var poll = el("button","oc-btn ghost","Scan ho gaya? Status check");
              poll.onclick = function(){ api("/api/complete/whatsapp/qr/status").then(function(x){ poll.textContent = "Status: " + (x.status || x.message || "unknown"); }); };
              out.append(poll);
            }
          }); };
        row.append(b);
      });
      var agentBtn = el("button","oc-btn ghost","Agent aur rules save karo");
      agentBtn.onclick = function(){ api("/api/complete/whatsapp/agent",{method:"POST",body:JSON.stringify({agent:{enabled:true},rules:{welcome:{enabled:true}}})})
        .then(function(d){ agentBtn.textContent = d.ok ? "Agent save ho gaya ✓" : "Backend chahiye"; }); };
      row.append(agentBtn);
      row.classList.add("oc-wa-actions");
      box.insertBefore(row, grid); box.insertBefore(out, grid);
      api("/api/complete/whatsapp/status").then(function(d){
        if (d.ok) card(out, "WhatsApp ki halat", "Connection: " + (d.connection ? d.connection.method + " · " + d.connection.status : "connected nahi")
          + " · Meta API tayyar: " + d.metaApi.configured + " · QR service tayyar: " + d.qr.configured
          + (d.pending ? " · Baaki: backend live" : ""));
      });
    },
    connect: function (box) {
      box.innerHTML = "<p class='oc-note'>Sab platforms connect karo. Jahan developer app/review chahiye, wahan saaf likha hai — code ready hai, credentials deploy par lagenge.</p>";
      var grid = el("div","oc-grid"); box.append(grid);
      PLATFORMS.forEach(function(p){ card(grid,p,"Connection ka tareeqa check ho raha hai…"); });
      api("/api/complete/connect/catalog").then(function(d){
        if(!d.ok) return;
        grid.innerHTML="";
        d.platforms.forEach(function(p){
          var c=card(grid,p.platform,(p.status==="ready_to_connect"?"Jorne ke liye tayyar":p.status==="manual_route"?"Manual tareeqa (API nahi hai)":"Developer app ki keys chahiye")
            +" · "+p.auth+(p.appReview!=="none"?" · review lagega: "+p.appReview:"")+(p.note?"\n"+p.note:""));
          var b=el("button","oc-btn oc-big oc-connect-btn",p.status==="manual_route"?"Manual tareeqa dekho":"Account joro");
          b.onclick=function(){ b.textContent=p.env.length?("Deploy par ye keys lagen gi: "+p.env.join(", ")):"Jorne ka flow backend se chalega"; };
          c.append(b);
        });
      });
    },
    comments: function (box) {
      box.innerHTML = "<p class='oc-note'>Har platform ke comments ek jagah — YouTube, Instagram, Facebook, TikTok, X sab. DM ki tarah ek hi Comments feature.</p>";
      var list = el("div","oc-list"); box.append(list);
      api("/api/complete/comments/all").then(function(d){
        if(!d.ok) return empty(list,"Abhi koi account connected nahi",d.message||"Account joro, phir comments yahan ayenge.");
        if(!d.comments.length) return empty(list,"Abhi koi comment nahi","Connected accounts ke naye comments yahan ayenge.");
        list.innerHTML="";
        d.comments.forEach(function(c){
          var cardEl=card(list,c.platform+" · "+(c.from||"Naam nahi"),c.text||"");
          var input=el("input","oc-input"); input.placeholder="Jawab likho…";
          var send=el("button","oc-btn","Jawab bhejo");
          send.onclick=function(){ api("/api/complete/comments/reply",{method:"POST",body:JSON.stringify({platform:c.platform,commentId:c.id,text:input.value})})
            .then(function(r){ send.textContent=r.ok?"Bhej diya ✓":(r.message||"Connected nahi hai"); }); };
          var row=el("div","oc-row"); row.append(input,send); cardEl.append(row);
        });
      });
    },
    competitors: function (box) {
      box.innerHTML = "";
      box.append(el("h3","oc-h","Sab se bare 5 competitors"));
      var top = el("div","oc-top5"); box.append(top);
      box.append(el("h3","oc-h","Sab competitors ka mixed content"));
      var mixed = el("div","oc-grid"); box.append(mixed);
      empty(top,"Pehle account joro","Jorte hi AI competitors bata dega, sab se bare 5 accounts yahan ayenge.");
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
      box.innerHTML = "<p class='oc-note'><b>Plan ki limit:</b> Free plan mein team add nahi hoti · Mid plan mein 2 members · Premium mein jitne chaho.</p>";
      var wrap = el("div","oc-list"); box.append(wrap);
      api("/api/complete/team/roles").then(function (d) {
        if (!d.ok) return empty(wrap,"Team ke roles","Owner, Admin, Editor, Viewer aur Client reviewer. Backend live hote hi members yahan se sambhalo ge.");
        var table = el("table","oc-table");
        table.innerHTML = "<thead><tr><th>Ijazat</th>" + d.roles.map(function(r){return "<th>"+r+"</th>";}).join("") + "</tr></thead>";
        var tb = el("tbody");
        d.permissions.forEach(function (p) {
          var tr = el("tr"); tr.innerHTML = "<td>"+p+"</td>" + d.roles.map(function(r){return "<td>"+(d.matrix[r][p]?"✓":"—")+"</td>";}).join("");
          tb.append(tr);
        });
        table.append(tb); wrap.append(table);
      });
      var row = el("div","oc-row");
      var email = el("input","oc-input"); email.placeholder = "sathi@email.com"; email.type = "email";
      var role = el("select","oc-input");
      role.innerHTML = ["admin","editor","viewer","client"].map(function(r){return "<option>"+r+"</option>";}).join("");
      var invite = el("button","oc-btn","Member bulayo");
      invite.onclick = function () { api("/api/complete/team/invite",{method:"POST",body:JSON.stringify({email:email.value,role:role.value})})
        .then(function(d){ invite.textContent = d.ok ? "Bulawa bhej diya ✓" : (d.message || "Backend chahiye"); }); };
      row.append(email, role, invite); box.append(row);
    },
    approvals: function (box) {
      box.innerHTML = "<p class='oc-note'>Multi-level approval, hard gate. Ordered (Editor → Admin → Client) ya parallel quorum. Approve, changes request ya reject — post tab tak publish nahi hoga jab tak approval complete na ho. Client no-login share link se decide karta hai, edit par approval reset ho jata hai.</p>";
      var grid = el("div","oc-grid"); box.append(grid);
      [["Ek ke baad ek","Ek ke baad ek approver. Bari se pehle koi decide nahi kar sakta."],
       ["Sab ek saath + quorum","Sab ek saath review, maslan 3 mein se 2 approve = pass."],
       ["Tabdeeli mango","Approver comment ke saath wapas bhejta hai, author fix karke dobara bhejta hai."],
       ["Bari kisi aur ko do","Approver apni bari kisi aur ko de sakta hai, audit trail ke saath."],
       ["Client ka share link","Token wala link, 7 din expiry, bina login approve/reject."],
       ["Yaad-dehani aur expiry","24 ghante pending ho to email reminder, 72 ghante par expire."]
      ].forEach(function(x){ card(grid,x[0],x[1]); });
      var row=el("div","oc-row");
      var title=el("input","oc-input"); title.placeholder="Post ka naam";
      var mode=el("select","oc-input"); mode.innerHTML="<option value='ordered'>Ek ke baad ek</option><option value='parallel'>Sab ek saath</option>";
      var btn=el("button","oc-btn","Approval mango");
      var out=el("div","oc-list");
      btn.onclick=function(){ api("/api/complete/approvals",{method:"POST",body:JSON.stringify({post:{id:"draft",title:title.value||"Naam nahi"},mode:mode.value,chain:[{role:"editor"},{role:"admin"},{role:"client"}]})})
        .then(function(d){ out.innerHTML=""; card(out,d.ok?("Approval baaki hai — agli bari: "+d.state.nextApprover):"Backend chahiye",d.ok?("Share token: "+d.approval.shareToken+" · khatam: "+d.state.expiresAt.slice(0,10)):(d.message||"Backend live hote hi approval chalega.")); }); };
      row.append(title,mode,btn); box.append(row,out);
    },
    reports: function (box) {
      box.innerHTML = "";
      var row = el("div","oc-row");
      var email = el("input","oc-input"); email.placeholder = "client@email.com"; email.type = "email";
      var cadence = el("select","oc-input");
      cadence.innerHTML = [["daily","Rozana"],["weekly","Hafta waar"],["monthly","Mahina waar"]].map(function(c){return "<option value='"+c[0]+"'>"+c[1]+"</option>";}).join("");
      var btn = el("button","oc-btn","Report email schedule karo");
      btn.onclick = function () { api("/api/complete/reports/schedule",{method:"POST",body:JSON.stringify({email:email.value,cadence:cadence.value,whiteLabel:true})})
        .then(function(d){ btn.textContent = d.ok ? ("Schedule ho gaya ✓ agli: " + d.schedule.nextRunAt.slice(0,10)) : (d.message || "Backend chahiye"); }); };
      row.append(email, cadence, btn); box.append(row);
      card(box,"Apni branding","Report par tumhara logo aur rang honge. PDF, CSV, Excel aur PowerPoint download bhi milta rahega.");
    },
    email: function (box) {
      box.innerHTML = "<p class='oc-note'>Company email se automated templates signup/sign-in email par jate hain (third-party nahi, company mail server live par connect hoga): post scheduled/published/failed, comment, DM, payment, onboarding, account connected thank-you, team invite, approval, report ready, plan limits, WhatsApp aur security.</p>";
      var list = el("div","oc-list"); box.append(list);
      empty(list,"Email templates load ho rahe hain…","");
      api("/api/complete/email/catalog").then(function(d){
        if(!d.ok) return empty(list,"Email templates backend se load honge",d.message||"Backend live + company email connect honay par send hoga. Templates code mein ready hain.");
        list.innerHTML="";
        var cats={}; d.templates.forEach(function(t){ (cats[t.category]=cats[t.category]||[]).push(t); });
        Object.keys(cats).forEach(function(c){
          card(list,c+(d.lockedOn.includes(c)?" (hamesha on)":""),cats[c].map(function(t){return t.id+" — "+t.subjectExample;}).join("\n"));
        });
        var row=el("div","oc-row");
        var to=el("input","oc-input"); to.placeholder="tumhari sign-in email"; to.type="email";
        var sel=el("select","oc-input"); sel.innerHTML=d.templates.map(function(t){return "<option>"+t.id+"</option>";}).join("");
        var prev=el("button","oc-btn ghost","Pehle dekho");
        var out=el("div","oc-list");
        prev.onclick=function(){ api("/api/complete/email/preview",{method:"POST",body:JSON.stringify({template:sel.value,data:{name:"Asad",platform:"Instagram"}})})
          .then(function(r){ out.innerHTML=""; if(r.ok) card(out,r.subject,r.text); }); };
        var test=el("button","oc-btn","Test email bhejo");
        test.onclick=function(){ api("/api/complete/email/test",{method:"POST",body:JSON.stringify({to:to.value,template:sel.value})})
          .then(function(r){ test.textContent=r.sent?"Bhej diya ✓":(r.message||"Mailer connected nahi hai"); }); };
        row.append(to,sel,prev,test); box.append(row,out);
      });
    },
    ai: function (box) {
      box.innerHTML = "<p class='oc-note'>OmniSocial ki apni AI. Paid key ke baghair chalti hai: abhi local rules, backend live hone par free Ollama model.</p>";
      var input = el("textarea","oc-input"); input.rows = 4; input.placeholder = "Message ya topic likho…";
      var out = el("div","oc-list");
      var row = el("div","oc-row");
      [["fine_tune","Message behtar karo"],["caption","Caption banao"]].forEach(function (x) {
        var b = el("button","oc-btn", x[1]);
        b.onclick = function () {
          api("/api/complete/ai/" + x[0], { method:"POST", body:JSON.stringify({ text:input.value, topic:input.value }) })
            .then(function (d) {
              out.innerHTML = "";
              if (!d.ok) return empty(out,"AI abhi nahi chal rahi", d.message || "AI ke liye backend chahiye.");
              card(out, "Engine: " + d.engine, d.text || (d.options || []).join("\n"));
            });
        };
        row.append(b);
      });
      box.append(input, row, out);
    }
  };

  var panel = null, titleEl = null, bodyEl = null, opener = null;
  function openView(name, fromEl) {
    if (!views[name]) name = "connect";
    if (!panel) mount();
    if (fromEl) opener = fromEl;
    titleEl.textContent = TITLES[name] || "OmniSocial";
    panel.hidden = false;
    views[name](bodyEl);
    var close = panel.querySelector(".oc-close"); if (close) close.focus();
  }
  function mount() {
    if (document.getElementById("oc-root")) { panel = document.querySelector(".oc-panel"); return; }
    var root = el("div"); root.id = "oc-root";
    panel = el("section","oc-panel"); panel.hidden = true;
    panel.setAttribute("aria-label","OmniSocial");
    var head = el("div","oc-head");
    titleEl = el("h2","","OmniSocial");
    var close = el("button","oc-btn ghost oc-close","Band karo");
    close.onclick = function () { panel.hidden = true; if (opener) opener.focus(); };
    head.append(titleEl, close);
    bodyEl = el("div","oc-body");
    panel.append(head, bodyEl);
    root.append(panel);
    document.body.append(root);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && panel && !panel.hidden) close.onclick();
    });
  }
  function bindNav() {
    /* Ek hi nav: host app ke main nav / more-sheet ke buttons. */
    document.querySelectorAll("[data-oc-view]").forEach(function (b) {
      if (b.dataset.ocBound) return; b.dataset.ocBound = "1";
      b.addEventListener("click", function () {
        var dlg = b.closest("dialog"); if (dlg && dlg.open) dlg.close();
        openView(b.getAttribute("data-oc-view"), b);
      });
    });
    document.querySelectorAll("[data-oc-open]").forEach(function (b) {
      if (b.dataset.ocBound) return; b.dataset.ocBound = "1";
      b.addEventListener("click", function () {
        var t = document.getElementById(b.getAttribute("data-oc-open"));
        if (t) { t.open = true; t.scrollIntoView({ block:"start" }); }
      });
    });
  }
  function start() {
    mount(); bindNav();
    if (location.hash === "#complete") openView("connect");
    else if (location.hash.indexOf("#oc-") === 0) openView(location.hash.slice(4));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();

/* ===== Audit fixes 2026-12-19 (chunk C, overlay-only) =====
   Non-destructive DOM enhancements; every change is idempotent and
   reversible (classes/attributes only, nothing deleted). Main-app
   structural fixes are listed in docs/AUDIT-FIXES-2026-12-19.md. */
(function () {
  "use strict";
  var DANGER = /\b(delete|remove|saaf|clear|disconnect|revoke|erase|discard|unpublish|reset)\b/i;
  var DANGER_EXCLUDE = /\b(filter|search|selection|date|password)\b/i;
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
        btn.textContent = open ? "Advanced options chhupao" : "Advanced options dikhao";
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

  /* 7. Panel ek zaban (Roman Urdu) hai — disclosure note ki zaroorat nahi. */

  /* 8. Queue card: sirf 3 controls dikhen — 2 sab se zaroori + "Aur
        options". Baaki controls usi ke andar chale jate hain (delete nahi
        hote, listeners bhi sath move hote hain). */
  function queueCards(root) {
    root.querySelectorAll("#posts > *, #publish-queue > *, #dash-next > *").forEach(function (cardEl) {
      if (cardEl.dataset.ocQueue3) return;
      var controls = Array.prototype.slice.call(
        cardEl.querySelectorAll("button, a[href]")).filter(function (c) {
          return !c.hidden && !c.classList.contains("oc-collapsed") && !c.closest("details, dialog");
        });
      if (controls.length <= 3) { cardEl.dataset.ocQueue3 = "ok-" + controls.length; return; }
      function score(c, i) {
        var t = label(c).toLowerCase(), v = 40 - i;
        if (/publish|post now|schedule|approve|ready|bhejo/.test(t)) v += 100;
        else if (/edit|open|review|check/.test(t)) v += 90;
        else if (/copy|share|duplicate/.test(t)) v += 50;
        if (/delete|remove|discard|saaf/.test(t)) v -= 60;
        return v;
      }
      var ranked = controls.map(function (c, i) { return { c: c, i: i, v: score(c, i) }; })
        .sort(function (a, b) { return b.v - a.v; });
      var keep = ranked.slice(0, 2).map(function (x) { return x.c; });
      var extra = controls.filter(function (c) { return keep.indexOf(c) < 0; });
      var more = document.createElement("div");
      more.className = "oc-more-controls"; more.hidden = true;
      extra.forEach(function (c) { more.append(c); });
      var toggle = document.createElement("button");
      toggle.type = "button"; toggle.className = "ghost small oc-more-toggle";
      toggle.textContent = "Aur options (" + extra.length + ")";
      toggle.setAttribute("aria-expanded", "false");
      toggle.onclick = function () {
        more.hidden = !more.hidden;
        toggle.setAttribute("aria-expanded", String(!more.hidden));
        toggle.textContent = more.hidden ? "Aur options (" + extra.length + ")" : "Options chhupao";
      };
      var host = keep[keep.length - 1].parentNode || cardEl;
      host.append(toggle); cardEl.append(more);
      cardEl.dataset.ocQueue3 = "3-of-" + controls.length;
    });
  }

  /* 9. Analytics auto: section khulte hi live numbers khud refresh.
        Manual entry HTML mein band hai (sirf connected accounts). */
  function analyticsAuto(root) {
    var sec = root.querySelector("#s-analytics");
    if (!sec) return;
    if (sec.classList.contains("active") && !sec.dataset.ocAuto) {
      sec.dataset.ocAuto = "1";
      var btn = sec.querySelector("[data-act='refreshLiveAnalytics']");
      if (btn && !btn.disabled) btn.click();
    } else if (!sec.classList.contains("active")) delete sec.dataset.ocAuto;
  }

  function run() {
    try {
      tagDanger(document); dedupe(document); composerCollapse(document);
      libraryNav(document); settingsNav(document); watchToasts(document); queueCards(document); analyticsAuto(document);
    } catch (e) { /* overlay must never break the main app */ }
  }
  var pending = null;
  function schedule() { clearTimeout(pending); pending = setTimeout(run, 250); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("hashchange", schedule);
})();
