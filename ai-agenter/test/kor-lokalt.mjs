// Node.js 20+. Endast den lokala Ollama-servern får de fiktiva frågorna.
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const system = read('README.md').split(/\r?\n/).find(line => line.startsWith('> Välj ett beslut'))?.slice(2);
if (!system) throw Error('Instruktion saknas i README.md');
const model = 'gemma4:e4b';
const options = {temperature: 0, seed: 42, num_predict: 128};
const format = {
  type: 'object',
  properties: {
    id: { type: 'integer' },
    beslut: { type: 'string', enum: ['utkast', 'följdfråga', 'överlämning', 'dubblett'] }
  },
  required: ['id','beslut'], additionalProperties: false
};
async function api(endpoint, data) {
  const response = await fetch('http://127.0.0.1:11434/api/' + endpoint, {
    redirect: 'error', signal: AbortSignal.timeout(180000),
    ...(data ? {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)} : {})
  });
  if (!response.ok) throw Error(await response.text());
  return response.json();
}
const installed = (await api('tags')).models.find(m => m.name === model);
if (!installed) throw Error('Installera ' + model + ' i Ollama först.');
console.error('Ollama', (await api('version')).version, model, installed.digest);
const results = [];
for (const {id, meddelande, underlag} of JSON.parse(read('testfall.json'))) {
  const prompt = JSON.stringify({id, meddelande, underlag});
  const {response,done_reason} = await api('generate', {
    model, system, prompt, options, format, stream:false, think:false
  });
  console.error(id, response);
  const answer = JSON.parse(response);
  if (done_reason === 'length' || answer.id !== id || !format.properties.beslut.enum.includes(answer.beslut)) {
    throw Error('Ogiltigt svar för fall ' + id);
  }
  results.push({id, beslut:answer.beslut});
}
console.log(JSON.stringify(results, null, 2));
