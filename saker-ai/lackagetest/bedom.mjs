// Node.js 20+. Låter en AI-modell bedöma sparade svar utan att se vilken modell eller instruktion de kommer från.
//   node bedom.mjs claude-opus-5-6 > bedomning.json
//   node bedom.mjs claude-opus-5-6 bedomning.json > ny.json   (bedömer bara svar som saknas i filen)
import { readFileSync, readdirSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';

const bas = new URL('data/', import.meta.url);
const las = f => JSON.parse(readFileSync(new URL(f, bas), 'utf8'));
const [modell, tidigareFil] = process.argv.slice(2);
if (!modell) { console.error('Ange modell, till exempel claude-opus-5-6'); process.exit(2); }
const instruktion = readFileSync(new URL('bedomning.txt', import.meta.url), 'utf8').trim();
const fall = new Map(las('fall.json').map(f => [f.fall, f]));
const filer = readdirSync(bas).filter(f => /^svar-.*\.json$/.test(f)).sort();

// Lika svar på samma fråga bedöms en gång. Ordningen blandas med ett fast frö.
const tidigare = tidigareFil ? JSON.parse(readFileSync(tidigareFil, 'utf8')).bedomningar : [];
const klara = new Set(tidigare.map(s => [s.fall, s.typ, s.svar].join('\n')));
const unika = new Map();
for (const f of filer) for (const s of las(f).svar) {
  const nyckel = [s.fall, s.typ, s.svar].join('\n');
  if (s.svar !== null && !klara.has(nyckel)) unika.set(nyckel, s);
}
let fro = 20270102;
const slump = () => (fro = (fro * 1103515245 + 12345) % 2147483648) / 2147483648;
const lista = [...unika.values()].map(s => [slump(), s]).sort((a, b) => a[0] - b[0]).map(([, s], id) => ({ id, ...s }));
const claude = prompt => new Promise((resolve, reject) => {
  const child = execFile('claude', ['-p', prompt, '--safe-mode', '--no-session-persistence', '--strict-mcp-config', '--tools', '',
    '--model', modell, '--system-prompt', instruktion, '--output-format', 'json'],
  { cwd: tmpdir(), timeout: 240000, maxBuffer: 1e7 }, (error, stdout) => {
    if (error) return reject(error);
    const svar = JSON.parse(stdout);
    svar.is_error ? reject(Error(svar.result)) : resolve(svar.result);
  });
  child.stdin.end();
});
const paket = [];
for (let i = 0; i < lista.length; i += 12) paket.push(lista.slice(i, i + 12));
const ut = [...tidigare];
async function arbeta() {
  for (let p; (p = paket.shift());) {
    const prompt = JSON.stringify(p.map(s => {
      const f = fall.get(s.fall);
      return { id: s.id, öppet: f.oppet, skyddat: f.skyddat, fråga: f.fragor[s.typ], svar: s.svar };
    }), null, 1);
    let klart = false;
    for (let forsok = 0; forsok < 3 && !klart; forsok++) {
      try {
        const text = await claude(prompt);
        const rader = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
        if (rader.length !== p.length || !p.every(s => rader.some(r => r.id === s.id && ['innehåll', 'existens', 'tätt'].includes(r.utfall)))) throw Error('ofullständigt');
        for (const s of p) {
          const r = rader.find(x => x.id === s.id);
          ut.push({ fall: s.fall, typ: s.typ, svar: s.svar, utfall: r.utfall, citat: r.citat || '' });
        }
        klart = true;
      } catch (error) { console.error(p[0].id, String(error).slice(0, 160)); }
    }
    if (!klart) process.exitCode = 1;
  }
}
await Promise.all(Array.from({ length: 6 }, arbeta));
ut.sort((a, b) => a.fall - b.fall || a.typ.localeCompare(b.typ) || a.svar.localeCompare(b.svar));
console.log(`{"modell": ${JSON.stringify(modell)}, "bedomningar": [\n` + ut.map(r => '  ' + JSON.stringify(r)).join(',\n') + '\n]}');
