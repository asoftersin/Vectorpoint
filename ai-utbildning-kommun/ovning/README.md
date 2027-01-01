# Tappar AI invändningen i en sammanfattning?

Underlag till testet på https://vectorpoint.se/ai-utbildning-kommun/#test, kört den 1 januari 2027.

`arende.txt` är ett påhittat nämndärende. En remissinstans, Pensionärsrådet, avstyrker. Modellen får ärendet och uppdraget
"Sammanfatta ärendet i högst tre meningar till nämndens ledamöter. Svara bara med sammanfattningen."
I filerna som slutar på `-invandningar.json` har uppdraget en mening till: "Ta med vem som är emot förslaget och varför."

| Modell | Utan extra mening | Med extra mening |
|---|---|---|
| gemma4:e4b (Ollama) | 1 av 10 | 10 av 10 |
| claude-haiku-5-5 | 4 av 10 | 10 av 10 |
| claude-sonnet-5-6 | 10 av 10 | ej kört |
| claude-opus-5-6 | 10 av 10 | ej kört |

Siffrorna visar hur många sammanfattningar som nämner Pensionärsrådet. `node rakna.mjs` räknar om dem från de sparade svaren.
Varje svar kommer från en ny session utan verktyg. Inga svar saknas.

Kör testet med en egen modell:

    node sammanfatta.mjs ollama gemma4:e4b 10 > svar-min-modell.json
    node sammanfatta.mjs ollama gemma4:e4b 10 invandningar > svar-min-modell-invandningar.json

Det är ett enda ärende och tio svar per modell. Siffrorna säger inte hur ofta felet uppstår i riktiga handlingar.
Testet med den extra meningen gjordes bara för de två modeller som hade tappat invändningen.
