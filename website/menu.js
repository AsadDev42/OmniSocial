/* The menu of the public website: one part open at a time. A click beside it, Escape or leaving it with Tab closes it.
   Without this script the menus still open and close, they are <details>. */
(function () {
  "use strict";
  var head = document.querySelector(".sh");
  if (!head) return;
  var menus = [].slice.call(head.querySelectorAll("details"));
  function close(but) { menus.forEach(function (m) { if (m !== but) m.open = false; }); }
  menus.forEach(function (m) { m.addEventListener("toggle", function () { if (m.open) close(m); }); });
  document.addEventListener("click", function (e) { if (!e.target.closest(".sh details") || e.target.closest(".sh-panel a")) close(); });
  document.addEventListener("keydown", function (e) {
    var open = menus.filter(function (m) { return m.open; })[0];
    if (e.key === "Escape" && open) { open.open = false; open.querySelector("summary").focus(); }
  });
  head.addEventListener("focusout", function (e) { if (e.relatedTarget && !e.relatedTarget.closest(".sh details[open]")) close(); });
})();
