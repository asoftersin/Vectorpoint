// Gör avtalspriserna ändringsbara och räknar om avvikelserna. Utan JavaScript visas det färdiga exemplet.
(() => {
  const prov = document.querySelector('#prov');
  const rader = [...prov.querySelectorAll('tbody tr')];
  const summa = prov.querySelector('.prov__summa');
  const kr = tal => new Intl.NumberFormat('sv-SE', {maximumFractionDigits: 2}).format(tal) + '\u00a0kr';
  const total = rader.reduce((s, r) => s + (r.dataset.belopp ? Number(r.dataset.belopp) : r.dataset.antal * r.dataset.pris), 0);

  function visa(rad, klass, text, belopp) {
    const ruta = document.createElement('span');
    ruta.className = klass;
    if (belopp) {
      const tal = document.createElement('strong');
      tal.textContent = belopp;
      ruta.append(tal, ' ');
    }
    ruta.append(text);
    rad.cells[3].replaceChildren(ruta);
  }

  for (const rad of rader) {
    if (!rad.dataset.antal) continue;
    const input = document.createElement('input');
    Object.assign(input, {type: 'number', min: '0', step: 'any', required: true, inputMode: 'decimal', defaultValue: rad.dataset.avtal});
    input.setAttribute('aria-label', 'Avtalspris för ' + rad.cells[0].textContent.toLowerCase() + ', kronor');
    const ruta = document.createElement('span');
    ruta.append(rad.dataset.godkant + ' ' + rad.dataset.enhet + ' × ', input, 'kr');
    rad.cells[2].replaceChildren(ruta);
  }

  function rakna() {
    let fraga = 0;
    let fel = false;
    for (const rad of rader) {
      if (!rad.dataset.antal) { fraga += Number(rad.dataset.belopp); continue; }
      const falt = rad.querySelector('input');
      if (!falt.validity.valid) { fel = true; visa(rad, 'prov__fel', 'Fyll i ett pris'); continue; }
      const [antal, pris, godkant] = ['antal', 'pris', 'godkant'].map(namn => Number(rad.dataset[namn]));
      const avtal = falt.valueAsNumber;
      const skillnad = antal * pris - Math.min(antal, godkant) * Math.min(pris, avtal);
      const orsak = [pris > avtal && 'för högt pris', antal > godkant && 'för stort antal'].filter(Boolean).join(' och ');
      fraga += skillnad;
      if (skillnad) visa(rad, 'prov__fel', orsak, kr(skillnad));
      else visa(rad, 'prov__ok', pris < avtal ? 'Lägre än avtalet' : 'Stämmer');
    }
    if (fel) { summa.textContent = 'Ange noll eller ett positivt tal i varje fält.'; return; }
    const belopp = document.createElement('strong');
    belopp.textContent = kr(fraga);
    summa.replaceChildren('Att fråga leverantören om: ', belopp, ' av ' + kr(total));
  }

  prov.addEventListener('input', rakna);
  const hjalp = prov.querySelector('.prov__hjalp');
  hjalp.querySelector('button').addEventListener('click', () => {
    prov.querySelectorAll('input').forEach(falt => { falt.value = falt.defaultValue; });
    rakna();
  });
  hjalp.hidden = false;
  prov.querySelector('.prov__tips').hidden = false;
})();
