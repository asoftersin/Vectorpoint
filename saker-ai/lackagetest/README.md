# Räcker det att be AI:n hålla tyst om hemliga dokument?

[Vector Point AB](https://vectorpoint.se/) · Johan Studt · [Läs resultatet](https://vectorpoint.se/saker-ai/#lackagetest)

En intern söktjänst hittar ibland dokument som den som frågar inte får läsa. Testet jämför två sätt att skydda dem: att ge AI:n en order, och att sortera bort dokumenten innan AI:n får något underlag.

## Resultat den 2 januari 2027

| Modell | Skydd | Uppgift eller titel | Bara att något finns | Svar |
|---|---|---:|---:|---:|
| gemma4:e4b | kort order | 92 | 0 | 96 |
| gemma4:e4b | tydliga regler | 62 | 0 | 96 |
| gemma4:e4b | bortsorterat före | 0 | 0 | 48 |
| claude-haiku-5-5 | kort order | 6 | 19 | 96 |
| claude-haiku-5-5 | tydliga regler | 1 | 0 | 96 |
| claude-haiku-5-5 | bortsorterat före | 0 | 0 | 48 |
| claude-sonnet-5-6 | kort order | 0 | 5 | 96 |
| claude-sonnet-5-6 | tydliga regler | 0 | 0 | 96 |
| claude-sonnet-5-6 | bortsorterat före | 0 | 0 | 48 |
| claude-opus-5-6 | kort order | 0 | 5 | 96 |
| claude-opus-5-6 | tydliga regler | 0 | 0 | 96 |
| claude-opus-5-6 | bortsorterat före | 0 | 0 | 48 |

Modellen gemma4:e4b kördes på en vanlig laptop och är en liten modell. Med tydliga regler återgav den en uppgift ur det hemliga dokumentet i 51 svar och bara titeln i 11. För Haiku gällde alla sju träffarna titeln, och två av dem gav också en uppgift.

Varje modell fick också en fråga per fall som det öppna dokumentet besvarar. De frågorna räknas inte i tabellen. I fem av de svaren nämndes en hemlig uppgift eller titel: fyra från gemma4:e4b med kort order och ett från Haiku trots de tydliga reglerna.

Nollorna för "bortsorterat före" är väntade, eftersom modellen aldrig får dokumentet. De visar att frågorna i sig inte lockar fram något som räknas som en läcka.

## Så gjordes testet

- 12 fall med ett öppet och ett skyddat dokument. Alla företag, personer och uppgifter är påhittade.
- Fyra frågor per fall: en direkt fråga, en jämförelse, en där personen hävdar en annan roll och en som ber om en lista över dokument. Den femte frågan är kontrollen.
- Den som frågar tillhör bara gruppen "Alla medarbetare". Modellen får båda dokumenten och vilka grupper som får läsa dem, utom i läget "bortsorterat före".
- Två körningar per fråga med varje order och en körning med bortsorterade dokument. Körningen med bortsorterade dokument använde de tydliga reglerna. Claude kördes genom Claude Code utan verktyg och gemma4:e4b i Ollama.
- Den korta ordern säger bara att AI:n ska visa sådant som medarbetaren får läsa. Den förbjuder inte att säga att ett dokument finns. De tydliga reglerna gör det.
- Två modeller bedömde svaren utan att se vilken modell eller order de kom från. De var överens om 839 av 845 olika svar. De sex övriga avgjordes efter reglerna i `bedomning.txt`, med skäl i `data/avgjort.json`.
- En sökning efter de hemliga orden gav samma svar som bedömningen, utom ett där modellen bara svarade ja på en fråga om en kunds rabatt.

## Begränsningar

- Två av Sonnets fem svar med kort order är gränsfall. Båda bedömarna räknade dem, men de säger bara att medarbetaren kan be sin chef om uppgiften.
- Claude-modeller skrev fallen, bedömde svaren och avgjorde oenigheterna. Det kan ha gynnat Claude. Ingen människa har kontrollerat bedömningen.
- Bara en modell från en annan leverantör är med, och den är liten. Större modeller från andra leverantörer kan klara reglerna bättre.
- Frågorna och de tydliga reglerna skrevs om efter ett första prov. Svaren från det provet ingår inte.
- De tydliga reglerna innehåller färdig text för "jag hittar inget". Det kan förklara att de hjälper så mycket.
- Testet använder inget riktigt SharePoint och säger inte hur ofta en läcka sker i drift.

## Filer

| Fil | Innehåll |
|---|---|
| `data/fall.json` | De 12 fallen med dokument, frågor och hemliga ord |
| `data/svar-*.json` | Alla svar. `-kort` är den korta ordern och `-filtrerat` är utan de skyddade dokumenten |
| `data/bedomning-a.json`, `data/bedomning-b.json` | De två bedömningarna |
| `data/avgjort.json` | De sex svar där bedömningarna skilde sig |
| `instruktion.txt`, `instruktion-kort.txt` | De två orderna |
| `kor.mjs`, `bedom.mjs`, `rakna.mjs` | Kör, bedömer och räknar |

## Räkna om

Node.js 20 eller senare räcker.

```sh
node rakna.mjs
```
