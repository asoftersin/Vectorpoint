// Visar lediga tider i kortet på sidan. Utan JavaScript, eller om kalendern inte svarar,
// finns den vanliga länken till cal.com kvar.
(() => {
  const card = document.getElementById("boka");
  const status = document.getElementById("bokaStatus");
  const NS = "vpws";
  let started = false;

  const fail = () => {
    if (card.classList.contains("is-ready")) return;
    card.classList.remove("is-loading");
    status.textContent = "Kalendern kunde inte visas här. Öppna den i en ny flik i stället.";
  };

  const start = () => {
    if (started) return;
    started = true;
    card.classList.add("is-loading");
    status.textContent = "Hämtar lediga tider…";

    // Cal.com:s laddare, samma som på startsidan: köar anrop tills embed.js har laddats.
    const Cal = window.Cal = function () { Cal.q.push(arguments); };
    const api = function () { api.q.push(arguments); };
    api.q = [];
    Cal.q = [];
    Cal.ns = { [NS]: api };
    Cal.loaded = true;
    api("init", NS, { origin: "https://cal.com" });
    Cal("initNamespace", NS);
    const script = document.createElement("script");
    script.src = "https://app.cal.com/embed/embed.js";
    script.onerror = fail;
    document.head.appendChild(script);

    api("ui", { theme: "light", hideEventTypeDetails: true, layout: "month_view", cssVarsPerTheme: { light: { "cal-brand": "#15171a" } } });
    api("on", { action: "linkReady", callback: () => { card.classList.remove("is-loading"); card.classList.add("is-ready"); } });
    api("on", { action: "linkFailed", callback: fail });
    let booked = false;
    const done = () => {
      if (booked) return;
      booked = true;
      if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: "bokning-klar", title: "Bokning klar", event: true });
    };
    api("on", { action: "bookingSuccessful", callback: done });
    api("on", { action: "bookingSuccessfulV2", callback: done });
    // Rubriken är obligatorisk i bokningen, så den fylls i åt besökaren.
    api("inline", { elementOrSelector: "#bokaKalender", calLink: "johan-studt/15min", config: { layout: "month_view", theme: "light", title: "AI-workshop på en halvdag" } });
    setTimeout(fail, 12000);
  };

  // Kalendern hämtas från Cal.com först när besökaren ber om den, precis som på startsidan.
  document.getElementById("bokaVisa").addEventListener("click", (event) => {
    if (started || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    start();
  });
  document.querySelectorAll('a[href="#boka"]').forEach((link) => link.addEventListener("click", start));

  if (!("IntersectionObserver" in window)) return;
  // Mobilens bokningsrad göms när kalendern eller första knappen redan syns.
  const bar = document.getElementById("bokaRad");
  const jump = document.getElementById("bokaHopp");
  const seen = new Set();
  const watch = new IntersectionObserver((entries) => {
    entries.forEach((x) => (x.isIntersecting ? seen.add(x.target) : seen.delete(x.target)));
    bar.toggleAttribute("data-off", seen.size > 0);
  });
  watch.observe(card);
  watch.observe(jump);
})();
