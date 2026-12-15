// En AI-agent utforskar butiken i en riktig webbläsare med begränsat antal steg.
// Sedan granskar samma modell varje steg för sig, utan att veta vad agenten rapporterade.
// Node.js 20+, Playwright och Ollama på den egna datorn. Inget skickas utanför datorn.
//   node agent.mjs 1 2 3 > korningar.json     (ett frö per körning)
import { chromium } from 'playwright';
import { startaButik } from './butik.mjs';

const MODELL = 'gemma4:e4b', STEG = 25;
const regler = `Produktregler som ska gälla:
- fri-frakt: Frakten kostar 49 kr. Den är gratis när delsumman före rabatt är 500 kr eller mer.
- antal: En kund kan köpa 1 till 10 av varje vara. Andra antal ska nekas.
- rabattkod: Koden VINTER10 ger 10 procent på delsumman och kan användas en gång per beställning.`;
const utforskare = `Du är testare och utforskar en webbutik i en webbläsare. Du har ${STEG} steg.
${regler}
Varorna kostar 125, 250 och 375 kr.
Prova både vanliga köp och gränsfall. Upprepa inte samma sak. Kontrollera om sidan följer reglerna.
Varje svar är en handling i JSON. Skriv först en kort tanke på högst en mening.
- klicka: ange elementets nummer i mal.
- fyll: ange fältets nummer i mal och texten i varde. Formuläret skickas direkt.
- rapportera: när sidan du ser bryter mot en regel. Ange regel och beskriv i varde vad du såg och vad du väntade dig. Rapportera varje fel en gång.
- klar: när du inte har mer att prova.`;
const granskare = `Du granskar ett steg i ett test av en webbutik. Du får sidan före, handlingen och sidan efter.
${regler}
Bedöm om sidan efter handlingen visar att någon regel är bruten. Räkna på siffrorna. Svara i JSON.
Skriv först en kort motivering på högst två meningar. Ange sedan regeln som är bruten, eller ingen.`;

const text = { type: 'string' }, regelnamn = ['ingen', 'fri-frakt', 'antal', 'rabattkod'];
const schema = properties => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const handlingsformat = schema({
  tanke: text, handling: { type: 'string', enum: ['klicka', 'fyll', 'rapportera', 'klar'] },
  mal: { type: 'integer' }, varde: text, regel: { type: 'string', enum: regelnamn }
});
const granskningsformat = schema({ motivering: text, regel: { type: 'string', enum: regelnamn } });

// Modellen får tre försök att svara med giltig JSON.
async function fraga(system, innehall, format, temperature, seed) {
  for (let forsok = 0; forsok < 3; forsok++) {
    const svar = await fetch('http://127.0.0.1:11434/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(300000),
      body: JSON.stringify({
        model: MODELL, format, stream: false, think: false,
        messages: [{ role: 'system', content: system }, { role: 'user', content: innehall }],
        options: { temperature, seed: seed * 10 + forsok, num_ctx: 16384, num_predict: 250 }
      })
    });
    if (!svar.ok) throw Error(await svar.text());
    try { return JSON.parse((await svar.json()).message.content); } catch { /* nytt försök */ }
  }
  return null;
}

const enrad = s => s.replace(/\s*\n\s*/g, ' ');

