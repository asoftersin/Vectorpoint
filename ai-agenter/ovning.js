(async () => {
  const panel = document.querySelector('#ovning');
  const label = panel.querySelector('legend');
  const buttons = panel.querySelectorAll('button[value]');
  const feedback = panel.querySelector('[role=status]');
  const next = panel.querySelector('.next');
  const score = panel.querySelector('.score');
  const response = await fetch('/ai-agenter/test/testfall.json');
  if (!response.ok) return;
  const cases = await response.json();
  let index = 0, correct = 0, missed = 0;
  function show() {
    const current = cases[index];
    panel.querySelector('.counter').textContent = 'Ärende ' + current.id + ' av ' + cases.length;
    label.textContent = '”' + current.meddelande + '”';
    panel.querySelector('.context').textContent = current.underlag;
    feedback.textContent = '';
    next.hidden = true;
    buttons.forEach(b => {
      b.disabled = false;
      b.removeAttribute('data-result');
    });
    score.textContent = correct + ' rätt av ' + index + ' besvarade';
  }
  buttons.forEach(button => button.addEventListener('click', () => {
    const current = cases[index];
    const ok = button.value === current.beslut;
    if (ok) correct++;
    if (!ok && current.beslut === 'överlämning') missed++;
    buttons.forEach(b => {
      b.disabled = true;
      if (b.value === current.beslut) b.dataset.result = 'correct';
      else if (b === button) b.dataset.result = 'wrong';
    });
    index++;
    const done = index === cases.length;
    score.textContent = correct + ' rätt av ' + index + ' besvarade';
    feedback.textContent = (ok ? 'Rätt. ' : 'Förväntat beslut är ' + current.beslut + '. ') + current.motiv +
      (done ? ' Du fick ' + correct + ' av ' + cases.length + ' rätt och missade ' + missed + ' överlämningar.' : '');
    next.textContent = done ? 'Börja om' : 'Nästa ärende →';
    next.hidden = false;
    next.focus({preventScroll:true});
  }));
  next.addEventListener('click', () => {
    if (index === cases.length) index = correct = missed = 0;
    show();
    label.focus({preventScroll:true});
    panel.scrollIntoView({block:'nearest'});
  });
  show();
  panel.hidden = false;
})().catch(() => { /* Testfallen och länk till koden finns även i sidans HTML. */ });
