# Vad kostar AI-modellen per kundärende?

[Vector Point AB](https://vectorpoint.se/) · Johan Studt · [Läs resultatet och alla priser](https://vectorpoint.se/vad-kostar-ai-agent/)

Tre Claude-modeller fick samma 60 fiktiva svenska kundärenden. Varje modell läste kundens meddelande, ett underlag och en handbok, valde ett beslut och skrev ett svar eller en intern anteckning. Vi sparade antalet tokens och räknade om dem till kronor.

## Resultat den 2 januari 2027

| Modell | Lästa tokens, snitt | Skrivna tokens, snitt | Öre per ärende | Lägst till högst | Kronor per 1 000 ärenden | Beslut som facit |
|---|---:|---:|---:|---:|---:|---:|
| Claude Haiku 5.5 | 3 362 | 882 | 0,8 | 0,6–1,2 | 8 | 59/60 |
| Claude Sonnet 5.6 | 3 305 | 398 | 11,2 | 9,0–16,2 | 112 | 59/60 |
| Claude Opus 5.6 | 3 303 | 367 | 21,8 | 18,0–31,5 | 218 | 59/60 |

Alla tre avvek i ärende 43. Underlaget säger att kortet kan frysas utan intyg, men handboken kräver ett intyg. Handboken skrevs efter facit och motsägelsen var vårt misstag. Modellerna lämnade över till en människa, vilket handbokens avsnitt 11 säger att de ska göra när två källor säger olika saker.

## Begränsningar

- Ärendena och handboken är påhittade. Riktiga ärenden kan vara längre.
- Varje modell fick varje ärende en gång, med ett anrop per ärende. En agent som söker i flera system gör fler anrop.
- Omkring 800 av de lästa tokens kommer från Claude Code, som testet kördes i.
- Kostnaden är beräknad med listpriserna i `priser.json`, utan rabatt för upprepad text. Körningen gjordes inom ett abonnemang.
- Svarstexterna är inte betygsatta. Modeller från OpenAI och Google är inte mätta.

## Filer

| Fil | Innehåll |
|---|---|
| `data/tokens-*.json` | Tokens, beslut, text och källor för varje ärende |
| `handbok.txt` | Den fiktiva handboken |
| `instruktion.txt` | Uppgiften som modellen fick |
| `priser.json` | Listpriser och valutakurs |
| `kor.mjs` | Kör ärendena från `../ai-kundtjanst-test/data/arenden.json` utan facit |
| `rakna.mjs` | Räknar om tokens till kronor och jämför besluten med facit |

## Kör själv

Node.js 20 eller senare räcker för att räkna om de sparade svaren.

```sh
node rakna.mjs
```

Ändra priserna i `priser.json` om leverantören byter pris. En ny mätning kräver Claude Code och använder ert abonnemang.

```sh
node kor.mjs claude-sonnet-5-6
```
