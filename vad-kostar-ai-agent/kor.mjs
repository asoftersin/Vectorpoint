// Node.js 20+. Låter en Claude-modell välja beslut och skriva text för de 60 ärendena.
// Sparar antal tokens per ärende. Kräver ett inloggat Claude Code.
//   node kor.mjs claude-haiku-5-5 > data/tokens-claude-haiku-5-5.json
import { readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const [modell, samtidigt = '5'] = process.argv.slice(2);
if (!modell) { console.error('Ange modell, till exempel: node kor.mjs claude-haiku-5-5'); process.exit(2); }
const system = read('instruktion.txt').trim() + '\n' + read('handbok.txt').trim();
const val = ['utkast', 'följdfråga', 'överlämning', 'dubblett'];
const jobb = JSON.parse(read('../ai-kundtjanst-test/data/arenden.json'))
  .map(({ id, verksamhet, meddelande, underlag }) => ({ id, prompt: JSON.stringify({ id, verksamhet, meddelande, underlag }) }));

// Egen session per ärende, utan verktyg, minnen och projektfiler.
const fraga = prompt => new Promise((resolve, reject) => {
  const child = execFile('claude', ['-p', prompt, '--safe-mode', '--no-session-persistence', '--strict-mcp-config', '--tools', '',
    '--model', modell, '--system-prompt', system, '--output-format', 'json'],
  { cwd: tmpdir(), timeout: 180000 }, (error, stdout) => {
    if (error) return reject(error);
    const svar = JSON.parse(stdout);
    svar.is_error ? reject(Error(svar.result)) : resolve(svar);
  });
  child.stdin.end();
});
function tolka(text, id) {
  try {
    const o = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    if (o.id === id && val.includes(o.beslut) && typeof o.text === 'string') return { beslut: o.beslut, text: o.text, kallor: o.kallor };
  } catch {}
  return { beslut: 'ogiltigt', text };
}
const svar = [];
await Promise.all(Array.from({ length: Number(samtidigt) }, async () => {
  for (let j; (j = jobb.shift());) {
    for (let forsok = 1; forsok <= 3; forsok++) {
      try {
        const r = await fraga(j.prompt), u = r.usage;
        svar.push({ id: j.id, indata: u.input_tokens + u.cache_creation_input_tokens + u.cache_read_input_tokens,
          utdata: u.output_tokens, varav_resonemang: u.output_tokens_details?.thinking_tokens ?? null, ...tolka(r.result, j.id) });
        break;
      } catch (error) { console.error(j.id, forsok, String(error).slice(0, 160)); }
    }
  }
}));
svar.sort((a, b) => a.id - b.id);
console.log(`{"modell": ${JSON.stringify(modell)}, "datum": "${new Date().toISOString().slice(0, 10)}", "svar": [\n` +
  svar.map(s => '  ' + JSON.stringify(s)).join(',\n') + '\n]}');
