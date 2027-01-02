(() => {
  const box = document.querySelector("#projektval");
  const rows = [...box.querySelectorAll("fieldset")];
  const result = box.querySelector("[role=status]");
  const format = new Intl.NumberFormat("sv-SE", {maximumFractionDigits: 1});
  function compare() {
    const ready = [];
    let invalid = false;
    for (const row of rows) {
      const field = row.querySelector("input");
      const state = row.querySelector("select");
      const hours = field.valueAsNumber;
      const name = row.querySelector("legend").textContent;
      const out = row.querySelector("output");
      if (!field.validity.valid) {
        invalid = true;
        out.textContent = "Ange timmar med högst en decimal.";
      } else if (state.value !== "ready") {
        out.textContent = state.selectedOptions[0].dataset.next;
      } else if (hours <= 0) {
        out.textContent = "Ingen tidsvinst. Pröva om det finns ett annat mätbart mål.";
      } else {
        ready.push({name, hours, out});
        out.textContent = "Möjligt att testa.";
      }
    }
    const best = Math.max(...ready.map(item => item.hours));
    const top = ready.filter(item => item.hours === best);
    if (!invalid && top.length === 1) top[0].out.textContent = "Möjligt att testa. Sparar mest tid just nu.";
    if (invalid) result.textContent = "Kontrollera timvärdena för att jämföra projekten.";
    else if (!top.length) result.textContent = "Avvakta med att bygga. Inget alternativ är redo med positiv tidsvinst.";
    else if (top.length > 1) result.textContent = top.map(item => item.name).join(" och ") + " ger lika stor tidsvinst. Välj det försök där ett fel är lättast att upptäcka och rätta.";
    else result.textContent = "Testa först: " + top[0].name.toLowerCase() + ". Uppskattad tidsvinst efter granskning är " + format.format(best) + (best === 1 ? " timme" : " timmar") + " per månad.";
  }
  box.addEventListener("input", compare);
  box.querySelector("button").addEventListener("click", () => {
    for (const row of rows) {
      const field = row.querySelector("input");
      field.value = field.defaultValue;
      row.querySelector("select").selectedIndex = 0;
    }
    compare();
  });
  compare();
  box.hidden = false;
})();
