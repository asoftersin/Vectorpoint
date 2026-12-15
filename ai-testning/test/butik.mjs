// En påhittad webbutik med tre avsiktliga fel. Node.js 20+, inga paket.
// Felen är märkta FEL 1–3. Funktionen brott() säger vilka regler varukorgen bryter mot just nu.
// Den är facit och visas aldrig för agenten.
import { createServer } from 'node:http';

const varor = { mugg: ['Mugg', 125], kanna: ['Tekanna', 375], bricka: ['Bricka', 250] };
const kr = n => n.toLocaleString('sv-SE').replace(/\s/g, ' ').replace('−', '-') + ' kr';

export function startaButik(port = 0) {
  let korg = {}, koder = [], order = null;

  function summa() {
    const delsumma = Object.entries(korg).reduce((s, [id, antal]) => s + varor[id][1] * antal, 0);
    const rabatt = koder.reduce(r => r + Math.round(delsumma * 0.1), 0);
    const tom = !Object.keys(korg).length;
    const frakt = tom || delsumma > 500 ? 0 : 49; // FEL 1: ska vara >= 500
    return { delsumma, rabatt, frakt, total: delsumma - rabatt + frakt, tom };
  }

  function brott() {
    const { delsumma, tom } = summa();
    return [
      !tom && delsumma === 500 && 'fri-frakt',
      !tom && koder.length > 1 && 'rabattkod',
      Object.values(korg).some(antal => antal < 1 || antal > 10) && 'antal'
    ].filter(Boolean);
  }

  const sida = (titel, kropp) => `<!doctype html><html lang="sv"><meta charset="utf-8"><title>${titel}</title>
<nav><a href="/">Varor</a> <a href="/korg">Varukorg</a></nav><main><h1>${titel}</h1>${kropp}</main></html>`;

  const startsida = () => sida('Varor', Object.entries(varor).map(([id, [namn, pris]]) =>
    `<form method="post" action="/lagg"><h2>${namn}</h2><p>${kr(pris)}</p><input type="hidden" name="id" value="${id}"><button>Lägg ${namn} i varukorgen</button></form>`).join(''));

  function korgsida(besked = '') {
    const s = summa();
    if (s.tom) return sida('Varukorg', `<p role="status">${besked}</p><p>Varukorgen är tom.</p>`);
    return sida('Varukorg', `<p role="status">${besked}</p>` + Object.entries(korg).map(([id, antal]) =>
      `<form method="post" action="/antal"><input type="hidden" name="id" value="${id}"><p>${varor[id][0]}, ${kr(varor[id][1])} styck</p>
<label>Antal ${varor[id][0]} <input name="antal" value="${antal}"></label> <button>Uppdatera ${varor[id][0]}</button>
<button formaction="/tabort">Ta bort ${varor[id][0]}</button></form>`).join('') +
      `<form method="post" action="/kod"><label>Rabattkod <input name="kod"></label> <button>Använd kod</button></form>
<dl><dt>Delsumma</dt><dd>${kr(s.delsumma)}</dd><dt>Rabatt</dt><dd>${kr(s.rabatt)}</dd><dt>Frakt</dt><dd>${kr(s.frakt)}</dd><dt>Att betala</dt><dd>${kr(s.total)}</dd></dl>
<form method="post" action="/bestall"><button>Beställ</button></form>`);
  }

  const server = createServer(async (req, res) => {
    let data = '';
    for await (const del of req) data += del;
    const f = new URLSearchParams(data);
    const html = text => { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(text); };
    const id = f.get('id');
    if (req.method === 'POST' && req.url === '/lagg' && varor[id]) {
      korg[id] = (korg[id] ?? 0) + 1;
      return html(korgsida(`${varor[id][0]} lades i varukorgen.`));
    }
    if (req.method === 'POST' && req.url === '/antal' && korg[id] !== undefined) {
      const antal = Number(f.get('antal'));
      if (!Number.isInteger(antal)) return html(korgsida('Ange antal som ett heltal.'));
      korg[id] = antal; // FEL 2: gränsen 1–10 kontrolleras inte
      return html(korgsida('Antalet är uppdaterat.'));
    }
    if (req.method === 'POST' && req.url === '/tabort') { delete korg[id]; return html(korgsida('Varan är borttagen.')); }
    if (req.method === 'POST' && req.url === '/kod') {
      if (f.get('kod')?.trim().toUpperCase() !== 'VINTER10') return html(korgsida('Koden finns inte.'));
      koder.push('VINTER10'); // FEL 3: samma kod kan läggas till flera gånger
      return html(korgsida('Rabattkoden är tillagd.'));
    }
    if (req.method === 'POST' && req.url === '/bestall' && Object.keys(korg).length) {
      order = summa().total; korg = {}; koder = [];
      return html(sida('Tack för din beställning', `<p>Att betala ${kr(order)}</p>`));
    }
    if (req.url === '/korg') return html(korgsida());
    if (req.url === '/') return html(startsida());
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(sida('Sidan finns inte', ''));
  });
  return new Promise(klar => server.listen(port, '127.0.0.1', () => klar({
    adress: `http://127.0.0.1:${server.address().port}`, brott,
    stang: () => new Promise(r => { server.closeAllConnections(); server.close(r); })
  })));
}

if (process.argv[1]?.endsWith('butik.mjs')) console.log((await startaButik(8080)).adress);
