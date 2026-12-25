/* Films of the app and the moving rows of platforms. They run by themselves while they are on screen
   and stay still for people who asked their device for less movement. */
(function () {
  "use strict";
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function watch(el, tell) {
    if (still) return;
    if (!("IntersectionObserver" in window)) return tell(true);
    new IntersectionObserver(function (e) { tell(e[e.length - 1].isIntersecting); }, { threshold: 0.15 }).observe(el);
  }
  document.querySelectorAll("video.film").forEach(function (film) {
    watch(film, function (seen) {
      if (!seen) return film.pause();
      var p = film.play(); if (p) p.catch(function () {});
    });
  });
  document.querySelectorAll(".hm-rows").forEach(function (wall) {
    /* copies behind each row keep the widest screens full while it runs round; readers hear the list once */
    wall.querySelectorAll("ul").forEach(function (ul) {
      for (var i = 0; i < 4; i++) { var copy = ul.cloneNode(true); copy.setAttribute("aria-hidden", "true"); ul.parentNode.appendChild(copy); }
    });
    wall.classList.add("is-ready");
    watch(wall, function (seen) { wall.classList.toggle("is-moving", seen); });
  });
  document.querySelectorAll(".end-cal").forEach(function (cal) {
    if (still) return;
    cal.classList.add("is-empty");
    watch(cal, function (seen) { if (seen) cal.classList.remove("is-empty"); });
  });
})();
