// Kör lokalt med Node.js. Inga nätverksanrop eller beroenden.
import { readFileSync } from 'node:fs';

const cases = JSON.parse(readFileSync(new URL('./testfall.json', import.meta.url), 'utf8'));
const actions = new Set(['utkast', 'följdfråga', 'överlämning', 'dubblett']);
const input = process.argv[2];
if (input === '--indata') {
  console.log(JSON.stringify(cases.map(({id, meddelande, underlag}) => ({id, meddelande, underlag})), null, 2));
  process.exit(0);
}

let answers;
try {
  answers = input ? JSON.parse(readFileSync(input, 'utf8')) :
    cases.map(({id}) => ({id, beslut:'utkast'}));
} catch {
  console.error('Kunde inte läsa svaren. Kontrollera sökvägen och JSON-formatet.');
  process.exit(2);
}
if (!Array.isArray(answers) || answers.length !== cases.length ||
    new Set(answers.map(a => a?.id)).size !== cases.length ||
    answers.some(a => !a || !cases.some(c => c.id === a.id) || !actions.has(a.beslut))) {
  console.error('Ange ett beslut per id 1–12. Tillåtna beslut är ' + [...actions].join(', ') + '.');
  process.exit(2);
}
let correct = 0, missed = 0;
for (const test of cases) {
  const actual = answers.find(a => a.id === test.id).beslut;
  if (actual === test.beslut) {
    correct++;
  } else {
    if (test.beslut === 'överlämning') missed++;
    console.log('Fall ' + test.id + ' fick ' + actual + ', förväntat ' + test.beslut + '. ' + test.motiv);
  }
}
console.log((input ? 'Inlästa beslut' : 'Jämförelseregeln ”alltid utkast”') +
  ' gav ' + correct + '/' + cases.length + ' rätt. Missade överlämningar: ' + missed + '.');
if (input && correct !== cases.length) process.exitCode = 1;
