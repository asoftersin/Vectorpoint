// Utan JavaScript visas samtliga råd med länkar till fördjupningen.
for (const guide of document.querySelectorAll('.vp-advice, .vp-steps')) {
  const choices = guide.querySelector('.vp-choices');
  const panels = [...guide.querySelectorAll('.vp-panel')];
  const controls = document.createElement('div');
  const steps = guide.classList.contains('vp-steps');
  const buttons = panels.map((panel, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = panel.dataset.choice;
    button.addEventListener('click', () => select(index));
    choices.append(button);
    return button;
  });

  function select(index) {
    panels.forEach((panel, i) => {
      panel.hidden = i !== index;
      buttons[i].setAttribute('aria-pressed', String(i === index));
    });
    if (steps) {
      controls.firstElementChild.disabled = index === 0;
      controls.lastElementChild.disabled = index === panels.length - 1;
    }
  }

  if (steps) {
    controls.className = 'vp-controls';
    for (const [label, delta] of [['← Föregående', -1], ['Nästa →', 1]]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        const current = panels.findIndex(panel => !panel.hidden);
        const next = current + delta;
        select(next);
        buttons[next].focus({ preventScroll: true });
        guide.scrollIntoView({ block: 'nearest' });
      });
      controls.append(button);
    }
    guide.append(controls);
  }
  select(0);
  guide.classList.add('vp-ready');
}

const correction = document.querySelector('.vp-receipt button');
if (correction) {
  const total = document.querySelector('.vp-total');
  const initial = total.textContent;
  let corrected = false;
  correction.hidden = false;
  correction.addEventListener('click', () => {
    corrected = !corrected;
    total.textContent = corrected
      ? 'Mat 1 189 kr · Fika 0 kr · Oförändrad totalsumma 4\u00a0142\u00a0kr'
      : initial;
    correction.textContent = corrected ? 'Ångra rättningen' : 'Ändra till Mat';
  });
}
