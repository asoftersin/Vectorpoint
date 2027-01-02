(() => {
  const box = document.getElementById("kostnadskalkyl");
  const inputs = box.querySelector(".inputs");
  const [people, hour] = inputs.querySelectorAll("input");
  const count = box.querySelector("[data-antal]");
  const status = box.querySelector('[role="status"]');
  const rows = [...box.querySelectorAll("tr[data-pris]")];
  const kr = (value) => Math.round(value).toLocaleString("sv-SE") + "\u00a0kr";

  function update() {
    const validPeople = people.validity.valid;
    const validHour = hour.validity.valid;
    const n = people.valueAsNumber;
    status.textContent = [
      validPeople ? "" : "Ange 1 till 5\u00a0000 personer i hela tal.",
      validHour ? "" : "Ange en timkostnad på 1 till 10\u00a0000 kronor.",
    ].join(" ").trim();
    count.textContent = !validPeople ? "hela gruppen" : n.toLocaleString("sv-SE") + (n === 1 ? " person" : " personer");
    for (const row of rows) {
      const [, month, year, time] = row.cells;
      const price = Number(row.dataset.pris);
      const max = Number(row.dataset.max || Infinity);
      const min = Number(row.dataset.min);
      const fits = validPeople && n >= min && n <= max;
      month.textContent = fits ? kr(price * n) : !validPeople ? "–" : n < min ? `Säljs till minst ${min} personer` : `Säljs till högst ${max} personer`;
      year.textContent = fits ? kr(price * n * 12) : "–";
      time.textContent = fits && validHour ? Math.ceil(price / hour.valueAsNumber * 60 - 1e-9) + "\u00a0min" : "–";
    }
  }
  inputs.addEventListener("input", update);
  inputs.hidden = false;
  update();
})();