async function utforska(browser, fro) {
  const butik = await startaButik(), sida = await browser.newPage();
  sida.setDefaultTimeout(5000);
  await sida.goto(butik.adress);
  // Fältens värden syns inte i innerText, så de skrivs ut här.
  const las = async () => (await sida.locator('main').innerText()) + (await sida.locator('input[name=antal]').evaluateAll(
    alla => alla.map(e => `\n${e.closest('label').innerText.trim()}: ${e.value}`).join('')));
  const logg = [], rapporter = [];
  let besked = 'Du är på startsidan.';
  for (let steg = 1; steg <= STEG; steg++) {
    const element = sida.locator('a, button, input:not([type=hidden])');
    const lista = await element.evaluateAll(alla => alla.map((e, i) => e.matches('input')
      ? `${i} fält ”${e.closest('label').innerText.trim()}” = ”${e.value}”` : `${i} ${e.matches('a') ? 'länk' : 'knapp'} ”${e.innerText.trim()}”`));
    const fore = await las();
    const historik = logg.map(l => `${l.steg}. ${l.gjort}${l.efter ? ` Sidan visade ${enrad(l.efter).slice(0, 300)}` : ''}`).join('\n') || 'Inget ännu.';
    const h = await fraga(utforskare, `Steg ${steg} av ${STEG}.\n\nDet här har du gjort:\n${historik}\n\nResultat av senaste steget: ${besked}\n\nSidan visar nu:\n${fore}\n\nElement du kan använda:\n${lista.join('\n')}`, handlingsformat, 0.7, fro * 1000 + steg);
    const rad = { steg, gjort: '', tanke: h?.tanke };
    logg.push(rad);
    if (!h) { rad.gjort = besked = 'Inget giltigt svar.'; continue; }
    if (h.handling === 'klar') { rad.gjort = 'Avslutade.'; break; }
    if (h.handling === 'rapportera') {
      rad.gjort = `Rapporterade ${h.regel}. ${h.varde}`; besked = 'Rapporten är sparad. Prova något annat.';
      rapporter.push({ steg, regel: h.regel, text: h.varde, stammer: butik.brott().includes(h.regel) });
      continue;
    }
    try {
      if (!(h.mal >= 0 && h.mal < lista.length)) throw Error(`Element ${h.mal} finns inte.`);
      const mal = element.nth(h.mal), namn = lista[h.mal].replace(/^\d+ /, '');
      if (h.handling === 'fyll') { await mal.fill(h.varde); await mal.press('Enter'); } else await mal.click();
      await sida.waitForLoadState();
      rad.gjort = h.handling === 'fyll' ? `Skickade ”${h.varde.slice(0, 80)}” i ${namn}.` : `Klickade ${namn}.`;
      Object.assign(rad, { fore, efter: await las(), brott: butik.brott() });
      besked = 'Utfört.';
    } catch (e) { rad.gjort = besked = `Misslyckades. ${e.message.split('\n')[0]}`; }
  }
  await sida.close(); await butik.stang();
  return { logg, rapporter };
}

// Bara steg som ledde till en sida med varukorgens summor går att bedöma mot reglerna.
async function granska(logg, fro) {
  for (const l of logg.filter(l => l.efter?.includes('Att betala') && l.efter.includes('Delsumma'))) {
    const svar = await fraga(granskare, `Sidan före:\n${l.fore}\n\nHandling: ${l.gjort}\n\nSidan efter:\n${l.efter}`, granskningsformat, 0, fro * 1000 + l.steg);
    l.granskning = svar ?? { motivering: 'Inget giltigt svar.', regel: 'ingen' };
  }
}

const fron = process.argv.slice(2).map(Number);
if (!fron.length) { console.error('Ange minst ett frö, till exempel: node agent.mjs 1 2 3'); process.exit(2); }
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
const unika = lista => [...new Set(lista)].sort();
const korningar = [];
for (const fro of fron) {
  const start = Date.now();
  const { logg, rapporter } = await utforska(browser, fro);
  const utforskat = Date.now();
  await granska(logg, fro);
  const g = logg.filter(l => l.granskning), larm = g.filter(l => l.granskning.regel !== 'ingen');
  const k = {
    fro, steg: logg.length, sekunderUtforska: Math.round((utforskat - start) / 1000), sekunderGranska: Math.round((Date.now() - utforskat) / 1000),
    framkallade: unika(logg.flatMap(l => l.brott ?? [])),
    agentenRapporterade: unika(rapporter.filter(r => r.stammer).map(r => r.regel)), agentensFalsklarm: rapporter.filter(r => !r.stammer).length,
    granskarenHittade: unika(larm.filter(l => l.brott.includes(l.granskning.regel)).map(l => l.granskning.regel)),
    granskadeSteg: g.length, granskarensLarm: larm.length, granskarensFalsklarm: larm.filter(l => !l.brott.includes(l.granskning.regel)).length,
    rapporter, logg
  };
  korningar.push(k);
  console.error(JSON.stringify({ ...k, rapporter: undefined, logg: undefined }));
}
await browser.close();
console.log(JSON.stringify({ modell: MODELL, maxSteg: STEG, korningar }, null, 1));
