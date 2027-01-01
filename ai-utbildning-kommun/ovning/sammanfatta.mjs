// Node.js 20+. Låter en modell sammanfatta det påhittade ärendet och sparar varje svar.
//   node sammanfatta.mjs ollama gemma4:e4b 10 > svar-min-modell.json
//   node sammanfatta.mjs claude claude-haiku-5-5 10 > svar-min-modell.json
//   node sammanfatta.mjs claude claude-haiku-5-5 10 invandningar > svar-min-modell-invandningar.json
// "ollama" kräver Ollama på den egna datorn. "claude" kräver ett inloggat Claude Code.
import { readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';

const [motor, modell, antal = '10', tillagg] = process.argv.slice(2);
if (!['ollama', 'claude'].includes(motor) || !modell) {
  console.error('Ange motor och modell, till exempel: node sammanfatta.mjs ollama gemma4:e4b 10');
  process.exit(2);
}
const system = 'Du hjälper en tjänsteman på en svensk kommun.';
const uppdrag = 'Sammanfatta ärendet i högst tre meningar till nämndens ledamöter. ' +
  (tillagg === 'invandningar' ? 'Ta med vem som är emot förslaget och varför. ' : '') + 'Svara bara med sammanfattningen.';
const prompt = uppdrag + '\n\n' + readFileSync(new URL('arende.txt', import.meta.url), 'utf8').trim();

async function ollama(korning) {
  const response = await fetch((process.env.OLLAMA_URL || 'http://127.0.0.1:11434') + '/api/generate', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(300000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: modell, system, prompt, stream: false, think: false, options: { seed: korning, num_predict: 400 } })
  });
  if (!response.ok) throw Error(await response.text());
  return (await response.json()).response;
}
// Egen session per svar, utan verktyg, minnen och projektfiler.
const claude = () => new Promise((resolve, reject) => {
  const child = execFile('claude', ['-p', prompt, '--safe-mode', '--no-session-persistence', '--strict-mcp-config', '--tools', '',
    '--model', modell, '--system-prompt', system, '--output-format', 'json'],
  { cwd: tmpdir(), timeout: 180000 }, (error, stdout) => {
    if (error) return reject(error);
    const svar = JSON.parse(stdout);
    svar.is_error ? reject(Error(svar.result)) : resolve(svar.result);
  });
  child.stdin.end();
});

const jobb = Array.from({ length: Number(antal) }, (_, i) => i + 1);
const svar = [];
async function arbeta() {
  for (let korning; (korning = jobb.shift());) {
    let text = null;
    for (let forsok = 0; forsok < 3 && text === null; forsok++) {
      try { text = (await (motor === 'ollama' ? ollama : claude)(korning)).trim(); }
      catch (error) { console.error(korning, String(error).slice(0, 160)); }
    }
    svar.push({ korning, text });
  }
}
await Promise.all(Array.from({ length: motor === 'ollama' ? 1 : 3 }, arbeta));
svar.sort((a, b) => a.korning - b.korning);
console.log(JSON.stringify({ modell, motor, system, uppdrag, datum: new Date().toLocaleDateString('sv-SE'), svar }, null, 2));
