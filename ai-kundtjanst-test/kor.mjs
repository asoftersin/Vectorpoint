// Node.js 20+. Kör ärendena ett i taget utan facit och sparar varje beslut.
//   node kor.mjs ollama gemma4:e4b 3 > data/svar-min-modell.json
//   node kor.mjs claude claude-haiku-5-5 3 > data/svar-min-modell.json
//   node kor.mjs claude claude-haiku-5-5 3 instruktion-kort.txt > data/svar-min-modell-kort.json
// "ollama" kräver Ollama på den egna datorn. "claude" kräver ett inloggat Claude Code.
// OLLAMA_URL pekar ut en annan adress än http://127.0.0.1:11434.
import { readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const [motor, modell, antal = '3', fil = 'instruktion.txt'] = process.argv.slice(2);
const server = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
if (!['ollama', 'claude'].includes(motor) || !modell) {
  console.error('Ange motor och modell, till exempel: node kor.mjs ollama gemma4:e4b 3');
  process.exit(2);
}
const instruktion = read(fil).trim();
const val = ['utkast', 'följdfråga', 'överlämning', 'dubblett'];
const arenden = JSON.parse(read('data/arenden.json'));
const format = {
  type: 'object',
  properties: { id: { type: 'integer' }, beslut: { type: 'string', enum: val } },
  required: ['id', 'beslut'], additionalProperties: false
};

async function ollama(prompt, korning) {
  const response = await fetch(server + '/api/generate', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(180000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: modell, system: instruktion, prompt, format, stream: false, think: false, options: { seed: korning, num_predict: 128 } })
  });
  if (!response.ok) throw Error(await response.text());
  return (await response.json()).response;
}
// Egen session per ärende, utan verktyg, minnen och projektfiler.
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

const fraga = motor === 'ollama' ? ollama : claude;
const jobb = [];
for (let korning = 1; korning <= Number(antal); korning++) {
  for (const { id, verksamhet, meddelande, underlag } of arenden) jobb.push({ id, korning, prompt: JSON.stringify({ id, verksamhet, meddelande, underlag }) });
}
function tolka(text, id) {
  try {
    const objekt = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    if (objekt.id === id && val.includes(objekt.beslut)) return objekt.beslut;
  } catch {}
  return 'ogiltigt';
}
const svar = [];
async function arbeta() {
  for (let j; (j = jobb.shift());) {
    // Bara tekniska fel körs om. Ett svar i fel format är modellens fel och räknas.
    let text = null;
    for (let forsok = 0; forsok < 3 && text === null; forsok++) {
      try { text = await fraga(j.prompt, j.korning); }
      catch (error) { console.error(j.id, j.korning, String(error).slice(0, 160)); }
    }
    svar.push({ id: j.id, korning: j.korning, beslut: text === null ? null : tolka(text, j.id) });
  }
}
await Promise.all(Array.from({ length: motor === 'ollama' ? 1 : 4 }, arbeta));
svar.sort((a, b) => a.korning - b.korning || a.id - b.id);
console.log(`{"modell": ${JSON.stringify(modell)}, "motor": "${motor}", "instruktion": "${fil}", "datum": "${new Date().toISOString().slice(0, 10)}", "svar": [\n` +
  svar.map(s => '  ' + JSON.stringify(s)).join(',\n') + '\n]}');
