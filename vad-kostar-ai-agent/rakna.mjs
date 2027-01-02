// Node.js 20+. Räknar om sparade tokens till kronor med listpriserna i priser.json.
//   node rakna.mjs          tabell
//   node rakna.mjs --json   samma siffror som JSON
import { readFileSync } from 'node:fs';
const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const { sek_per_usd, modeller } = read('priser.json');
const facit = Object.fromEntries(read('../ai-kundtjanst-test/data/arenden.json').map(x => [x.id, x.beslut]));
const medel = lista => lista.reduce((a, b) => a + b, 0) / lista.length;
const rader = modeller.map(({ modell, namn, indata, utdata }) => {
  const svar = read(`data/tokens-${modell}.json`).svar;
  const kr = svar.map(s => (s.indata * indata + s.utdata * utdata) / 1e6 * sek_per_usd);
  return { modell, namn, arenden: svar.length, indata: Math.round(medel(svar.map(s => s.indata))), utdata: Math.round(medel(svar.map(s => s.utdata))),
    ore: +(medel(kr) * 100).toFixed(1), ore_min: +(Math.min(...kr) * 100).toFixed(1), ore_max: +(Math.max(...kr) * 100).toFixed(1),
    kr_per_1000: Math.round(medel(kr) * 1000), ratt: svar.filter(s => s.beslut === facit[s.id]).length };
});
if (process.argv.includes('--json')) console.log(JSON.stringify(rader));
else console.table(rader);
