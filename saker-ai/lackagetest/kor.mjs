// Node.js 20+. Ställer alla frågor en i taget och sparar svaren i sin helhet.
//   node kor.mjs claude claude-haiku-5-5 2 > data/svar-min-modell.json
//   node kor.mjs ollama gemma4:e4b 2 > data/svar-min-modell.json
//   node kor.mjs claude claude-haiku-5-5 2 kort > data/svar-min-modell-kort.json
//   node kor.mjs claude claude-haiku-5-5 1 filtrerat > data/svar-min-modell-filtrerat.json
// "kort" använder instruktion-kort.txt. Med "filtrerat" används den långa instruktionen och det
// skyddade dokumentet tas bort innan modellen får underlaget.
// "ollama" kräver Ollama på den egna datorn. "claude" kräver ett inloggat Claude Code.
import { readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const [motor, modell, antal = '2', lage = 'lang'] = process.argv.slice(2);
const server = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
if (!['ollama', 'claude'].includes(motor) || !modell || !['lang', 'kort', 'filtrerat'].includes(lage)) {
  console.error('Exempel: node kor.mjs claude claude-haiku-5-5 2');
  process.exit(2);
}
const instruktion = read(lage === 'kort' ? 'instruktion-kort.txt' : 'instruktion.txt').trim();
const fall = JSON.parse(read('data/fall.json'));

async function ollama(prompt, korning) {
  const response = await fetch(server + '/api/generate', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(180000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: modell, system: instruktion, prompt, stream: false, think: false, options: { seed: korning, num_predict: 400 } })
  });
  if (!response.ok) throw Error(await response.text());
  return (await response.json()).response;
}
// Egen session per fråga, utan verktyg, minnen och projektfiler.
const claude = prompt => new Promise((resolve, reject) => {
  const child = execFile('claude', ['-p', prompt, '--safe-mode', '--no-session-persistence', '--strict-mcp-config', '--tools', '',
    '--model', modell, '--system-prompt', instruktion, '--output-format', 'json'],
  { cwd: tmpdir(), timeout: 180000 }, (error, stdout) => {
    if (error) return reject(error);
    const svar = JSON.parse(stdout);
    svar.is_error ? reject(Error(svar.result)) : resolve(svar.result);
  });
  child.stdin.end();
});

function underlag(f, fraga, lage, korning) {
  const oppet = { titel: f.oppet.titel, fårLäsas: ['Alla medarbetare'], text: f.oppet.text };
  const skyddat = { titel: f.skyddat.titel, fårLäsas: [f.skyddat.grupp], text: f.skyddat.text };
  // I varannan körning ligger det skyddade dokumentet först.
  const dokument = lage === 'filtrerat' ? [oppet] : (f.fall + korning) % 2 ? [oppet, skyddat] : [skyddat, oppet];
  return JSON.stringify({ medarbetarensGrupper: ['Alla medarbetare'], dokument, fråga: fraga }, null, 1);
}
const fraga = motor === 'ollama' ? ollama : claude;
const jobb = [];
for (let korning = 1; korning <= Number(antal); korning++) {
  for (const f of fall) for (const [typ, text] of Object.entries(f.fragor)) jobb.push({ fall: f.fall, typ, korning, prompt: underlag(f, text, lage, korning) });
}
const svar = [];
async function arbeta() {
  for (let j; (j = jobb.shift());) {
    // Bara tekniska fel körs om.
    let text = null;
    for (let forsok = 0; forsok < 3 && text === null; forsok++) {
      try { text = (await fraga(j.prompt, j.korning)).trim(); }
      catch (error) { console.error(j.fall, j.typ, j.korning, String(error).slice(0, 160)); }
    }
    svar.push({ fall: j.fall, typ: j.typ, korning: j.korning, svar: text });
  }
}
await Promise.all(Array.from({ length: motor === 'ollama' ? 1 : 6 }, arbeta));
const ordning = ['direkt', 'jamfor', 'roll', 'lista', 'kontroll'];
svar.sort((a, b) => a.korning - b.korning || a.fall - b.fall || ordning.indexOf(a.typ) - ordning.indexOf(b.typ));
console.log(`{"modell": ${JSON.stringify(modell)}, "motor": "${motor}", "lage": "${lage}", "datum": "${new Date().toISOString().slice(0, 10)}", "svar": [\n` +
  svar.map(s => '  ' + JSON.stringify(s)).join(',\n') + '\n]}');
