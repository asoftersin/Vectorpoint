# Vector Point AB · Johan Studt

[Vector Point AB](https://vectorpoint.se/) hjälper företag i hela Sverige att automatisera manuellt arbete med AI. Johan Studt är AI-konsult med bas i Kungsbacka. Han kartlägger arbetsflöden [på plats hos er i Göteborg](https://vectorpoint.se/ai-konsult-goteborg/) eller [på distans i hela Sverige](https://vectorpoint.se/tjanster/).

## Vilket moment ska vi automatisera först?

Använd [arbetsbladet för kartläggning](ai-konsult-goteborg/arbetsblad.txt) för att jämföra ett vanligt ärende med ett undantag. Om en leverantör anger ett annat datum än det som står på orderraden, vem ska få godkänna ändringen? Se [exemplet med två leveransdatum](https://vectorpoint.se/ai-konsult-goteborg/#exempel) och [räkna på tiden för granskning](https://vectorpoint.se/ai-prototyp/#kalkyl).

[Arbetsblad för en intern workshop på 45 minuter](ai-prototyp/pilotbeslut.txt) hjälper er välja mellan tre projekt. Jämför tillgång till testdata, tid för granskning och vilka fel som ska stoppa en pilot. [Se ett exempel på ett beslut](https://vectorpoint.se/ai-prototyp/#prioritera).

[Kom igång med ert första AI-projekt](https://vectorpoint.se/ledning/). Här finns SCB:s siffror för vad svenska företag använder AI till, fem exempel på första projekt och ett verktyg för att jämföra idéer.

## Vad kostar det?

En första AI-prototyp kostar från 49 000 kr exkl. moms hos Vector Point. Priset är fast före start och ni äger kod, tester och dokumentation.

- [Vad kostar en AI-prototyp i Sverige?](https://vectorpoint.se/ai-prototyp/#pris)
- [Vad kostar en AI-agent för kundtjänst?](https://vectorpoint.se/vad-kostar-ai-agent/) Med uppmätt kostnad per ärende för tre Claude-modeller. [Metod, data och kod](vad-kostar-ai-agent/README.md).
- [Vad kostar AI för företag?](https://vectorpoint.se/vad-kostar-ai/)
- [AI-utbildning för företag](https://vectorpoint.se/ai-utbildning/) i ChatGPT, Copilot och Claude.

## Egen undersökning

[Vad säger 60 svenska kommuners AI-regler?](https://vectorpoint.se/kommuners-ai-policy/) Två AI-modeller läste 69 styrdokument åt oss den 2 januari 2027. I 27 av 60 kommuner säger reglerna att medarbetaren ska få utbildning eller rätt kunskap om AI. [Metod, kodbok och data](kommuners-ai-policy/README.md).

## Svenska arbetsprov och verktyg

- [Hur ofta missar AI att lämna över ett kundärende?](https://vectorpoint.se/ai-kundtjanst-test/) Fyra modeller bedömde 60 påhittade svenska kundärenden. [Testdata, alla beslut och kod](ai-kundtjanst-test/README.md).
- [Testa en supportagent](ai-agenter/test/README.md) med tolv fiktiva kundärenden, facit och ett lokalt testprogram i Node.js. [Prova i webbläsaren](https://vectorpoint.se/ai-agenter/#arbetsprov).
- [Granska en lokal körning av Gemma 4](https://vectorpoint.se/ai-agenter/#modelltest) på svenska supportärenden. [Sparade beslut](ai-agenter/test/gemma-svar.json) och [körbar kod](ai-agenter/test/kor-lokalt.mjs).
- [Jämför tre möjliga AI-projekt](https://vectorpoint.se/ai-prototyp/#kalkyl) med granskning och efterarbete inräknat. [Källkod för kalkylen](ai-prototyp/jamfor.js).
- [Granska en körning av lokal dokumentautomation](https://vectorpoint.se/lokal/#kvittotest) med 20 syntetiska kvitton, modellens sparade svar och facit.
- [Testa RAG i SharePoint](https://vectorpoint.se/saker-ai/#rag-test) med olika läsrätt, indragen åtkomst och frågor som saknar underlag.

## Website

Static GitHub Pages site for `vectorpoint.se`. Publish by pushing the checked
source to `main`; the existing Pages build and deployment publishes the root.

## Local development

```sh
npm ci
npm run preview
npm test
npm run test:browser
```

The browser suite starts its own preview server and blocks external requests,
so it never sends test bookings or analytics. It normally uses Playwright's
Chromium. To use a browser already installed in the environment:

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:browser
```

After a change is live, tell Bing and the other IndexNow engines which pages
changed. The script refuses URLs that are missing from the sitemap or not yet
published:

```sh
npm run indexnow -- /lokal/ /guider/
```

New film: add it to `filmer/filmer.json`, save the cover as
`assets/filmer/<slug>.webp` (432 × 768) and run `node scripts/filmer.mjs`. The
script writes `/filmer/` and the film section on the home page. `startsida` in
the same file decides which films the home page shows.

## The experience

The page has one primary next step: a first conversation with Johan. Eight
main sections carry the story: offer, services, films, optional examples, prototype offer, about, FAQ,
and contact. The founder and direct contact details sit beside the offer.
The hero has a short problem field that carries the visitor’s words into booking,
plus a direct booking link. Examples sit in a closed native disclosure; service
links to individual examples open it automatically. The four-step method grid
has been removed, leaving a short prototype offer and optional technical detail.

The page deliberately avoids parallel conversion journeys: no pilot selector, AI questionnaire, cost calculator, demo-or-drift switch,
floating document dock, or generated PM. The launch film assets and sources
remain in the repository but are not loaded on the page.

Safety commitments, tools and the QA pipeline live in the closed native
“Säkerhet, teknik och kvalitetssäkring” disclosure within the method section.
The pipeline has its own optional disclosure. Visitors can reach this detail
with a keyboard or without JavaScript. The contact section offers direct
booking first; writing a problem is optional behind a native disclosure.
Email and LinkedIn remain alternative contact routes.

## Content and claims

Use only claims Johan has supplied. The hero labels Stratsys, Prevas and
Chalmers as “Tidigare arbeten”, not clients; use the supplied local logo assets.
Do not invent testimonials, results, delivery times, response-time promises,
prices, a phone number, or free-service claims.

The first prototype has an agreed fixed price and scope before work begins.
The visitor owns code and documentation. Data handling, permissions and
external AI services must be agreed, without absolute residency claims.

Examples are marked as fictional wherever invented names or figures appear.
Their tabs are progressive enhancement: without JavaScript all examples are
readable. Keyboard arrows, Home and End select tabs; direct hashes select the
matching example. Hidden examples stop, and pause/replay controls work only
when scripting is available. Reduced motion shows the completed example.

## Booking and measurement

Booking links use `https://cal.com/johan-studt/15min`. With dialog support they
open the on-page calendar, loaded only on demand. A plain external link is
always available if embedding fails. Without JavaScript the links go directly
to Cal.com. The optional contact form carries the visitor's text into booking
or their mail program; no AI processes it.

Crosspost web analytics counts CTA clicks and contact intent. `bokning-klar` means the
embedded calendar emitted `bookingSuccessful`; other CTA events do not mean
confirmed bookings or sent emails. Cal.com remains the source of truth for
meetings. Never include visitor text in analytics event names.

Eleven guides show a question about the reader's own work above the steps
(`<slug>-jobb-topp`) and under the copied prompt (`<slug>-jobb-kopierat`, added
by `jobb.js`). Both lead to the offer card, where `<slug>-boka` opens Cal.com
with the guide's name as the meeting title. The guides link out to Cal.com, so
`bokning-klar` is never counted there; the title shows where a booking came from.

## Design and assets

The opening and main page share a warm paper canvas, dark ink and one brand-blue
booking action. The founder uses a white contact card with a large color portrait and readable contact details;
the previous-work strip uses
a quiet dividing rule. Services are editorial rows with direct links to the
relevant example or method; those links work without JavaScript. Demos, contact and footer use
dark panels. Navigation stays opaque and readable. Preserve responsive layout,
visible focus, native disclosures and reduced-motion support.

`assets/johan.jpg` is the full portrait; `assets/johan-portrait.jpg` is the crop
used on the site. `assets/brand/` holds the supplied logo variants. Keep the
local tool logos and prior-work logos rather than fetching them at runtime.

`launch-video/` contains the archived HTML launch-film source and rendering
scripts; `assets/launch/` contains its web encodes.
