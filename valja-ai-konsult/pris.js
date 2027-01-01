(() => {
  const box = document.getElementById("offertkalkyl");
  const fields = [...box.querySelectorAll("input")];
  const [totalA, totalB] = box.querySelectorAll("output");
  const summary = box.querySelector('[role="status"]');
  const kr = value => value.toLocaleString("sv-SE") + " kr";

  function update() {
    const [fixed, monthlyA, rate, hours, monthlyB] = fields.map(field =>
      field.validity.valid ? field.valueAsNumber : null);
    const a = fixed !== null && monthlyA !== null ? fixed + 12 * monthlyA : null;
    const b = rate !== null && hours !== null && monthlyB !== null ? rate * hours + 12 * monthlyB : null;
    totalA.textContent = a === null ? "" : "Första året med A · " + kr(a);
    totalB.textContent = b === null ? "" : "Första året med B · " + kr(b);
    if (a === null || b === null) {
      summary.textContent = fields.some(field => !field.validity.valid && !field.validity.valueMissing)
        ? "Kontrollera markerade belopp. Ange hela kronor, ett positivt timpris och timmar i steg om en halvtimme."
        : "Fyll i båda offerterna för att jämföra kostnaden.";
      return;
    }
    const winner = a < b ? "A" : "B";
    summary.textContent = a === b ? "Offerterna kostar lika mycket första året."
      : "Offert " + winner + " är " + kr(Math.abs(a - b)) + " billigare första året.";
  }
  box.addEventListener("input", update);
  box.querySelector("button").addEventListener("click", () => {
    fields.forEach(field => { field.value = ""; });
    update();
    fields[0].focus();
  });
  box.hidden = false;
  update();
})();
