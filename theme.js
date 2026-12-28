/* Apply the new white default before paint, even with blocked storage.
   Keep legacy preferences available for backup. Only deliberate choices
   made since the redesign opt this browser into the dark palette. */
document.documentElement.dataset.theme = "light";
try {
  if (localStorage.getItem("sm-theme-version") === "2" && localStorage.getItem("sm-theme") === "dark")
    document.documentElement.dataset.theme = "dark";
} catch {}
/* Side bar folded to icons: the choice of the person, or a tablet without one (sidebar.js does the rest) */
try {
  var side = localStorage.getItem("sm-sidebar");
  if (side ? side === "compact" : matchMedia("(max-width:1000px)").matches) document.documentElement.dataset.sidebar = "compact";
} catch {}
/* "Less movement" from Settings, before anything is drawn. settings-tabs.js takes over once it has loaded. */
try {
  const read = k => JSON.parse(localStorage.getItem(k) || "{}").look, look = read("sm-me") || read("sm-prefs") || {};
  const how = /^(?:less|off)$/.test(look.motion) ? look.motion : look.calm && look.motion !== "full" ? "less" : "";
  if (how) document.documentElement.dataset.motion = how;
} catch {}
/* Watch every save. When one fails, app.js shows a notice (event "omni-storage"), whichever file tried to save.
   state: "" = fine, "blocked" = this browser allows no storage, "full" = the last change did not fit. */
(function () {
  var box = null, failed = {}, tried = false;
  var S = window.Storage && window.Storage.prototype, set = S && S.setItem;
  var api = window.OmniStorage = { state: "", lost: function () { return api.state === "full" || (api.state === "blocked" && tried); } };
  function tell(state) {
    if (api.state === state) return;
    api.state = state;
    window.dispatchEvent(new CustomEvent("omni-storage", { detail: state }));
  }
  try {
    box = window.localStorage;
    box.setItem("sm-probe", "1");
    box.removeItem("sm-probe");
  } catch (e) {
    var some = 0; try { some = box ? box.length : 0; } catch (x) {}
    if (some) failed["sm-probe"] = 1;
    tell(some ? "full" : "blocked");
  }
  if (!set) return;
  if (api.state === "blocked") document.addEventListener("input", function () { tried = true; }, true);
  S.setItem = function (key, value) {
    /* With workspaces the page gets a view of the storage and the save itself arrives here on the real one.
       A key such as "omni-ws-list" is the workspace menu's own and has its own message. */
    var ws = window.OmniWorkspaces, mine = this === box || !!(ws && ws.isLocal(this) && !/^omni-ws-/.test(key)), name = String(key).replace(/-tmp$/, "");
    try { set.call(this, key, value); }
    catch (e) {
      if (mine && api.state !== "blocked") { failed[name] = 1; tell("full"); }
      throw e;
    }
    /* Clear only when what failed is saved after all; a small save that fits proves nothing */
    if (mine && api.state === "full" && (failed[name] || failed["sm-probe"])) {
      delete failed[name]; delete failed["sm-probe"];
      if (!Object.keys(failed).length) tell("");
    }
  };
})();
function saveOmniTheme(theme) {
  try {
    localStorage.setItem("sm-theme", theme);
    localStorage.setItem("sm-theme-version", "2");
  } catch { return; } /* storage is blocked or full: the theme holds until the page is closed */
  if (typeof window.recordBackupBaseline === "function") window.recordBackupBaseline("sm-theme", theme);
}
/* Cycle 26 (690): keep browser chrome in sync on every route. */
const omniThemeMeta = document.querySelector('meta[name="theme-color"]');
if (omniThemeMeta) omniThemeMeta.content = document.documentElement.dataset.theme === "light" ? "#ffffff" : "#141415";
document.documentElement.classList.add("js");

/* Phone par desktop-site viewport (980px) aa jaye to 760px wala mobile
   breakpoint lagta hi nahi aur sidebar wala desktop layout dikhta hai
   (Asad screenshot 2026-12-21). Portrait touch phone pehchano, phone-shell
   class lagao (CSS mobile layout force karti hai) aur zoom se effective
   width ~400px rakho taake text parha jaye. Desktop/laptop par kuch nahi. */
(function () {
  function phoneShell() {
    try {
      var w = window.innerWidth, h = window.innerHeight;
      var touch = (navigator.maxTouchPoints || 0) > 0 &&
        window.matchMedia("(pointer: coarse)").matches;
      var phone = touch && w > 760 && w <= 1280 && h / w > 1.45;
      var root = document.documentElement;
      root.classList.toggle("phone-shell", phone);
      root.style.zoom = phone ? String(w / 400) : "";
      root.style.setProperty("--phone-zoom", phone ? String(w / 400) : "1");
    } catch (e) {}
  }
  phoneShell();
  var t;
  window.addEventListener("resize", function () {
    clearTimeout(t); t = setTimeout(phoneShell, 150);
  });
  window.addEventListener("orientationchange", function () {
    setTimeout(phoneShell, 250);
  });
})();
