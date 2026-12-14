(() => {
  const panel = document.querySelector('#jamfor');
  const rows = [...panel.querySelectorAll('fieldset')];
  const format = new Intl.NumberFormat('sv-SE', {maximumFractionDigits: 2});
  const result = panel.querySelector('[role=status]');
  function update() {
    let invalid = false;
    const values = rows.map(row => {
      const fields = [...row.querySelectorAll('input')];
      const out = row.querySelector('output');
      if (fields.some(field => !field.validity.valid || field.value === '')) {
        invalid = true;
        out.textContent = 'Fyll i giltiga värden';
        return 0;
      }
      const [volume, before, review, extra] = fields.map(field => field.valueAsNumber);
      const minutes = volume * (before - review) - extra;
      out.textContent = format.format(minutes / 60) + ' tim/mån';
      return minutes;
    });
    const best = Math.max(...values);
    if (invalid) {
      result.textContent = 'Ange noll eller ett positivt tal i varje fält. Antalet tillfällen ska vara ett heltal.';
    } else if (best <= 0) {
      result.textContent = 'Inget alternativ frigör tid med de här värdena. Granska efterarbetet innan ni väljer en pilot.';
    } else if (values.filter(value => value === best).length > 1) {
      result.textContent = 'Flera alternativ frigör lika mycket tid. Välj det där ni lättast kan kontrollera svaret.';
    } else {
      const name = rows[values.indexOf(best)].querySelector('legend').textContent;
      result.textContent = name + ' frigör mest tid i kalkylen. Kontrollera kostnader, datatillgång och risk innan ni går vidare.';
    }
  }
  panel.addEventListener('input',update);
  panel.querySelector('button').addEventListener('click', () => {
    panel.querySelectorAll('input').forEach(el => { el.value = el.defaultValue; });
    update();
  });
  update();
  panel.hidden = false;
})();
