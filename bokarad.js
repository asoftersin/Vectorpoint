// Visar bokningsraden i mobilen när ingen annan bokningsknapp syns på skärmen.
(function () {
  var rad = document.querySelector(".bokarad");
  if (!rad || !("IntersectionObserver" in window)) return;
  var syns = new Set();
  var vakt = new IntersectionObserver(function (poster) {
    poster.forEach(function (post) { post.isIntersecting ? syns.add(post.target) : syns.delete(post.target); });
    rad.hidden = false;
    rad.toggleAttribute("data-dold", syns.size > 0);
  });
  document.querySelectorAll('main a[href*="cal.com"]').forEach(function (lank) { vakt.observe(lank); });
})();
