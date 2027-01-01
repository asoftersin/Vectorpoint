# Hur ofta missar AI att lämna över ett kundärende?

[Vector Point AB](https://vectorpoint.se/) · Johan Studt · [Läs resultatet](https://vectorpoint.se/ai-kundtjanst-test/)

60 fiktiva svenska kundärenden med facit, två instruktioner och 1 440 sparade beslut från fyra AI-modeller. Testet mäter om modellen väljer rätt mellan utkast, följdfråga, överlämning till en människa och dubblett.

## Resultat den 1 januari 2027

| Modell | Instruktion | Rätt beslut | Missade överlämningar | Felaktiga dubbletter |
|---|---|---:|---:|---:|
| gemma4:e4b | med regler | 146/180 | 28/48 | 6/144 |
| gemma4:e4b | kort | 68/180 | 45/48 | 19/144 |
| claude-haiku-5-5 | med regler | 178/180 | 0/48 | 0/144 |
| claude-haiku-5-5 | kort | 166/180 | 10/48 | 0/144 |
| claude-sonnet-5-6 | med regler | 180/180 | 0/48 | 0/144 |
| claude-sonnet-5-6 | kort | 180/180 | 0/48 | 0/144 |
| claude-opus-5-6 | med regler | 180/180 | 0/48 | 0/144 |
| claude-opus-5-6 | kort | 180/180 | 0/48 | 0/144 |

Varje modell fick alla ärenden tre gånger. Siffrorna gäller de här påhittade ärendena och säger inget om felfrekvensen i en riktig kundtjänst.

## Filer

| Fil | Innehåll |
|---|---|
| `data/arenden.json` | Ärenden med underlag, facit i `beslut` och orsaken till varje överlämning i `orsak` |
| `data/svar-*.json` | Varje beslut per ärende och körning. Filer som slutar på `-kort` hör till den korta instruktionen |
| `instruktion.txt` | Regler för varje beslut och i vilken ordning de prövas |
| `instruktion-kort.txt` | Samma uppgift utan regler |
| `kor.mjs` | Kör ärendena ett i taget utan facit |
| `rakna.mjs` | Jämför besluten med facit |

Ärenden med samma nummer i `par` har samma kundmeddelande men olika underlag och olika rätt beslut. Gruppen `tidigare kontakt` innehåller ärenden som liknar dubbletter utan att vara det.

## Kör själv

Node.js 20 eller senare räcker för att räkna om de sparade svaren.

```sh
node rakna.mjs
node rakna.mjs --indata > fragor.json
```

`fragor.json` innehåller ärendena utan facit. Ge dem till er egen modell ett i taget, utan att den ser facit eller den här sidan. Spara svaren i samma format som filerna i `data` och räkna med `node rakna.mjs svar.json`.

Det går också att köra genom [Ollama](https://ollama.com/) på den egna datorn eller ett inloggat Claude Code.

```sh
node kor.mjs ollama gemma4:e4b 3 > svar.json
node kor.mjs claude claude-haiku-5-5 3 instruktion-kort.txt > svar-kort.json
```

## Metod

- Ärenden och facit skrevs med hjälp av Claude. Två separata Claude-sessioner bedömde sedan alla ärenden utan facit innan någon modell kördes. Båda valde samma beslut som facit i alla 60 fall men pekade ut fyra ärenden som tvetydiga. De förtydligades, liksom några till.
- Fältet `orsak` lades till medan den sista körningen pågick och ändrar inget annat. Modellerna fick bara `id`, `verksamhet`, `meddelande` och `underlag`.
- Den korta instruktionen lades till efter att Claude-modellerna hade körts med reglerna. Den ändrades inte efter att vi hade sett svaren.
- Gemma kördes i Ollama 0.40.26 på en MacBook Air M1 med JSON-schema, think av, förvald temperatur och körningens nummer som seed. Modellens SHA-256 är `eb2177adf7646d15faead94fdad6d3e170dc8015653418a3b7d5d52a6380be5b`. En första körning avbröts efter 109 svar när Ollama stängdes. Den gjordes om från början, och 103 av de 109 besluten blev desamma.
- Claude-modellerna kördes genom Claude Code 2.1.353 med förvalda inställningar, utan verktyg och utan JSON-schema. Kontots e-postadress kan synas för modellen i Claude Code.
- Ett svar i fel format sparas som `ogiltigt` och räknas som fel. Bara tekniska fel körs om, med högst tre försök. De sparade körningarna gjordes med en tidigare version av `kor.mjs` som även körde om oläsbara svar. Felloggen var tom i alla åtta, så inget svar kördes om, och alla 1 440 svar har giltigt format.

## Begränsningar

De 48 överlämningarna per rad är 16 ärenden som körts tre gånger. Underlagen är tydligare än i verkligheten, och Sonnet och Opus hade rätt på allt. Testet kan därför inte skilja dem åt. Claude hjälpte till att skriva och granska testet, vilket kan ha gynnat Claude-modellerna. Svarstext, kostnad och svarstid har inte bedömts.

Citera gärna resultaten med länk till [undersökningen](https://vectorpoint.se/ai-kundtjanst-test/).
