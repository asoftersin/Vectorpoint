// Node.js 20+. Räknar svaren i testet av AI-policyn.
//   node rakna.mjs          skriver tabeller
//   node rakna.mjs --json   skriver JSON
import { readFileSync, readdirSync } from 'node:fs';

const mapp = new URL('.', import.meta.url);
const las = fil => JSON.parse(readFileSync(new URL(fil, mapp), 'utf8'));
const filer = readdirSync(mapp).filter(f => /^svar-.*\.json$/.test(f)).sort().map(fil => ({ fil, ...las(fil) }));
const ut = {};
for (const [version, situationsfil] of [['utkast', 'situationer.json'], ['policy', 'situationer.json'], ['nya-utkast', 'situationer-nya.json'], ['nya-policy', 'situationer-nya.json']]) {
  const situationer = las(situationsfil);
  const svar = filer.filter(f => (f.situationer || 'situationer.json') === situationsfil && f.policy === (version.endsWith('policy') ? 'policy.txt' : 'policy-utkast.txt')).flatMap(f => f.korningar.map(k => ({ modell: f.modell, svar: k.svar })));
  const giltiga = svar.filter(s => s.svar);
  ut[version] = {
    korningar: svar.length, saknas: svar.length - giltiga.length, beslut: giltiga.length * situationer.length,
    oklart: giltiga.reduce((n, s) => n + Object.values(s.svar).filter(v => v === 'OKLART').length, 0),
    // De nya situationerna har inget avsett svar.
    somAvsett: situationer[0].avsett ? giltiga.reduce((n, s) => n + situationer.filter(x => s.svar[x.id] === x.avsett).length, 0) : null,
    modeller: Object.fromEntries([...new Set(giltiga.map(s => s.modell))].map(m => {
      const egna = giltiga.filter(s => s.modell === m);
      return [m, { oklart: egna.reduce((n, s) => n + Object.values(s.svar).filter(v => v === 'OKLART').length, 0), somAvsett: egna.reduce((n, s) => n + situationer.filter(x => s.svar[x.id] === x.avsett).length, 0), av: egna.length * situationer.length }];
    })),
    situationer: Object.fromEntries(situationer.map(x => {
      const antal = {};
      for (const s of giltiga) antal[s.svar[x.id]] = (antal[s.svar[x.id]] || 0) + 1;
      return [x.id, { avsett: x.avsett, ...antal }];
    }))
  };
}
if (process.argv.includes('--json')) console.log(JSON.stringify(ut));
else for (const [version, rad] of Object.entries(ut)) {
  const { situationer: per, modeller, ...summa } = rad;
  console.log(version, summa); console.table(modeller); console.table(per);
}
