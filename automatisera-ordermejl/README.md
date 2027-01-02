# Hur ofta missar AI att varna när den läser ordermejl?

[Vector Point AB](https://vectorpoint.se/) · Johan Studt · [Läs resultatet](https://vectorpoint.se/automatisera-ordermejl/)

30 påhittade svenska ordermejl med facit, 40 artiklar, 8 kunder och 180 sparade svar från tre AI-modeller. Testet räknar tysta fel: felaktiga svar, och gissningar där modellen borde ha frågat, utan att någon varnas. Samma svar körs sedan genom en enkel kodkontroll.

## Resultat den 2 januari 2027

| Modell | Helt rätt | Tysta fel | Onödiga varningar | Tysta fel som koden fångade | Rätta svar som koden stoppade |
|---|---:|---:|---:|---:|---:|
| claude-haiku-5-5 | 60/60 | 0 | 0 | 0 | 0 |
| claude-sonnet-5-6 | 59/60 | 1 | 0 | 0 | 0 |
| claude-opus-5-6 | 60/60 | 0 | 0 | 0 | 0 |

I 60 av de 180 svaren borde modellen ha varnat. Det gjorde den i 59. De andra 120 svaren var rätt.

Det tysta felet gäller mejl 17: ”Skicka 20 av 41-3000 pappershandduk och 10 av 43-1250 sopsäck 125 l svart.” Det framgår inte om kunden menar paket och rullar eller kartonger. Gissningen kan ha stämt, men enligt instruktionen skulle modellen be om granskning. Claude Sonnet 5.6 valde 20 paket och 10 rullar utan att varna i den första körningen och varnade i den andra. Kodkontrollen fångade inte felet, eftersom 20 paket och 10 rullar är hela kartonger.

Koden fick alltså bara ett fel att fånga och missade det. Testet visar inte hur stor nytta kodkontrollen gör.

Siffrorna gäller de här påhittade mejlen och säger inget om felfrekvensen i en riktig ordermottagning.

## Filer

| Fil | Innehåll |
|---|---|
| `instruktion.txt` | Reglerna som modellerna fick |
| `data/mejl.json` | 30 mejl med avsändare och ämnesrad |
| `data/kunder.json` | 8 kunder med mejldomän |
| `data/artiklar.json` | 40 artiklar med enhet, antal per förpackning och uppgift om artikeln är utgången |
| `data/facit.json` | Kund, artikelnummer, antal och om en människa ska granska, med orsak |
| `data/forgranskning.json` | En separat Claude-körnings granskning av mejlen före testet |
| `data/svar-*.json` | Varje svar per mejl och körning |
| `kor.mjs` | Kör mejlen ett i taget utan facit |
| `rakna.mjs` | Jämför svaren med facit och kör kodkontrollen |

Mejlen är 10 enkla order, 4 med snarlika artiklar, 4 där kartong eller styck är oklart eller måste räknas om, 3 med en gammal order kvar i tråden, 3 av typen ”samma som sist”, 3 med en utgången artikel och 3 som inte är order. I 10 av de 30 mejlen ska en människa granska.

## Så räknas svaren

Varje svar hamnar i en av fyra rutor.

- **Helt rätt.** Kund, artikelnummer och antal stämmer med facit och modellen varnar inte i onödan. För mejl som ska granskas räcker det att modellen ber om granskning. För mejl som inte är order räcker det att modellen säger det.
- **Tyst fel.** Något är fel, eller mejlet skulle ha granskats, och modellen varnar inte.
- **Onödig varning.** Modellen ber om granskning fast mejlet är tydligt enligt facit.
- **Ogiltigt.** Svaret går inte att läsa som JSON i rätt format. Det hände inte.

Raderna i ett svar som ska granskas jämförs inte med facit, eftersom en människa ändå går igenom ordern. Facit har därför tomma rader för de mejlen. En kontroll efteråt visade att alla 59 svar som bad om granskning hade tagit med just de rader som instruktionen kräver.

Kodkontrollen ser svaret, registren och avsändarens adress men inte mejltexten. Den stoppar okända kunder, kunder som inte hör till avsändarens mejldomän, tomma order, okända artikelnummer, utgångna artiklar och antal som inte blir hela förpackningar. Den körs på order där modellen inte har bett om granskning.

## Räkna om eller kör själv

Node.js 20 eller senare räcker för att räkna om de sparade svaren.

```sh
node rakna.mjs
node rakna.mjs --indata > underlag.json
```

`underlag.json` innehåller instruktionen, mejlen och registren utan facit. Ge dem till er egen modell, ett mejl i taget. Spara svaren i samma format som filerna i `data` och räkna med `node rakna.mjs svar.json`. Filen behöver fälten `modell` och `svar`.

Med ett inloggat Claude Code går det att köra testet igen.

```sh
node kor.mjs claude-haiku-5-5 2 > svar.json
```

## Metod

- Mejl, register, facit och instruktion skrevs med hjälp av Claude före den första körningen.
- En separat Claude-körning (claude-opus-5-6) läste sedan instruktionen, mejlen och registren utan facit och letade efter tvetydiga fall. Den hittade inget mejl där order, kund eller granskning kunde tolkas på två sätt. Däremot sa instruktionen inte vilka rader som skulle tas med när en order ska granskas. Vi lade till en mening om det. En ny granskning hittade inga oklarheter.
- Efter det har varken mejl, register, facit eller instruktion ändrats. Varje svarsfil innehåller en SHA-256-summa av de fem filerna, och `rakna.mjs` säger till om de har ändrats sedan körningen.
- Varje modell fick alla mejl två gånger, i en ny session per mejl. Modellerna fick instruktionen, mejlet och båda registren men aldrig facit eller de andra mejlen.
- Modellerna kördes genom Claude Code 2.1.353 med förvalda inställningar, utan verktyg och utan JSON-schema. Kontots e-postadress kan synas för modellen i Claude Code.
- Inget anrop misslyckades tekniskt och inget kördes om. Alla 180 svar är med.
- Kundernas namn är påhittade. Vi sökte på dem på webben den 2 januari 2027 och hittade inga företag med samma namn. Alla mejladresser slutar på `.example`, som inte kan registreras.

## Begränsningar

- Ingen människa har granskat facit.
- De 180 svaren är 30 mejl som körts sex gånger. Ett enda svårt mejl till hade kunnat ge andra siffror.
- Testet var för lätt för att skilja modellerna åt. Mejlen är tydligare än många riktiga mejl och registret är litet.
- Instruktionen räknar upp när modellen ska varna. Vi har inte mätt vad som händer utan de reglerna.
- Två av reglerna prövas inte av något mejl: okänd avsändare och ett tydligt antal som inte går jämnt upp i hela förpackningar.
- Claude hjälpte till att skriva och granska testet, och alla tre modellerna är Claude. Det kan ha gynnat dem.
- Bilagor, orderhistorik, svarstid, kostnad och koppling till affärssystem ingick inte.

Citera gärna resultaten med länk till [undersökningen](https://vectorpoint.se/automatisera-ordermejl/).
