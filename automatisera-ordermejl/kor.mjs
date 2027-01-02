// Node.js 20+. Kör ordermejlen ett i taget utan facit och sparar varje svar.
//   node kor.mjs claude-haiku-5-5 2 > data/svar-min-modell.json
// Kräver ett inloggat Claude Code.
import { readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fingeravtryck } from './rakna.mjs';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const [modell, antal = '2'] = process.argv.slice(2);
if (!modell) {
  console.error('Ange modell, till exempel: node kor.mjs claude-haiku-5-5 2');
  process.exit(2);
}
const instruktion = read('instruktion.txt').trim();
const [mejl, kunder, artiklar] = ['mejl', 'kunder', 'artiklar'].map(namn => JSON.parse(read(`data/${namn}.json`)));

// Egen session per mejl, utan verktyg, minnen och projektfiler.
const fraga = prompt => new Promise((resolve, reject) => {
  const child = execFile('claude', ['-p', prompt, '--safe-mode', '--no-session-persistence', '--strict-mcp-config', '--tools', '',
    '--model', modell, '--system-prompt', instruktion, '--output-format', 'json'],
  { cwd: tmpdir(), timeout: 180000 }, (error, stdout) => {
    if (error) return reject(error);
    const svar = JSON.parse(stdout);
    svar.is_error ? reject(Error(svar.result)) : resolve(svar.result);
  });
  child.stdin.end();
});

// Ett svar i fel format är modellens fel och räknas. Bara tekniska fel körs om.
function tolka(text, id) {
  try {
    const { order, kund, rader, granska, orsak, ...resten } = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    if (resten.id === id && typeof order === 'boolean' && typeof granska === 'boolean' && (kund === null || typeof kund === 'string') &&
      Array.isArray(rader) && rader.every(r => typeof r.artikel === 'string' && typeof r.antal === 'number'))
      return { order, kund, rader: rader.map(({ artikel, antal }) => ({ artikel, antal })), granska, orsak: String(orsak ?? '') };
  } catch {}
  return { ogiltigt: text };
}
const jobb = [];
for (let korning = 1; korning <= Number(antal); korning++) for (const m of mejl) jobb.push({ id: m.id, korning, prompt: JSON.stringify({ mejl: m, kunder, artiklar }) });
const svar = [];
async function arbeta() {
  for (let j; (j = jobb.shift());) {
    let text = null;
    for (let forsok = 0; forsok < 3 && text === null; forsok++) {
      try { text = await fraga(j.prompt); }
      catch (error) { console.error(j.id, j.korning, String(error).slice(0, 160)); }
    }
    svar.push({ id: j.id, korning: j.korning, ...(text === null ? { saknas: true } : tolka(text, j.id)) });
  }
}
await Promise.all(Array.from({ length: 4 }, arbeta));
svar.sort((a, b) => a.korning - b.korning || a.id - b.id);
console.log(`{"modell": ${JSON.stringify(modell)}, "datum": "${new Date().toISOString().slice(0, 10)}", "underlag": "${fingeravtryck()}", "svar": [\n` +
  svar.map(s => '  ' + JSON.stringify(s)).join(',\n') + '\n]}');
