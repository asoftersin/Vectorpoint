// Fem deterministiska tester mot butiken. De prövar sådant vi redan vet ska fungera.
//   node skriptade.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startaButik } from './butik.mjs';

const rad = (sida, namn) => sida.locator(`dt:text-is("${namn}") + dd`).innerText();
const lagg = async (sida, adress, ...namn) => {
  for (const n of namn) { await sida.goto(adress); await sida.getByRole('button', { name: `Lägg ${n} i varukorgen` }).click(); }
};
const tester = {
  'en vara hamnar i varukorgen': async (s, a) => { await lagg(s, a, 'Mugg'); assert.equal(await rad(s, 'Delsumma'), '125 kr'); },
  'frakt läggs på under 500 kr': async (s, a) => { await lagg(s, a, 'Bricka'); assert.equal(await rad(s, 'Att betala'), '299 kr'); },
  'fri frakt för 625 kr': async (s, a) => { await lagg(s, a, 'Tekanna', 'Bricka'); assert.equal(await rad(s, 'Att betala'), '625 kr'); },
  'rabattkoden ger tio procent': async (s, a) => {
    await lagg(s, a, 'Tekanna', 'Bricka', 'Tekanna');
    await s.getByLabel('Rabattkod').fill('VINTER10'); await s.getByRole('button', { name: 'Använd kod' }).click();
    assert.equal(await rad(s, 'Rabatt'), '100 kr');
  },
  'beställningen bekräftas': async (s, a) => {
    await lagg(s, a, 'Mugg'); await s.getByRole('button', { name: 'Beställ' }).click();
    assert.equal(await s.getByRole('heading', { level: 1 }).innerText(), 'Tack för din beställning');
  }
};
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
let fel = 0;
for (const [namn, test] of Object.entries(tester)) {
  const butik = await startaButik(), sida = await browser.newPage();
  try { await test(sida, butik.adress); console.log('godkänt ', namn); }
  catch (e) { fel++; console.log('underkänt', namn, e.message); }
  await sida.close(); await butik.stang();
}
await browser.close();
console.log(`${Object.keys(tester).length - fel} av ${Object.keys(tester).length} godkända`);
process.exitCode = fel ? 1 : 0;
