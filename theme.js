/* Theme pehle paint se pehle lagao, taake page jhalak na maray.
   Sirf light/dark chalta hai, localStorage mein kuch aur ho to ignore. */
try {
  var th = localStorage.getItem("sm-theme");
  if (th === "light" || th === "dark") document.documentElement.dataset.theme = th;
} catch (e) {}
document.documentElement.classList.add("js");
