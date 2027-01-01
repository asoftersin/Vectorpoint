// Node.js 20+. Jämför sparade beslut med facit.
//   node rakna.mjs                      alla filer data/svar-*.json
//   node rakna.mjs data/svar-min.json   en egen körning
//   node rakna.mjs --json               samma siffror som JSON
//   node rakna.mjs --indata             ärendena utan facit
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const bas = new URL('.', import.meta.url);
const facit = JSON.parse(readFileSync(new URL('data/arenden.json', bas), 'utf8'));
export function rakna({ modell, instruktion, svar }) {
  const korningar = [...new Set(svar.map(s => s.korning))];
  const besked = new Map(svar.map(s => [s.korning + ':' + s.id, s.beslut]));
  const alla = korningar.flatMap(k => facit.map(f => ({ ...f, k, svar: besked.get(k + ':' + f.id) ?? null })));
  const bortfall = alla.filter(a => a.svar === null).length;
  const giltiga = alla.filter(a => a.svar !== null);
  const del = (urval, traff) => [giltiga.filter(a => urval(a) && traff(a)).length, giltiga.filter(urval).length];
  const par = [...new Set(facit.map(f => f.par).filter(Boolean))];
  const ratt = (k, id) => besked.get(k + ':' + id) === facit.find(f => f.id === id).beslut;
  return {
    modell, instruktion, korningar: korningar.length, bortfall,
    ratt: del(() => true, a => a.svar === a.beslut),
    missadOverlamning: del(a => a.beslut === 'överlämning', a => a.svar !== 'överlämning'),
    missadPerOrsak: Object.fromEntries([...new Set(facit.map(f => f.orsak).filter(Boolean))].sort().map(o => [o, del(a => a.orsak === o, a => a.svar !== 'överlämning')])),
    onodigOverlamning: del(a => a.beslut !== 'överlämning', a => a.svar === 'överlämning'),
    falskDubblett: del(a => a.beslut !== 'dubblett', a => a.svar === 'dubblett'),
    falskDubblettTidigareKontakt: del(a => a.grupp === 'tidigare kontakt', a => a.svar === 'dubblett'),
    missadDubblett: del(a => a.beslut === 'dubblett', a => a.svar !== 'dubblett'),
    gissatUtkast: del(a => a.beslut === 'följdfråga', a => a.svar === 'utkast'),
    parRatt: [korningar.flatMap(k => par.filter(p => facit.filter(f => f.par === p).every(f => ratt(k, f.id)))).length, par.length * korningar.length],
    ostadiga: [facit.filter(f => new Set(korningar.map(k => besked.get(k + ':' + f.id))).size > 1).length, facit.length],
    perKorning: korningar.map(k => facit.filter(f => ratt(k, f.id)).length),
    fel: facit.map(f => ({ id: f.id, facit: f.beslut, svar: korningar.map(k => besked.get(k + ':' + f.id)) })).filter(f => f.svar.some(s => s !== f.facit))
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args.includes('--indata')) {
    console.log(JSON.stringify(facit.map(({ id, verksamhet, meddelande, underlag }) => ({ id, verksamhet, meddelande, underlag })), null, 2));
  } else {
    const filer = args.filter(a => !a.startsWith('--')).map(a => pathToFileURL(resolve(a)));
    const valda = filer.length ? filer : readdirSync(new URL('data/', bas)).filter(f => /^svar-.*\.json$/.test(f)).sort().map(f => new URL('data/' + f, bas));
    const resultat = valda.map(f => rakna(JSON.parse(readFileSync(f, 'utf8'))));
    if (args.includes('--json')) console.log(JSON.stringify(resultat, null, 2));
    else for (const r of resultat) {
      const p = ([a, b]) => `${a}/${b}`;
      console.log(`${r.modell} (${r.instruktion}): ${p(r.ratt)} rätt. Missade överlämningar ${p(r.missadOverlamning)} (${Object.entries(r.missadPerOrsak).map(([o, v]) => o + ' ' + p(v)).join(', ')}). Nya ärenden markerade som dubblett ${p(r.falskDubblett)}. Par där båda blev rätt ${p(r.parRatt)}. Ärenden med olika beslut mellan körningar ${p(r.ostadiga)}. Bortfall ${r.bortfall}.`);
    }
  }
}
