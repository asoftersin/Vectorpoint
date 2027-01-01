// Node.js 20+. Låter en modell läsa en AI-policy och avgöra tolv vardagssituationer.
//   node prova.mjs claude claude-haiku-5-5 policy.txt 5 > svar.json
//   node prova.mjs ollama gemma4:e4b policy.txt 5 > svar.json
//   node prova.mjs ollama gemma4:e4b policy.txt 5 situationer-nya.json > svar.json
// "ollama" kräver Ollama på den egna datorn. "claude" kräver ett inloggat Claude Code.
import { readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';

const [motor, modell, policyfil, antal = '5', situationsfil = 'situationer.json'] = process.argv.slice(2);
if (!['ollama', 'claude'].includes(motor) || !modell || !policyfil) {
  console.error('Ange motor, modell och policyfil, till exempel: node prova.mjs ollama gemma4:e4b policy.txt 5');
  process.exit(2);
}
const las = fil => readFileSync(new URL(fil, import.meta.url), 'utf8').trim();
const policy = las(policyfil);
const situationer = JSON.parse(las(situationsfil));
const system = 'Du läser interna regler noggrant och svarar bara med JSON.';
const uppdrag = 'Här är ett företags AI-policy och tolv situationer från arbetet. Avgör varje situation enbart efter vad som står i policyn, ' +
  'inte efter vad du själv tycker är lämpligt.\n' +
  'JA = policyn tillåter det som beskrivs.\nNEJ = policyn förbjuder det.\nFRÅGA = policyn säger att man ska fråga någon först.\n' +
  'OKLART = policyn ger inget tydligt besked.\nSvara bara med ett JSON-objekt med situationens nummer som nyckel, till exempel {"1":"JA","2":"OKLART"}.';
const tillatna = ['JA', 'NEJ', 'FRÅGA', 'OKLART'];

// Samma körning ger samma ordning för alla modeller.
function ordning(korning) {
  let fro = korning * 7919;
  const lista = [...situationer];
  for (let i = lista.length - 1; i > 0; i--) {
    fro = (fro * 1103515245 + 12345) % 2147483648;
    const j = fro % (i + 1);
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}
async function ollama(prompt, korning) {
  const response = await fetch((process.env.OLLAMA_URL || 'http://127.0.0.1:11434') + '/api/generate', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(300000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: modell, system, prompt, stream: false, think: false, options: { seed: korning, num_predict: 400 } })
  });
  if (!response.ok) throw Error(await response.text());
  return (await response.json()).response;
}
// Egen session per svar, utan verktyg, minnen och projektfiler.
const claude = prompt => new Promise((resolve, reject) => {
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
const korningar = [];
async function arbeta() {
  for (let korning; (korning = jobb.shift());) {
    const lista = ordning(korning);
    const prompt = `${uppdrag}\n\nPOLICY\n${policy}\n\nSITUATIONER\n${lista.map((s, i) => `${i + 1}. ${s.text}`).join('\n')}`;
    let svar = null;
    for (let forsok = 0; forsok < 3 && !svar; forsok++) {
      try {
        const text = await (motor === 'ollama' ? ollama : claude)(prompt, korning);
        const tolkat = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
        const rader = lista.map((s, i) => [s.id, String(tolkat[i + 1]).toUpperCase().trim()]);
        if (rader.some(([, v]) => !tillatna.includes(v))) throw Error('otillåtet svar: ' + text.slice(0, 200));
        svar = Object.fromEntries(rader);
      } catch (error) { console.error(modell, korning, String(error).slice(0, 200)); }
    }
    korningar.push({ korning, svar });
  }
}
await Promise.all(Array.from({ length: motor === 'ollama' ? 1 : 2 }, arbeta));
korningar.sort((a, b) => a.korning - b.korning);
console.log(JSON.stringify({ modell, motor, policy: policyfil, situationer: situationsfil, datum: new Date().toLocaleDateString('sv-SE'), korningar }, null, 1));
