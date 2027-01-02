(() => {
  const box = document.getElementById("agentkalkyl");
  const fields = box.querySelector(".inputs");
  const inputs = [...fields.querySelectorAll("input")];
  const status = box.querySelector('[role="status"]');
  const out = (name) => box.querySelector(`[data-ut="${name}"]`);
  const nr = (value) => Math.round(value).toLocaleString("sv-SE");
  const kr = (value) => nr(value) + "\u00a0kr";
  const model = 0.112;

  function calculate() {
    const [cases, minutes, hour, running, build] = inputs.map((input) => input.valueAsNumber);
    const hours = cases * minutes / 60;
    const cost = running + cases * model;
    const left = hours * hour - cost;
    const months = Math.ceil(build / left);
    out("tid").textContent = `${nr(hours)} ${Math.round(hours) === 1 ? "timme" : "timmar"} i månaden, värda ${kr(hours * hour)}`;
    out("kostnad").textContent = kr(cost) + " i månaden";
    out("kvar").textContent = left > 0 ? kr(left) : "Inget. Den sparade tiden täcker inte kostnaden.";
    out("bygge").textContent = kr(build);
    out("manader").firstElementChild.textContent = left <= 0 ? "inte med de här siffrorna" : months > 60 ? "efter mer än fem år" : months === 0 ? "direkt" : `efter ${months} ${months === 1 ? "månad" : "månader"}`;
  }
  // Felet visas när man lämnar rutan. Det senaste resultatet står kvar tills alla rutor stämmer.
  function report() {
    const wrong = inputs.filter((input) => !input.validity.valid);
    for (const input of inputs) input.setAttribute("aria-invalid", String(wrong.includes(input)));
    status.textContent = wrong.length ? wrong.map((input) => input.dataset.fel).join(" ") + " Resultatet gäller era förra siffror." : "";
  }
  fields.addEventListener("input", () => {
    if (!inputs.every((input) => input.validity.valid)) return;
    calculate();
    report();
  });
  fields.addEventListener("change", report);
  fields.hidden = false;
  calculate();
})();
