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

// Kopierar eller skriver ut tabellen med plats för tre offerter.
(() => {
  const table = document.getElementById("offerttabell");
  const copy = document.getElementById("kopieraTabell");
  const print = document.getElementById("skrivTabell");
  const status = copy.closest(".kopiera").querySelector('[role="status"]');
  const rows = [...table.rows].map(row => [...row.cells].map(cell => cell.textContent.trim()));
  const say = text => { status.textContent = ""; setTimeout(() => { status.textContent = text; status.scrollIntoView({block: "nearest"}); }, 50); };

  copy.addEventListener("click", async () => {
    const plain = rows.map(row => row.join("\t")).join("\n");
    const html = '<table border="1">' + rows.map((row, i) => "<tr>" + row.map((text, j) => i ? `<td>${text}</td>` : `<th${j > 1 ? ' width="18%"' : ''}>${text}</th>`).join("") + "</tr>").join("") + "</table>";
    try {
      if (window.ClipboardItem && navigator.clipboard.write) await navigator.clipboard.write([new ClipboardItem({
        "text/plain": new Blob([plain], {type: "text/plain"}), "text/html": new Blob([html], {type: "text/html"})})]);
      else await navigator.clipboard.writeText(plain);
      say("Kopierat. Klistra in tabellen i Excel eller Word.");
    } catch { say("Det gick inte att kopiera. Skriv ut tabellen i stället."); }
  });
  print.addEventListener("click", () => {
    document.documentElement.classList.add("skriv-tabell");
    window.print();
  });
  addEventListener("afterprint", () => document.documentElement.classList.remove("skriv-tabell"));
  copy.hidden = print.hidden = false;
})();
