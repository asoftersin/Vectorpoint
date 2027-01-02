// Node.js 20+. Räknar fram siffrorna på sidan ur de sparade svaren.
//   node rakna.mjs          skriver ut siffrorna
//   node rakna.mjs --json   samma siffror som JSON
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const las = fil => JSON.parse(readFileSync(new URL('data/' + fil, import.meta.url), 'utf8'));
const ANDRING = '2026-07-27'; // AI-förordningens artikel 4 ändrades

export function rakna(kommuner = las('kommuner.json'), tredje = las('tredje-lasningen.json')) {
  const antal = (fraga, ...svar) => kommuner.filter(k => svar.includes(k.svar[fraga].svar)).length;
  const ja = fraga => kommuner.filter(k => k.svar[fraga].svar !== 'nej').length;
  const regel = k => ['villkor', 'ansvar'].includes(k.svar.utbildning.svar);
  const senast = k => k.dokument.map(d => d.datum).sort().at(-1);
  // Kommuner som delar minst hälften av texten med en annan hamnar i samma grupp.
  const grupp = new Map();
  for (const k of kommuner) if (k.delarMinstHalften.length) {
    const g = new Set([k.kommun, ...k.delarMinstHalften.map(d => d.kommun)].flatMap(n => [n, ...(grupp.get(n) ?? [])]));
    for (const n of g) grupp.set(n, g);
  }
  const grupper = [...new Set(grupp.values())].map(g => kommuner.filter(k => g.has(k.kommun)));
  const nya = kommuner.filter(k => senast(k) > ANDRING), ovriga = kommuner.filter(k => senast(k) <= ANDRING);
  const oense = tredje.filter(t => (t.opus === 'nej') !== (t.sonnet === 'nej') || (t.fraga !== 'utbildning_ansvarig' && t.opus !== t.sonnet)).length;
  const svarTotalt = kommuner.length * Object.keys(kommuner[0].svar).length;
  return {
    kommuner: kommuner.length, dokument: kommuner.flatMap(k => k.dokument).length,
    utbildning: Object.fromEntries(['villkor', 'ansvar', 'namns', 'nej'].map(s => [s, antal('utbildning', s)])),
    regelOmUtbildning: kommuner.filter(regel).length, utanRegelOmUtbildning: kommuner.filter(k => !regel(k)).length,
    utpekadRoll: ja('utbildning_ansvarig'), utpekadChef: kommuner.filter(k => /chef/i.test(k.svar.utbildning_ansvarig.svar)).length,
    fragor: {
      personuppgifter: ja('personuppgifter'), granska: ja('granska'), beslut: ja('beslut'), beratta: ja('beratta'), berattaAlltid: antal('beratta', 'alltid'),
      nytt_verktyg: ja('nytt_verktyg'), fel: ja('fel'), verktyg: ja('verktyg'), verktygMedNamn: antal('verktyg', 'namn'), ai_forordningen: ja('ai_forordningen'),
      fraga: ja('fraga'), foljs_upp: ja('foljs_upp'), handling: ja('handling')
    },
    verktygsnamn: Object.fromEntries([...new Set(kommuner.flatMap(k => k.verktygsnamn))].map(v => [v, kommuner.filter(k => k.verktygsnamn.includes(v)).length]).sort((a, b) => b[1] - a[1])),
    efterAndringen: { kommuner: nya.map(k => k.kommun), medRegel: nya.filter(regel).length },
    foreAndringen: { kommuner: ovriga.length, medRegel: ovriga.filter(regel).length },
    delarMinstHalften: kommuner.filter(k => k.delarMinstHalften.length).length,
    grupper: grupper.map(g => ({ kommuner: g.map(k => k.kommun), medRegel: g.filter(regel).length })),
    svarTotalt, sammaSvar: svarTotalt - oense, oense
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const r = rakna();
  if (process.argv.includes('--json')) console.log(JSON.stringify(r, null, 2));
  else console.dir(r, { depth: null });
}
