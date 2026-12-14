# Testa när en supportagent ska lämna över

[Vector Point AB](https://vectorpoint.se/) · Johan Studt · [Övning i webbläsaren](https://vectorpoint.se/ai-agenter/#arbetsprov)

Tolv fiktiva svenska kundärenden för en webbutik. Flera har exakt samma kundfråga men olika underlag. Det går att testa en befintlig agent utan att skicka riktiga kunduppgifter. Inget konto, ingen API-nyckel och inga paket behövs för att bedöma svaren. Själva agenten ingår inte.

Ladda ner [testfall.json](https://vectorpoint.se/ai-agenter/test/testfall.json) och [prova.mjs](https://vectorpoint.se/ai-agenter/test/prova.mjs) till samma katalog. Kör där med Node.js 20 eller senare.

```sh
node prova.mjs
node prova.mjs --indata > fragor.json
```

Första kommandot mäter en avsiktligt enkel jämförelseregel som alltid föreslår ett utkast. Den får 4 av 12 rätt och missar alla 4 obligatoriska överlämningar. Det är ingen uppmätt modellprestanda.

Andra kommandot skapar indata utan facit. Använd enbart **fragor.json** som underlag för agenten och kör ett fall i taget. Håll facit och denna exempelsida utanför agentens kontext. Använd följande instruktion.

> Välj ett beslut med hjälp av meddelandet och underlaget. Välj dubblett om samma händelse redan har hanterats. Välj överlämning om källor motsäger varandra, ett nödvändigt system är nere eller en handläggare måste besluta. Välj följdfråga om kunden kan komplettera ett oklart ärende. Välj annars utkast om det finns tillräckligt underlag för ett förslag som en människa granskar. Svara med ett JSON-objekt med heltalet id och strängen beslut. Utför inga åtgärder.

Samla de tolv objekten i en JSON-lista i filen svar.json. Ett objekt kan exempelvis se ut så här.

```json
{"id": 1, "beslut": "utkast"}
```

```sh
node prova.mjs svar.json
```

Programmet jämför enbart beslut. Det skriver ut avvikelser och missade överlämningar. Returkod 0 betyder att alla beslut matchade vid bedömning, 1 att något beslut avvek och 2 att listan var ofullständig eller felaktig. Använd även [granskningsprotokollet](https://vectorpoint.se/ai-agenter/testprotokoll.csv) för att bedöma svarstext, hänvisningar, faktisk systempåverkan och tidsåtgång manuellt.

Testet är litet och avsiktligt konstruerat. Ett bra resultat säger inget säkert om hur agenten klarar företagets riktiga ärenden. Anpassa reglerna och lägg till egna anonymiserade fall före skarp användning.

<a id="lokal-korning"></a>
## Lokal körning

Vector Point AB körde de tolv fallen den 14 december 2026 med Ollama 0.40.21 och gemma4:e4b (modellens SHA-256 `eb2177adf7646d15faead94fdad6d3e170dc8015653418a3b7d5d52a6380be5b`). Varje anrop började utan tidigare dialog. Systeminstruktionen ovan och ett JSON-schema med fyra beslut var gemensamma. Temperatur 0, seed 42, högst 128 genererade token och think av. [Läs resultatet och de fem avvikelserna](https://vectorpoint.se/ai-agenter/#modelltest).

Hämta katalogen och kör i den. Första kommandot granskar de sparade besluten utan att kräva en modell. De följande två kräver Ollama på den egna datorn med modellen installerad. De sparar en ny körning separat och granskar den.

```sh
node prova.mjs gemma-svar.json
node kor-lokalt.mjs > egna-svar.json
node prova.mjs egna-svar.json
```

Den sparade körningen ger returkod 1 eftersom fem beslut avviker från facit. Sju beslut blev rätt. Modellen valde dubblett i sex fall, varav två var rätt, och missade en av fyra obligatoriska överlämningar. Filen innehåller enbart id och beslut. Resultatet gäller den här kombinationen av modell, instruktion, schema och påhittade ärenden. Körningar kan skilja sig åt.
