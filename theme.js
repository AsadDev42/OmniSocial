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
