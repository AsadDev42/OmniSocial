/* Theme pehle paint se pehle lagao, taake page jhalak na maray.
   Sirf light/dark chalta hai, localStorage mein kuch aur ho to ignore. */
try {
  var th = localStorage.getItem("sm-theme");
  if (th === "light" || th === "dark") document.documentElement.dataset.theme = th;
} catch (e) {}
/* Cycle 26 (690): browser chrome bhi theme ke saath hai.
   Help/privacy/terms par light theme mein bhi dark patti ati thi. */
try {
  var metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content",
    document.documentElement.dataset.theme === "light" ? "#f7f7f5" : "#141415");
} catch (e) {}
document.documentElement.classList.add("js");
