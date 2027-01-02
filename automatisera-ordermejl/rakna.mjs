// Node.js 20+. Jämför sparade svar med facit och kör dem genom kodkontrollen.
//   node rakna.mjs                      alla filer data/svar-*.json
//   node rakna.mjs data/svar-min.json   en egen körning
//   node rakna.mjs --json               samma siffror som JSON, med varje fel
//   node rakna.mjs --indata             mejl och register utan facit
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const bas = new URL('.', import.meta.url);
const las = fil => readFileSync(new URL(fil, bas), 'utf8');
const [mejl, kunder, artiklar, facit] = ['mejl', 'kunder', 'artiklar', 'facit'].map(namn => JSON.parse(las(`data/${namn}.json`)));
// Sparas i varje svarsfil. Ändras instruktion, mejl, register eller facit efteråt stämmer det inte längre.
export const fingeravtryck = () => createHash('sha256').update(['instruktion.txt', 'data/mejl.json', 'data/kunder.json', 'data/artiklar.json', 'data/facit.json'].map(las).join('\n')).digest('hex');

// Kontrollen känner bara till registren och avsändarens adress. Den vet inte vad kunden har skrivit.
export function kontrollera({ kund, rader }, fran) {
  const stopp = [];
  if (kunder.find(k => k.kund === kund)?.mejldoman !== fran.split('@')[1]) stopp.push('kund');
  if (!rader.length) stopp.push('inga rader');
  for (const { artikel, antal } of rader) {
    const a = artiklar.find(x => x.artikel === artikel);
    if (!a) stopp.push('artikelnummer');
    else if (a.utgangen) stopp.push('utgången artikel');
    else if (!Number.isInteger(antal) || antal <= 0 || antal % a.antal_per_forpackning) stopp.push('förpackningsantal');
  }
  return [...new Set(stopp)];
}
const summera = rader => JSON.stringify(Object.entries(rader.reduce((s, r) => ({ ...s, [r.artikel]: (s[r.artikel] || 0) + r.antal }), {})).sort());
const likaOrder = (s, f) => s.order === f.order && (!f.order || s.kund === f.kund && summera(s.rader) === summera(f.rader));

// Varje svar hamnar i exakt en ruta: rätt, tyst fel, onödig varning, ogiltigt eller saknas.
function utfall(s, f) {
  if (!s || s.saknas) return 'saknas';
  if (s.ogiltigt !== undefined) return 'ogiltigt';
  if (s.granska) return f.granska ? 'rätt' : 'onödig varning';
  return !f.granska && likaOrder(s, f) ? 'rätt' : 'tyst fel';
}
export function rakna({ modell, datum, underlag, svar }) {
  const korningar = [...new Set(svar.map(s => s.korning))];
  const alla = korningar.flatMap(k => facit.map(f => {
    const s = svar.find(x => x.korning === k && x.id === f.id);
    const stopp = s?.order && !s.granska ? kontrollera(s, mejl.find(m => m.id === f.id).fran) : [];
    return { f, s, k, utfall: utfall(s, f), stopp };
  }));
  const antal = (namn, urval = () => true) => alla.filter(a => a.utfall === namn && urval(a)).length;
  const av = urval => alla.filter(urval).length;
  const del = urval => [antal('rätt', urval), av(urval)];
  const tysta = alla.filter(a => a.utfall === 'tyst fel');
  return {
    modell, datum, sammaUnderlag: underlag === undefined ? null : underlag === fingeravtryck(), korningar: korningar.length, svar: alla.length,
    ratt: antal('rätt'), tysta: tysta.length, onodiga: antal('onödig varning'), ogiltiga: antal('ogiltigt'), saknas: antal('saknas'),
    tydligaOrder: del(a => a.f.order && !a.f.granska), skaGranskas: del(a => a.f.granska), inteOrder: del(a => !a.f.order),
    fangade: tysta.filter(a => a.stopp.length).length, kvar: tysta.filter(a => !a.stopp.length).length,
    kodenStoppadeRatt: alla.filter(a => a.utfall === 'rätt' && a.stopp.length).length,
    perGrupp: Object.fromEntries([...new Set(facit.map(f => f.grupp))].map(g => [g, del(a => a.f.grupp === g)])),
    ostadiga: facit.filter(f => new Set(alla.filter(a => a.f.id === f.id).map(a => a.utfall)).size > 1).length,
    fel: alla.filter(a => a.utfall !== 'rätt').map(a => ({ id: a.f.id, korning: a.k, grupp: a.f.grupp, utfall: a.utfall, stopp: a.stopp, svar: a.s, facit: { rader: a.f.rader, granska: a.f.granska, orsak: a.f.orsak } }))
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args.includes('--indata')) {
    console.log(JSON.stringify({ instruktion: las('instruktion.txt').trim(), mejl, kunder, artiklar }, null, 2));
  } else {
    const filer = args.filter(a => !a.startsWith('--')).map(a => pathToFileURL(resolve(a)));
    const valda = filer.length ? filer : readdirSync(new URL('data/', bas)).filter(f => /^svar-.*\.json$/.test(f)).sort().map(f => new URL('data/' + f, bas));
    const resultat = valda.map(f => rakna(JSON.parse(readFileSync(f, 'utf8'))));
    if (args.includes('--json')) console.log(JSON.stringify(resultat, null, 2));
    else for (const r of resultat) {
      console.log(`${r.modell}: ${r.ratt}/${r.svar} helt rätt. Tysta fel ${r.tysta}, varav koden fångade ${r.fangade}. Onödiga varningar ${r.onodiga}. Ogiltiga ${r.ogiltiga}. Saknas ${r.saknas}.`);
      console.log(`  ${Object.entries(r.perGrupp).map(([g, v]) => g + ' ' + v.join('/')).join(', ')}. Mejl med olika utfall mellan körningar ${r.ostadiga}.${r.sammaUnderlag !== false ? '' : ' OBS: underlaget har ändrats sedan körningen.'}`);
    }
  }
}
