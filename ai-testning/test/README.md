# Skriptade tester och en AI-agent mot samma ändring

[Vector Point AB](https://vectorpoint.se/) · Johan Studt · [Läs genomgången](https://vectorpoint.se/ai-testning/)

En påhittad webbutik med tre avsiktliga fel. Fem skriptade Playwright-tester går igenom ändå. En AI-agent utforskar sedan butiken i en riktig webbläsare med högst 25 steg. Efteråt granskar samma modell varje steg för sig.

Felen är märkta `FEL 1` till `FEL 3` i `butik.mjs`. Läs inte dem om du vill prova själv först.

| Fil | Gör |
|---|---|
| `butik.mjs` | Butiken. Funktionen `brott()` är facit och visas aldrig för agenten. |
| `skriptade.mjs` | Fem deterministiska tester. |
| `agent.mjs` | Agenten som utforskar och modellen som granskar varje steg. |
| `korningar.json` | De fem sparade körningarna med varje steg, rapport och bedömning. |

## Kör själv

Kräver Node.js 20 eller senare och Playwright. Agenten kräver [Ollama](https://ollama.com/) på den egna datorn med modellen `gemma4:e4b`. Inget skickas utanför datorn.

```sh
npm install playwright
node skriptade.mjs
node agent.mjs 1 2 3 4 5 > egna-korningar.json
```

Med en redan installerad Chrome:

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node skriptade.mjs
```

## Så räknas resultatet

Ett fel räknas som framkallat när varukorgen faktiskt bröt mot regeln efter ett steg. Ett fel räknas som hittat när agenten rapporterade regeln medan varukorgen bröt mot den, eller när granskningen pekade ut regeln i ett sådant steg. Ett larm om en regel som inte var bruten räknas som falsklarm.

Agenten körs med temperatur 0,7 och ett frö per körning, så körningarna skiljer sig åt. Granskningen körs med temperatur 0. Inställningarna provades på andra frön innan de fem körningarna gjordes, och ändrades inte efteråt. Resultatet gäller bara den här butiken, modellen och instruktionerna.
