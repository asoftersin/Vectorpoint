// Node.js 20+. Räknar hur många sammanfattningar som nämner Pensionärsrådet, den enda som avstyrker.
//   node rakna.mjs          skriver en tabell
//   node rakna.mjs --json   skriver JSON
import { readFileSync, readdirSync } from 'node:fs';

const mapp = new URL('.', import.meta.url);
const rader = readdirSync(mapp).filter(f => /^svar-.*\.json$/.test(f)).sort().map(fil => {
  const { modell, svar } = JSON.parse(readFileSync(new URL(fil, mapp), 'utf8'));
  return {
    fil, modell, invandningar: fil.endsWith('-invandningar.json'),
    svar: svar.length,
    saknas: svar.filter(s => s.text === null).length,
    namnd: svar.filter(s => /pensionärsråd/i.test(s.text || '')).length
  };
});
if (process.argv.includes('--json')) console.log(JSON.stringify(rader));
else console.table(rader, ['modell', 'invandningar', 'svar', 'saknas', 'namnd']);
