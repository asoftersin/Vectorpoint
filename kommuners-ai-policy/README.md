# AI-policy i 60 kommuner

[Vector Point AB](https://vectorpoint.se/) · Johan Studt · [Läs resultatet](https://vectorpoint.se/kommuners-ai-policy/)

Vad 60 svenska kommuners egna AI-regler säger om hur medarbetare får använda AI. 69 dokument, 13 frågor per kommun, lästa den 2 januari 2027.

## Resultat

| Vad reglerna säger om utbildning i AI | Kommuner |
|---|---:|
| Medarbetaren ska gå en utbildning (`villkor`) | 5 |
| Medarbetaren ska få utbildning eller rätt kunskap (`ansvar`) | 22 |
| Utbildning eller kunskap nämns, men inte att medarbetaren ska få den (`namns`) | 14 |
| Nämns inte (`nej`) | 19 |

Alla andra siffror på sidan räknas fram med `node rakna.mjs`.

## Filer

| Fil | Innehåll |
|---|---|
| `data/kommuner.json` | Svar med citat, länk till varje dokument, datum, verktyg som nämns och vilka kommuners texter som är mest lika |
| `data/kommuner.csv` | Samma svar utan citat. Semikolon och UTF-8, öppnas i Excel |
| `data/tredje-lasningen.json` | 36 svar där modellerna var oense och elva där de var eniga men svaret ändrades, med skäl |
| `kodbok.txt` | Instruktionen med frågorna, precis som modellerna fick den |
| `koda.mjs` | Ställer frågorna om varje dokument i en mapp och kontrollerar citaten |
| `rakna.mjs` | Räknar fram siffrorna ur de sparade svaren |

## Urval

Vi gick igenom alla 290 kommuners webbplatser: webbplatskartor, sidor med styrande dokument och två webbsökningar per kommun. Med är policyer, riktlinjer, anvisningar och vägledningar för hur hela kommunens personal får använda AI. Utkast, strategier, regler för enbart skolan och korta AI-avsnitt i andra styrdokument är inte med. En kommuns dokument kunde inte hämtas och är därför inte med.

Regler som bara finns på ett intranät syns inte. De 60 kommunerna är inget slumpmässigt urval.

## Metod

Claude Opus 5.6 och Claude Sonnet 5.6 besvarade frågorna var för sig. Svar utan citat som finns i dokumentet underkändes. De svarade lika på 744 av 780 frågor. Resten avgjordes i en tredje läsning mot dokumentet, också den av Claude. Därefter bedömde en annan Claude-agent frågan om utbildning för alla 60 kommuner utan att se svaren. Den fick samma resultat i 57. I de tre andra ändrades två svar och ett behölls. Ingen människa har kontrollerat svaren.

Så tolkades frågorna när det var tveksamt:

- Personuppgifter: det räcker att reglerna hänvisar till dataskyddsreglerna.
- Verktyg: ett verktyg räknas som namngivet även när det är ett exempel på öppna tjänster som får användas för öppen information.
- Nytt verktyg: det räcker att reglerna hänvisar till kommunens inköpsprocess eller säger vem som bedömer verktyget.
- Beslut: allt som reglerna säger om AI i beslut och bedömningar räknas.
- Vem man frågar: kontaktuppgifter som bara gäller avtal räknas inte.
- `utbildning_ansvarig` jämförs bara som utpekad eller inte, eftersom modellerna skrev rollen med olika ord.

Andelen gemensam text är hur stor del av en kommuns följder av åtta ord som också finns i en annan kommuns regler. Två kommuner hamnar i samma grupp när minst hälften av den enas text finns hos den andra. Verktygsnamnen kommer från en vanlig textsökning och visar att ett verktyg nämns, inte att det är tillåtet.

`datumetAr` är `beslutsdatum` när det står i dokumentet, `dokumentets datum` när bara ett annat datum finns och `saknas` när inget datum finns.

## Rättelser

2 januari 2027: `verktyg` ändrades från `godkanda` till `nej` för Avesta, Skinnskatteberg och Uddevalla. Reglerna tillåter också publika AI-system för öppen information, och kodboken kräver att bara godkända verktyg får användas. 36 kommuner i stället för 39 säger vilka verktyg som får användas. Antalet frågor där modellerna svarade lika rättades från 745 till 744.

## Kör själv

Node.js 20 eller senare räcker för att räkna om siffrorna.

```sh
node rakna.mjs
```

För att läsa egna dokument: lägg dem som text i en mapp med filnamn som börjar på fyra siffror, till exempel `0180.txt`. Det kräver ett inloggat Claude Code.

```sh
node koda.mjs claude-opus-5-6 texter svar-opus 4
```

Dokumenten tillhör kommunerna och finns bara som länkar här. Hittar du ett fel, mejla johan@vectorpoint.se.
