/* OmniSocial forced auto-update (v104).
   Rule (Asad, 2026-12-21): app version and Git version must match.
   - Checks version.json fresh from the network (never cache) on open,
     every 60 seconds, and whenever the app comes back to the front.
   - If Git has a newer version, the whole app is blocked behind an
     "Update available" screen. There is no close button: the only
     way forward is Update now, which clears old caches and reloads.
   - A new service worker taking over also triggers the same gate.
   - Offline / version file unreachable: no block (nothing proven),
     the next successful check decides. */
(function () {
  "use strict";
  var APP_VERSION = "119";
  window.OMNISOCIAL_VERSION = APP_VERSION;
  var gateShown = false;
  var checking = false;

  function showGate(serverVersion) {
    if (gateShown) return;
    gateShown = true;
    document.documentElement.classList.add("omni-update-locked");
    var gate = document.createElement("div");
    gate.id = "omni-update-gate";
    gate.setAttribute("role", "alertdialog");
    gate.setAttribute("aria-modal", "true");
    gate.setAttribute("aria-labelledby", "omni-update-title");
    gate.innerHTML =
      '<div class="omni-update-card">' +
      '<span class="omni-update-badge">Update available</span>' +
      '<h1 id="omni-update-title">A new version of OmniSocial is ready.</h1>' +
      "<p>This is an old version, so it is paused. " +
      "Update now. Your data on this device stays.</p>" +
      '<p class="omni-update-versions">This app: v' + APP_VERSION +
      " &nbsp;&rarr;&nbsp; Latest: " +
      (/^\d+$/.test(serverVersion) ? "v" + serverVersion : "new version") +
      "</p>" +
      '<button type="button" id="omni-update-now">Update now</button>' +
      '<p class="omni-update-note">This screen cannot be closed. ' +
      "OmniSocial only runs on the latest version.</p></div>";
    document.body.appendChild(gate);
    var btn = document.getElementById("omni-update-now");
    btn.focus();
    btn.addEventListener("click", function () {
      btn.disabled = true;
      btn.textContent = "Updating...";
      forceUpdate(serverVersion);
    });
    /* Keyboard cannot escape the gate either. */
    gate.addEventListener("keydown", function (e) {
      if (e.key === "Escape") e.preventDefault();
      if (e.key === "Tab") { e.preventDefault(); btn.focus(); }
    });
  }

  function forceUpdate(targetVersion) {
    /* Clear Cache Storage + unregister service workers + re-fetch versioned
       shell assets using the latest target version (never a stale hardcoded
       revision) with cache:"reload" so HTTP caches refresh before reload. */
    var v = (targetVersion && /^\d+$/.test(String(targetVersion))) ? String(targetVersion) : APP_VERSION;
    var q = "?v=" + v;
    var finished = false;
    var done = function () {
      if (finished) return;
      finished = true;
      var url = new URL(location.href);
      url.searchParams.delete("omni-update-demo");
      url.searchParams.set("omni-updated", Date.now().toString());
      location.replace(url.toString());
    };
    var bust = function (path) {
      return fetch(path, { cache: "reload" })
        .then(function (res) { return res && res.ok ? res.text() : null; })
        .catch(function () { return null; });
    };
    var jobs = [];
    if ("caches" in window) {
      jobs.push(caches.keys().then(function (keys) {
        return Promise.all(keys
          .filter(function (k) { return k.indexOf("omnisocial-") === 0; })
          .map(function (k) { return caches.delete(k); }));
      }).catch(function () {}));
    }
    if ("serviceWorker" in navigator) {
      jobs.push(navigator.serviceWorker.getRegistrations()
        .then(function (regs) {
          return Promise.all(regs.map(function (reg) {
            return reg.unregister().catch(function () { return false; });
          }));
        })
        .catch(function () {}));
    }
    Promise.all(jobs)
      .then(function () {
        var stamp = Date.now();
        return Promise.all([
          bust("index.html?omni-bust=" + stamp),
          bust("sw.js?omni-bust=" + stamp),
          bust("version.json?check=" + stamp),
          bust("update-check.js" + q),
          bust("update-check.css" + q),
          bust("app.js" + q),
          bust("strips.js" + q),
          bust("ads-mcp.js" + q),
          bust("app.css" + q),
          bust("design-tokens.css" + q),
          bust("preview.css" + q),
          bust("modules.css" + q),
          bust("workspaces.js" + q),
          bust("workspaces.css" + q),
          bust("theme.js" + q),
          bust("demo-data.js" + q),
          bust("post-parts.js" + q),
          bust("reply-ai.js" + q),
          bust("assistant-answers.js" + q),
          bust("comment-dm.js" + q),
          bust("team-approval.js" + q),
          bust("delivery-check.js" + q),
          bust("outreach-stops.js" + q),
          bust("comment-dm-inbox.js" + q),
          bust("omni-media.js" + q),
          bust("funnel-templates.js" + q),
          bust("motion.js" + q),
          bust("sidebar.js" + q),
          bust("sidebar.css" + q),
          bust("alive.js" + q),
          bust("settings-tabs.js" + q),
          bust("sync-records.js" + q),
          bust("comment-dm.css" + q),
          bust("team-approval.css" + q),
          bust("omni-media.css" + q),
          bust("settings-tabs.css" + q),
          bust("motion.css" + q),
          bust("premium.css" + q),
          bust("walkthrough-2026-12-21.css" + q),
          bust("walkthrough-2026-12-21.js" + q),
          bust("whatsapp-inbox.js" + q),
          bust("contacts-crm.js" + q),
          bust("qr.js" + q),
          bust("links.js" + q),
          bust("links.css" + q),
          bust("feeds.js" + q),
          bust("campaigns-ai.js" + q),
          bust("ad-accounts.js" + q), bust("ad-extras.js" + q), bust("analytics-more.js" + q), bust("ad-extras.css" + q), bust("team.js" + q), bust("mail-settings.js" + q),
          bust("vendor/gsap.min.js" + q),
          bust("funnel-flow.css" + q),
          bust("funnel-flow.js" + q),
          bust("page-extras.css" + q),
          bust("page-extras.js" + q),
          bust("sites-funnels.js" + q),
          bust("brand.js" + q),
          bust("reviews.js" + q),
          bust("brand.css" + q),
          bust("client-approval.js" + q), bust("client-approval.css" + q), bust("topics.js" + q), bust("topics.css" + q), bust("auth.js" + q), bust("auth.css" + q),
          bust("meta-inbox.js" + q),
          bust("yt-comments.js" + q),
          bust("listening.js" + q)
        ]);
      })
      .then(done, done);
    setTimeout(done, 8000); /* never leave the user stuck on Updating */
  }

  function checkVersion() {
    if (gateShown || checking || !navigator.onLine) return;
    checking = true;
    fetch("version.json?check=" + Date.now(), { cache: "no-store" })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        checking = false;
        if (!data || !data.version) return;
        if (String(data.version) !== APP_VERSION) {
          showGate(String(data.version));
        }
      })
      .catch(function () { checking = false; });
  }

  /* Demo/proof hook: ?omni-update-demo=1 shows the gate on demand. */
  if (/[?&]omni-update-demo=1/.test(location.search)) {
    var demoTarget = String((Number(APP_VERSION) || 105) + 1);
    if (document.body) showGate(demoTarget);
    else document.addEventListener("DOMContentLoaded", function () { showGate(demoTarget); });
    return;
  }

  checkVersion();
  setInterval(checkVersion, 60000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) checkVersion();
  });
  window.addEventListener("focus", checkVersion);
  window.addEventListener("online", checkVersion);

  /* Service worker: check for a new worker on open + every minute.
     When a new worker takes control of an already-controlled page,
     that means a new version was deployed: gate immediately. */
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (hadController) showGate("new");
    });
    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (!reg) return;
      reg.update().catch(function () {});
      setInterval(function () { reg.update().catch(function () {}); }, 60000);
    }).catch(function () {});
  }
})();
