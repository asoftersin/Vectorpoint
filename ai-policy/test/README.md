# Ger AI-policyn besked?

Underlag till testet på https://vectorpoint.se/ai-policy/#test, kört den 2 januari 2027.

`policy.txt` är mallen från sidan, ifylld för ett påhittat företag. `policy-utkast.txt` är ett allmänt hållet utkast som vi skrev för jämförelsen.
Varje modell fick båda policyerna fem gånger per uppsättning situationer, i nya sessioner utan verktyg och med situationerna i olika ordning.

`situationer-nya.json` är skriven av Claude Opus 5.6, som inte hade sett någon av policyerna. Det finns inget avsett svar. Siffrorna på sidan kommer härifrån.
`situationer.json` har vi skrivit själva, med svaret vi hade tänkt oss. Alla tolv handlar om något som mallen har en regel för, så den uppsättningen gynnar mallen. Modellen ser inte det avsedda svaret.

Antal svar där modellen inte fick något tydligt besked:

| Modell | Nya situationer, mallen | Nya situationer, utkastet | Egna situationer, mallen | Egna situationer, utkastet |
|---|---|---|---|---|
| gemma4:e4b | 3 av 60 | 3 av 60 | 1 av 60 | 20 av 60 |
| claude-haiku-5-5 | 0 av 60 | 1 av 60 | 0 av 60 | 24 av 60 |
| claude-sonnet-5-6 | 0 av 60 | 40 av 60 | 0 av 60 | 34 av 60 |
| claude-opus-5-6 | 0 av 60 | 45 av 60 | 0 av 60 | 36 av 60 |
| Summa | 3 av 240 | 89 av 240 | 1 av 240 | 114 av 240 |

På de egna situationerna svarade modellerna som vi hade tänkt oss i 233 av 240 bedömningar med mallen och 97 av 240 med utkastet.

`node rakna.mjs` räknar om siffrorna från de sparade svaren. Inga svar saknas.

Kör testet med en egen modell eller er egen policy:

    node prova.mjs ollama gemma4:e4b policy.txt 5 situationer-nya.json > svar-min-modell-nya-policy.json

`forsta-versionen/` innehåller mallen som vi testade först och svaren på de egna situationerna: 232 av 240 som avsett och 3 oklara. Efter en granskning ändrade vi flera regler och körde om hela testet för mallen.

Begränsningar: vi har skrivit både mallen och utkastet. Claude Opus 5.6 skrev de nya situationerna och är också en av de fyra modellerna som svarade. Ett tydligt svar behöver inte vara rätt svar, och svaren varierade, bland annat om budgetarket. Testet säger inget om hur människor följer reglerna eller om de räcker juridiskt.
