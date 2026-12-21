/* OmniSocial forced auto-update (v102).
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
  var APP_VERSION = "102";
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
      "<p>Your app is on an old version, so it is paused here. " +
      "Update now to keep working. Your data on this device stays as it is.</p>" +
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
      forceUpdate();
    });
    /* Keyboard cannot escape the gate either. */
    gate.addEventListener("keydown", function (e) {
      if (e.key === "Escape") e.preventDefault();
      if (e.key === "Tab") { e.preventDefault(); btn.focus(); }
    });
  }

  function forceUpdate() {
    /* v101 fix (Asad, 2026-12-21: "update par click karta hun, update
       nahi ho raha"): the old flow only cleared Cache Storage and
       called reg.update(), then reloaded. GitHub Pages serves files
       with an HTTP cache lifetime, and every asset URL was
       unversioned, so the reload (and the service worker update
       check) quietly got the OLD update-check.js back from HTTP
       cache and the gate came straight back. Now: unregister every
       service worker, delete our caches, re-fetch the shell files
       with cache:"reload" to bust + refresh the HTTP cache, and
       only then reload on a cache-busting URL. */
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
        return Promise.all([
          bust("index.html?omni-bust=" + Date.now()),
          bust("update-check.js?v=101"),
          bust("update-check.css?v=101"),
          bust("sw.js?omni-bust=" + Date.now()),
          bust("app.js?v=101"),
          bust("app.css?v=101"),
          bust("version.json?check=" + Date.now())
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
    if (document.body) showGate("101");
    else document.addEventListener("DOMContentLoaded", function () { showGate("101"); });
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
