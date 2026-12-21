/* Apply the new white default before paint, even with blocked storage.
   Keep legacy preferences available for backup. Only deliberate choices
   made since the redesign opt this browser into the dark palette. */
document.documentElement.dataset.theme = "light";
try {
  if (localStorage.getItem("sm-theme-version") === "2" && localStorage.getItem("sm-theme") === "dark")
    document.documentElement.dataset.theme = "dark";
} catch {}
function saveOmniTheme(theme) {
  localStorage.setItem("sm-theme", theme);
  localStorage.setItem("sm-theme-version", "2");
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
