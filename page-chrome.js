// Theme toggle for help, privacy, terms and 404.
// theme.js (loaded in <head>) applies the saved theme before paint;
// this wires the button once it exists.
(function () {
  var btn = document.getElementById("theme-toggle");
  if (!btn) return;
  function paint() {
    var light = document.documentElement.dataset.theme === "light";
    btn.textContent = light ? "Dark theme" : "Light theme";
    btn.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", light ? "#ffffff" : "#141415");
  }
  btn.addEventListener("click", function () {
    var next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try { saveOmniTheme(next); } catch (e) {}
    paint();
  });
  paint();
})();
