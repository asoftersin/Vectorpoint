// Spelar filmerna på sidan. Utan skript, och vid Ctrl- eller Cmd-klick, går länken till YouTube.
(function () {
  if (typeof HTMLDialogElement !== "function") return;
  var ruta;
  var skapa = function (namn, klass, text) {
    var el = document.createElement(namn);
    if (klass) el.className = klass;
    if (text) el.textContent = text;
    return el;
  };
  var knapp = function (klass, text, href, klick) {
    var a = skapa("a", klass, text);
    a.href = href;
    a.dataset.goatcounterClick = klick;
    if (!href.startsWith("/")) { a.target = "_blank"; a.rel = "noreferrer"; }
    return a;
  };
  var bygg = function () {
    ruta = skapa("dialog", "filmruta");
    ruta.setAttribute("aria-labelledby", "filmrutaTitel");
    document.body.append(ruta);
    // Filmen tas bort när rutan stängs, annars fortsätter ljudet.
    ruta.addEventListener("close", function () { ruta.replaceChildren(); });
    ruta.addEventListener("click", function (event) {
      if (event.target === ruta || event.target.closest(".filmruta__stang, a[href^='https://cal.com/']")) ruta.close();
    });
  };
  var spela = function (lank) {
    if (!ruta) bygg();
    var film = lank.closest(".film");
    var id = lank.dataset.film;
    var titel = film.querySelector(".film__titel").textContent;
    var slug = lank.dataset.goatcounterClick;

    var stang = skapa("button", "filmruta__stang");
    stang.type = "button";
    stang.setAttribute("aria-label", "Stäng filmen");
    stang.innerHTML = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

    var spelare = skapa("div", "filmruta__film");
    var iframe = skapa("iframe");
    iframe.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&playsinline=1&hl=sv";
    iframe.title = "Film: " + titel;
    iframe.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
    iframe.allowFullscreen = true;
    spelare.append(iframe);

    var text = skapa("div", "filmruta__text");
    var rubrik = skapa("h2", "", titel);
    rubrik.id = "filmrutaTitel";
    var knappar = skapa("div", "filmruta__knappar");
    knappar.append(knapp("btn btn--primary", "Boka 15 min", "https://cal.com/johan-studt/15min?title=" + encodeURIComponent("Samtal om filmen: " + titel), "film-boka"));
    var mer = film.querySelector(".film__mer");
    if (mer) knappar.append(knapp("btn btn--ghost", mer.firstChild.textContent, mer.getAttribute("href"), slug + "-mer"));
    // Vägen till halvdagen, om filmens egen knapp inte redan går till en utbildning.
    var jobb = skapa("p", "filmruta__jobb", "Vill ni lära er det här? ");
    jobb.append(knapp("", "Se halvdagen", "/ai-workshop/", "film-halvdag"), skapa("span", "", " för upp till 12 personer, 16\u00a0500\u00a0kr exkl. moms."));
    var kalla = skapa("p", "filmruta__kalla");
    kalla.append(knapp("", "Öppna på YouTube", lank.href, slug + "-youtube"), " · ", knapp("", "Följ på Instagram", "https://www.instagram.com/johanstudt/", "film-folj-ig"));
    text.append(rubrik, skapa("p", "", film.querySelector(".film__text").textContent), knappar);
    if (!mer || !/utbildning|prototyp/.test(mer.getAttribute("href"))) text.append(jobb);
    text.append(kalla);

    var inne = skapa("div", "filmruta__in");
    inne.append(spelare, text);
    ruta.replaceChildren(stang, inne);
    ruta.showModal();
    ruta.scrollTop = 0;
  };
  document.addEventListener("click", function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var lank = event.target.closest("a[data-film]");
    if (!lank) return;
    event.preventDefault();
    spela(lank);
  });
})();
