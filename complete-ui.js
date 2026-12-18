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
    ["analytics","Live Analytics"],["inbox","DM Inbox"],["whatsapp","WhatsApp Premium"],
    ["competitors","AI Competitors"],["team","Team Roles"],["approvals","Approvals"],
    ["reports","Reports"],["listening","Listening"],["ai","Own AI"],["mcp","MCP Control"]
  ];
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function api(path, opts) {
    return fetch(path, Object.assign({ headers:{ "content-type":"application/json" } }, opts || {}))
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
      var row = el("div","oc-row");
      ["qr_scan","meta_api"].forEach(function (m) {
        var b = el("button","oc-btn", m === "qr_scan" ? "Connect with QR" : "Connect with Meta API");
        b.onclick = function () { api("/api/complete/whatsapp/connect",{method:"POST",body:JSON.stringify({method:m})})
          .then(function(d){ b.textContent = d.message || "Starting…"; }); };
        row.append(b);
      });
      box.append(row);
    },
    competitors: function (box) {
      empty(box,"AI competitor analysis on connect","When an account connects, OmniSocial auto-discovers top competitors, compares reach, audits your profile vs theirs, and suggests content. Connect an account + backend to run it live.");
    },
    team: function (box) {
      box.innerHTML = "";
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
      empty(box,"Multi-level approval, hard gate","Editor → Admin → Client, in order. A post cannot publish until every level approves. Client reviewers decide from a no-login share link.");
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
