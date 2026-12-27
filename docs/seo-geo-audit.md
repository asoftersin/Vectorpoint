# SEO/GEO gap report: vectorpoint.se

Audited against [`docs/seo-geo-dod.md`](seo-geo-dod.md), Sections 1–5. Repo state `2db2f54` (main, 2026-12-15). Read-only audit: no site code was changed.

**Verdict: BLOCKED.** FAIL: GEO-03, SCH-03, ONP-01, ONP-02. PARTIAL: GEO-02, GEO-05, SCH-01, TECH-01, TECH-04, TECH-05, LOC-02. PASS: GEO-01, GEO-04, GEO-06, SCH-02, SCH-04, TECH-02, TECH-03, ONP-03, ONP-04, LOC-01, LOC-03.

**How it was checked.** The site is static GitHub Pages with no build step, so each `*/index.html` is the HTML that is served without JS. A stdlib Python parser ran over all 25 HTML files, and the files were also served locally (`python3 -m http.server`) and fetched with `curl` to check status codes, the sitemap and links. The live site could not be reached from the audit environment (network policy), so www/HTTP redirects, real response headers and Core Web Vitals are marked NOT TESTABLE. `npm test` passes as-is (122 checks).

## Prioritized gaps

Priority is the impact on search and AI retrieval, weighed against the effort to fix it.

### P1: fix first

| # | DoD ID | Gap | Where | Missing |
|---|---|---|---|---|
| 1 | ONP-01 | 16 of 23 titles fall outside 50–60 chars (15 too long, up to 83; `/banan/` 46). 14 of 23 descriptions fall outside 120–155. No title uses the DoD brand suffix. | All `*/index.html` `<title>`/`<meta name="description">`. Worst: `spel/` 83, `rea/` 79, `agent/` 78, `appar/` 70, `guider/` 70; desc `cora/` 177, `banan/` 172, `appar/` 171 | Lengths within limits; the brand suffix needs a decision (see TODO_VERIFY) |
| 2 | ONP-01 | Twitter card tags exist only on `/`. | All 22 subpages | `twitter:card`, `twitter:title`, `twitter:description`, `twitter:image` |
| 3 | GEO-03 | No page has a 40–60-word answer-first summary directly under the H1. Service pages open with 34–39 words, and article and guide pages open with the byline. | Service: `index.html` (34), `tjanster/` (37), `ai-konsult-goteborg/` (36), `ai-prototyp/` (39), `saker-ai/` (38), `ai-agenter/` (37). Articles: `valja-ai-konsult/`, `ai-forordningen/`, `ai-testning/` (34–35 after the byline). Guides: 17–38. `guider/` 18 | A 40–60-word BLUF (what, for whom, outcome) placed under the H1, before or after the byline |
| 4 | SCH-03 | `dateModified` is missing on 13 article routes. | `agent/ ai-testning/ appar/ astra/ banan/ cora/ lon/ modell/ mote/ prenumeration/ rea/ spel/ tolk/` | `dateModified` in the TechArticle JSON-LD |
| 5 | SCH-03 | Service pages carry no `Service` markup. | `saker-ai/index.html`, `ai-agenter/index.html` (TechArticle only) | `Service` with `provider` → `#organization` |
| 6 | ONP-02 | The homepage heading outline breaks. The footer uses styling-only headings, and the booking dialog adds an H2/H3 after the footer. | `index.html` L855 `<h3>Sidan</h3>`, L871 `<h3>Kontakt</h3>`, L897 `<h2 class="book__title">`, L924 `<h3>` | Footer titles as non-heading elements; the dialog headings kept out of the page outline (or the dialog moved before the footer) |

### P2: entity graph and identity

| # | DoD ID | Gap | Where | Missing |
|---|---|---|---|---|
| 7 | SCH-01 | There is no `<url>#webpage` node on 20 of 23 routes. 14 TechArticles and most BreadcrumbLists have no `@id`. No article has `mainEntityOfPage` or `isPartOf`. | All routes except `tjanster/`, `ai-prototyp/`, `ai-konsult-goteborg/` | A WebPage `@id` per page linked to `#website`, plus `@id`/`mainEntityOfPage` on articles |
| 8 | SCH-01 | The same `@id` carries conflicting values. Organization `name` is "Vectorpoint" on `/` (`index.html` L39) and "Vector Point AB" in every subpage reference. `#utbud` (OfferCatalog) is defined twice with different content. | `index.html` L39, L79; `tjanster/index.html` L39 | One name per `@id`; one canonical definition of `#utbud` |
| 9 | LOC-02 | The 13 guide pages have no footer: no legal name, org.nr, location or contact. They also have no site nav. | `agent/ appar/ astra/ banan/ cora/ lokal/ lon/ modell/ mote/ prenumeration/ rea/ spel/ tolk/` | The same footer identity block as the other 10 pages |
| 10 | GEO-02 | Deviations in `llms.txt` format and coverage. | `llms.txt`: H1 `# Vector Point AB (Vectorpoint)`; line 18 has no `: description`; line 20 has 3 links in one bullet; no contact link (`/#kontakt`); no proof/case group | Spec-shaped bullets, a contact bullet, and the H1 brand decision |

### P3: hygiene

| # | DoD ID | Gap | Where | Missing |
|---|---|---|---|---|
| 11 | TECH-04 | A non-page returns 200 with no noindex. | `launch-video/composition.html` | `<meta name="robots" content="noindex, follow">` (or exclude it from the deploy) |
| 12 | TECH-04 | GitHub Pages serves repo internals publicly because of `.nojekyll` and no exclusions. | `/CLAUDE.md`, `/README.md`, `/docs/**`, `/scripts/*.mjs`, `/package.json`, `launch-video/*` | Exclusion from the deployed site. `X-Robots-Tag` can't be set on Pages. Note: this report and the DoD will be public too once merged |
| 13 | TECH-05 | Raster images where WebP/AVIF would fit. The portrait is 94 KB for a 56–64 px display. | `index.html` L291–293 `assets/clients/{stratsys,prevas,chalmers}.png`; L820, L893 `assets/johan-portrait.jpg` | WebP versions; a small portrait thumbnail |
| 14 | GEO-05 | Steps and comparisons built as divs or JS. | Vägvisare `div.vp-panel` flows in `valja-ai-konsult/` (L91), `ai-testning/`, `ai-forordningen/`, `guider/` (L95); the `ai-prototyp/#kalkyl` comparison is a JS calculator with no table; `guider/` card grids are `div.grid` | `<ol>`/`<table>`/`<ul>` equivalents in the initial HTML |
| 15 | TECH-01 | Redirects can't be tested from here. The CNAME is the apex `vectorpoint.se`. | `CNAME`; GitHub Pages settings | A live check: `http://` and `www.` → `https://vectorpoint.se/` in one 301 hop |
| 16 | ONP-03 | Borderline contextual linking. | `ai-testning/` (2 contextual internal links, 2 inlinks); `tolk/` (1 inlink) | A third contextual link and more inlinks |

### Blockers outside the DoD items

- **The smoke test conflicts with TECH-04.** `scripts/smoke-test.mjs` fails if any page contains "noindex" and requires every folder page to be in the sitemap. Fixing gap 11 (or noindexing any thin page later) requires updating the test first.
- **This PR adds `docs/seo-geo-dod.md`**, which `CLAUDE.md` refers to but which did not exist in this repo. It is a copy of `docs/seo-geo-dod.md.txt` from the Studt repo.
- **Homepage logo strip:** "Tidigare arbeten" includes Prevas (`index.html` L292). According to the owner's notes, Prevas is the current assignment until 2027-04-09, so the label may need checking. This is a fact question, not an SEO one.

## TODO_VERIFY (needs Johan)

- **Brand spelling** for titles and the `llms.txt` H1. The DoD says "VectorPoint"; the site uses "Vectorpoint", "Vector Point" and "Vector Point AB".
- **`sameAs`:** only `https://www.linkedin.com/company/vectorpoint-ab/` is set on the Organization. Are there other official company profiles?
- **Street address and phone:** neither exists in the codebase (only Kungsbacka/Halland). Should they be published?
- **Facts in the copy that the audit could not verify:** org.nr 559589-2000; "Developer of the Year 2024/2025 (Stratsys)"; Azure AI Engineer and ISTQB credentials; "12+ år"; "förordning (EU) 2026/1744" and its dates on `ai-forordningen/`; the product and version claims on the guide pages.
- **Logo:** SVG only (`assets/brand/vectorpoint-logo.svg`). Is a raster logo wanted for schema/social?

---

# Appendix: full auditor findings


Method: stdlib Python parser run over every served `*.html`, plus curl against `python3 -m http.server 8765` (stopped after use). Live site not reachable, so redirects, real headers and CWV are NOT TESTABLE. `npm test` (scripts/smoke-test.mjs) passes as-is: "Smoke test passed (122 checks)". The DoD file read: Studt `docs/seo-geo-dod.md.txt`.

## A1. Route inventory

| Route | File | Type | Indexable? | In sitemap? |
|---|---|---|---|---|
| / | index.html | Core commercial (home: offer, about #about, contact #kontakt, FAQ) | Yes | Yes |
| /tjanster/ | tjanster/index.html | Core service (hub, OfferCatalog) | Yes | Yes |
| /ai-konsult-goteborg/ | ai-konsult-goteborg/index.html | Core service (local landing) | Yes | Yes |
| /ai-prototyp/ | ai-prototyp/index.html | Core service (fixed-price prototype) | Yes | Yes |
| /saker-ai/ | saker-ai/index.html | Service + article hybrid (marked up as TechArticle) | Yes | Yes |
| /ai-agenter/ | ai-agenter/index.html | Service + article hybrid (TechArticle, exercise) | Yes | Yes |
| /valja-ai-konsult/ | valja-ai-konsult/index.html | Informational (buyer's guide, Article) | Yes | Yes |
| /ai-forordningen/ | ai-forordningen/index.html | Informational (Article + FAQ) | Yes | Yes |
| /ai-testning/ | ai-testning/index.html | Informational (TechArticle + FAQ) | Yes | Yes |
| /guider/ | guider/index.html | Hub (CollectionPage) | Yes | Yes |
| /agent/ /appar/ /astra/ /banan/ /cora/ /lokal/ /lon/ /modell/ /mote/ /prenumeration/ /rea/ /spel/ /tolk/ | `<x>/index.html` | Informational/guide: consumer "prompt from the reel" pages (DM/ManyChat landings per the dm-guide skill), TechArticle with byline. No nav or footer, only the logo link | Yes | Yes (13) |
| /404.html | 404.html | Utility | No (`<meta name="robots" content="noindex">`) | No |
| /launch-video/composition.html | launch-video/composition.html | Not a page: the HTML source for rendering the launch video (1920×1080 stage, no H1, no meta) | **Yes by default (no robots meta), returns 200** | No (0 inlinks) |
| /google6a7790e5626b3185.html, /BingSiteAuth.xml, /96982cfa38f33060d09b00a525d8822c.txt | root | Verification files (IndexNow key = .txt) | n/a | No (correct) |
| /ai-agenter/test/*, /lokal/test/*, /ai-testning/kubernetes/*.yaml, *.csv, *.txt downloads | various | Assets / downloads | n/a | No |
| /docs/superpowers/specs/*.md, /CLAUDE.md, /README.md, /scripts/*.mjs, /package.json | root | Repo files served publicly (`.nojekyll`, no exclusions); locally they return 200 | n/a | No |

Sitemap: 23 URLs. All return 200 locally, all are self-canonical and none is noindex. The 23 indexable HTML routes in the sitemap match the folder pages one to one.

## A2. DoD status table

| ID | Status | Evidence |
|---|---|---|
| GEO-01 | PASS (live: NOT TESTABLE) | /robots.txt returns 200 text/plain locally. Explicit `Allow: /` groups for OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot and Google-Extended (also GPTBot, Claude-Web, anthropic-ai, Applebot-Extended, *). There is no `Disallow` line anywhere. `Sitemap: https://vectorpoint.se/sitemap.xml` is present. |
| GEO-02 | PARTIAL | /llms.txt returns 200 text/plain locally. 29 unique vectorpoint.se URLs checked (5 with fragments): all return 200 and every anchor exists (same for llms-full.txt, 18 URLs). Deviations: (a) the H1 is `# Vector Point AB (Vectorpoint)`, not `# VectorPoint` (owner's choice of brand spelling). (b) The bullet format breaks in two places: line 18 `- [Automatiserad rapportering](…/tjanster/#rapportering) med ett arbetsprov…` has no `: description`, and line 20 `[Praktiska AI-guider](…): … [Guider för arbetsplatsen](…) och [promptar från filmerna](…)` has 3 links in one bullet. (c) There is no contact link bullet (contact appears only as text under "Företagsfakta i korthet", and /#kontakt is not linked). There is no group for case studies or proof. (d) "100% factual accuracy" cannot be verified here (see TODO_VERIFY and section 5). |
| GEO-03 | FAIL | No in-scope page has a 40–60-word summary directly under the H1. On the service pages the first paragraph is 34–39 words (/ 34, /tjanster/ 37, /ai-konsult-goteborg/ 36, /ai-prototyp/ 39, /saker-ai/ 38, /ai-agenter/ 37). On the article and guide pages the first element after the H1 is the byline ("Av Johan Studt, AI-konsult på Vector Point AB · <datum>", 13–18 words), followed by a 17–38-word paragraph (/valja-ai-konsult/ 34, /ai-forordningen/ 34, /ai-testning/ 35, the 13 guides 17–38). /guider/ has 18. Question H2s are mostly under 40 too. Only /saker-ai/ "Vad passar som en första pilot?" (50), /ai-agenter/ "Kan en AI-agent avgöra…" (46) and /valja-ai-konsult/ "När passar Vector Point AB?" (53) fall in the range. |
| GEO-04 | PASS (qualitative) | The core copy is declarative S-P-O, for example "Vector Point AB bygger AI-agenter för svenska företag som vill ge kundtjänsten svarsförslag med källor." (/ai-agenter/) and "Vector Point AB har bas i Kungsbacka och arbetar på plats hos företag i Göteborg och övriga Västsverige." (/ai-konsult-goteborg/). Not scriptable; this is a judgment call. |
| GEO-05 | PARTIAL | Every step guide uses `<ol>` (13 guides, plus /tjanster/ "Så går ett uppdrag till", /ai-konsult-goteborg/, /ai-testning/ Kubernetes, the homepage demo-steps). Comparisons use `<dl>`, and /ai-testning/ has 1 `<table>`. Non-semantic: (a) the four-step "vägvisare" flows are `div.vp-panel` + H3 with JS-filled `div.vp-choices`: /valja-ai-konsult/ L91 "Från behov till offert", /ai-testning/ "Från kodändring till felrapport", /ai-forordningen/ "Kartlägg er AI-agent", /guider/ "Var ska vi börja med AI?" L95. (b) The comparison of three projects on /ai-prototyp/ (#kalkyl) is a form calculator: its `<output>` is computed by JS (jamfor.js) and there is no table. (c) The /guider/ card collections are `div.grid` of links, not lists. |
| GEO-06 | PASS | Static files with no build step. `curl` of / and /tjanster/ returns the full copy, the H1, nav and footer links, the canonical and the ld+json. 24 JSON-LD blocks across 23 pages, all present in the initial HTML. Only some interactive extras are JS-filled: vägvisare buttons, homepage `demo__body` (aria-hidden), the ai-prototyp calculator output and the ai-agenter exercise. |
| SCH-01 | PARTIAL | Shared IDs `https://vectorpoint.se/#organization`, `#website` and `#founder` are defined on / and referenced inline by @id from every article's author and publisher and from every Service provider. Gaps: (a) there is no `#webpage` node on / or on 19 other routes. Only /tjanster/, /ai-prototyp/ and /ai-konsult-goteborg/ have `<url>#webpage` (those link `isPartOf #website`, and /tjanster/ links `about #organization`). (b) 14 TechArticles have no `@id` (/agent/ /appar/ /astra/ /banan/ /cora/ /lokal/ /lon/ /modell/ /mote/ /prenumeration/ /rea/ /saker-ai/ /spel/ /tolk/); the Articles on /ai-agenter/, /ai-forordningen/, /ai-testning/ and /valja-ai-konsult/ have one. (c) No Article or TechArticle has `mainEntityOfPage` or `isPartOf`. (d) Every BreadcrumbList lacks `@id` except the one on /ai-konsult-goteborg/. (e) The same @id carries conflicting data: Organization `name` is "Vectorpoint" on / (index.html L39) but "Vector Point AB" in every inline publisher/provider. `#utbud` (OfferCatalog) is defined twice, on / L79 and /tjanster/ L39, with different service descriptions and areaServed. |
| SCH-02 | PASS (with TODO_VERIFY) | index.html L37–131 Organization has name, legalName "Vector Point AB", identifier org.nr 559589-2000, url, logo `…/assets/brand/vectorpoint-logo.svg` (file exists), description, email, address (Kungsbacka, Halland, SE), areaServed (5 entries), founder and `sameAs: ["https://www.linkedin.com/company/vectorpoint-ab/"]`. There is no `contactPoint`, but `email` satisfies "contactPoint/email". No separate About or Contact routes exist (they are /#about and /#kontakt on the homepage). Only one sameAs: whether more official company profiles exist is TODO_VERIFY. |
| SCH-03 | FAIL | (1) Article dates: `dateModified` is missing on 13 article routes: /agent/ /ai-testning/ /appar/ /astra/ /banan/ /cora/ /lon/ /modell/ /mote/ /prenumeration/ /rea/ /spel/ /tolk/. All 18 articles have author Person → #founder, publisher → #organization and datePublished, and the visible byline dates match the schema. (2) Service: /ai-konsult-goteborg/ and /ai-prototyp/ have Service with provider → #organization, and /tjanster/ has 4 Services in an OfferCatalog. /saker-ai/ and /ai-agenter/ sell services in their copy ("Vector Point AB bygger …") but carry only TechArticle, no Service. (3) FAQPage parity is 1:1 on all 5 FAQ pages: / 9/9, /tjanster/ 3/3, /saker-ai/ 3/3, /ai-forordningen/ 4/4, /ai-testning/ 4/4. Questions and answers match the `<details>` text exactly. (4) BreadcrumbList is present on all 22 non-home routes. |
| SCH-04 | PASS (local script; Rich Results Test NOT TESTABLE) | All 24 blocks parse with `json.loads`. All use `@context: "https://schema.org"`. Types used: WebSite, Organization, Person, FAQPage, BreadcrumbList, WebPage, Service, OfferCatalog, Article, TechArticle, CollectionPage, all valid. The required parts of BreadcrumbList and FAQ are present, and every Article has headline, image, author and datePublished. No external validator was available. |
| TECH-01 | PARTIAL (redirects NOT TESTABLE) | 23/23 indexable pages have exactly one self-referencing canonical with a trailing slash (e.g. `https://vectorpoint.se/tjanster/`). /404.html has no canonical (correct). The CNAME is `vectorpoint.se` (apex), so GitHub Pages' www→apex redirect and HTTPS enforcement depend on DNS and repo settings that are not visible here. Locally, `/tjanster` → 301 → `/tjanster/` (the same behaviour as GitHub Pages). |
| TECH-02 | PASS (live status NOT TESTABLE) | sitemap.xml parses with minidom and returns 200 application/xml locally. It is declared in robots.txt. 23 `<loc>` entries, all 200, self-canonical and indexable. No dev or staging hosts. No verification files or the 404. |
| TECH-03 | PASS (local) | All internal `<a href>` on 25 HTML files were resolved: 0 broken, 0 missing anchors, 0 links without a trailing slash to directory routes, 0 http:// or www links. External links were not checked (no network). |
| TECH-04 | PARTIAL | /404.html uses `noindex` (not "noindex, follow", but follow is the default). **/launch-video/composition.html** returns 200 with no robots meta: it is a non-value utility page, though it is unlinked and not in the sitemap. GitHub Pages also serves repo files publicly (/CLAUDE.md, /README.md, /docs/superpowers/specs/*.md, /scripts/*.mjs) without X-Robots-Tag, and none can be set on Pages. All 23 core and guide pages are indexable. |
| TECH-05 | PARTIAL (CWV NOT TESTABLE) | All `<img>` have width and height. The hero `assets/johan-cutout.webp` (index.html L284) has `fetchpriority="high"` and no lazy loading, which is correct. Below-fold images are `loading="lazy"`. Non-modern formats: `assets/clients/stratsys.png` (26.9 KB, L291), `prevas.png` (21.6 KB, L292) and `chalmers.png` (13.1 KB, L293), plus `assets/johan-portrait.jpg` (94.4 KB, displayed at 56×56 px L820 and 64×64 px L893). Every other image is SVG or WebP. Decorative images (tool logos L546–565, guide illustrations, portrait thumbnails) use `alt=""`; content images have alt text. No Lighthouse available. |
| ONP-01 | FAIL | Titles 50–60 chars: 7/23 pass (/, /tjanster/, /ai-agenter/, /ai-konsult-goteborg/, /ai-prototyp/, /lokal/, /lon/). 15 are over 60 (longest /spel/ 83, /rea/ 79, /agent/ 78) and 1 is under 50 (/banan/ 46). Descriptions 120–155: 9/23 pass. 13 are over 155 (/cora/ 177, /banan/ 172, /appar/ 171 …) and 1 is under 120 (/astra/ 117). Brand: no title uses `\| VectorPoint`. 20 end `· Vectorpoint` and 3 end `\| Vector Point AB` (/ai-konsult-goteborg/, /ai-prototyp/, /saker-ai/). Titles and descriptions are unique (0 duplicates). OG title, description, image, url and type are complete on all 23. **Twitter card tags exist only on /** (22 pages have none). |
| ONP-02 | FAIL (homepage only) | 23/23 pages have exactly 1 H1 and no skipped levels. The / page breaks the rule: footer titles `<h3>Sidan</h3>` (index.html L855) and `<h3>Kontakt</h3>` (L871) are styling-only footer headings. The booking `<dialog>` after the footer adds `<h2>Välj en tid som passar er.</h2>` (L897) and `<h3>Bokat. Vi hörs snart.</h3>` (L924) to the outline after the footer. All other routes pass. |
| ONP-03 | PASS | 0 orphans: every sitemap URL has ≥1 inlink. The lowest are /tolk/ (1, from /guider/), /ai-testning/, /cora/, /lon/, /modell/ and /rea/ (2 each). Contextual in-content internal links per core page: / 10, /tjanster/ 11, /ai-konsult-goteborg/ 9, /ai-agenter/ 9, /valja-ai-konsult/ 8, /ai-prototyp/ 5, /saker-ai/ 4, /ai-forordningen/ 3, **/ai-testning/ 2** (borderline), the guides 5 each. Generic anchors ("läs mer", "read more", "klicka här", "här", "mer") are absent. "Läs om högrisk →" and "Läs om kostnader →" are descriptive. |
| ONP-04 | PASS (with overlap note) | 0 duplicate titles and 0 duplicate H1s across 23 routes (table in section 3). Possible overlap: / ("AI-konsult för företag i Sverige") vs the /tjanster/ og:title "AI-konsult för företag: säkra AI-miljöer, RAG och automation". The /tjanster/ H3s repeat the H1s of /ai-agenter/ ("AI-agenter för support och kundtjänst") and /saker-ai/ ("Intern AI-sökning i SharePoint"), but as hub summaries that link to those pages. |
| LOC-01 | PASS | Every route has `<html lang="sv">`, and the copy is Swedish. Single language, so hreflang is not needed (none present). Minor: JSON-LD `inLanguage` is "sv" on most pages but "sv-SE" on /ai-konsult-goteborg/ and /ai-prototyp/. `og:locale sv_SE` appears only on those 2 pages. |
| LOC-02 | PARTIAL | The footer shows "Vector Point AB · Org.nr 559589-2000 · Kungsbacka & Göteborg" plus johan@vectorpoint.se on 10 pages (/, /tjanster/, /saker-ai/, /ai-agenter/, /ai-konsult-goteborg/, /ai-prototyp/, /valja-ai-konsult/, /ai-forordningen/, /ai-testning/, /guider/). On / it reads "© 2026 Vector Point AB · Org.nr 559589-2000 · vectorpoint.se / Kungsbacka & Göteborg, Sverige" (L846–880). **The 13 guide pages have no footer**: no org.nr, location or contact (0 matches for 559589, Kungsbacka or the email), only the byline "Av Johan Studt, AI-konsult på Vector Point AB" linking to /#about. There are no standalone About or Contact pages. Author attribution is visible on all 18 article pages. |
| LOC-03 | PASS (CLS NOT TESTABLE) | No cookie or consent banner exists. Analytics is GoatCounter (cookieless): `<script data-goatcounter=… async src="https://gc.zgo.at/count.js">` at the end of body on all 23 pages. Reveal animations hide content only after JS adds `.vectorpoint-loaded` (styles.css L1259–1265), so HTML without JS is fully visible, and the animations use opacity and transform, not layout. |

Verdict against the DoD: **BLOCKED**. FAIL: GEO-03, SCH-03, ONP-01, ONP-02. PARTIAL: GEO-02, GEO-05, SCH-01, TECH-01, TECH-04, TECH-05, LOC-02.

## A3. Per-route metrics

The out-of-range marker is (X): title outside 50–60 or description outside 120–155. BLUF counts the first summary paragraph after the H1, with the byline excluded. Heading issues: none except / (see ONP-02). launch-video has no H1. Canonical "—" means none, which is expected.

| Route | Title len | Desc len | H1 | lang | robots | canonical | OG 5/5 | Twitter | JSON-LD types | BLUF words (1st summary ¶ after H1, byline excl.) | int. outlinks (total/unique) | inlinks (unique source pages) | img issues | sitemap |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| /404.html | 17 (X) | 0 (X) | 1 | sv | noindex | — | N | N | - | 0 | 1/1 | 0 | - | N |
| /agent/ | 78 (X) | 130 | 1 | sv | - | ok | Y | N | BreadcrumbList,TechArticle | 21 | 6/5 | 5 | - | Y |
| /ai-agenter/ | 59 | 147 | 1 | sv | - | ok | Y | N | BreadcrumbList,TechArticle | 37 | 17/11 | 14 | - | Y |
| /ai-forordningen/ | 67 (X) | 159 (X) | 1 | sv | - | ok | Y | N | BreadcrumbList,Article,FAQPage | 34 | 12/6 | 5 | - | Y |
| /ai-konsult-goteborg/ | 57 | 164 (X) | 1 | sv | - | ok | Y | N | BreadcrumbList,WebPage,Service | 36 | 18/9 | 6 | - | Y |
| /ai-prototyp/ | 60 | 159 (X) | 1 | sv | - | ok | Y | N | BreadcrumbList,WebPage,Service | 39 | 14/7 | 7 | - | Y |
| /ai-testning/ | 65 (X) | 163 (X) | 1 | sv | - | ok | Y | N | BreadcrumbList,TechArticle,FAQPage | 35 | 11/7 | 2 | - | Y |
| /appar/ | 70 (X) | 171 (X) | 1 | sv | - | ok | Y | N | BreadcrumbList,TechArticle | 33 | 6/5 | 4 | - | Y |
| /astra/ | 64 (X) | 117 (X) | 1 | sv | - | ok | Y | N | BreadcrumbList,TechArticle | 17 | 6/5 | 3 | - | Y |
| /banan/ | 46 (X) | 172 (X) | 1 | sv | - | ok | Y | N | BreadcrumbList,TechArticle | 28 | 6/5 | 4 | - | Y |
| /cora/ | 64 (X) | 177 (X) | 1 | sv | - | ok | Y | N | BreadcrumbList,TechArticle | 38 | 6/5 | 2 | - | Y |
| /guider/ | 70 (X) | 162 (X) | 1 | sv | - | ok | Y | N | BreadcrumbList,CollectionPage | 18 | 34/22 | 22 | - | Y |
| / | 60 | 160 (X) | 1 | sv | - | ok | Y | Y | WebSite,Organization,Person,FAQPage | 34 | 19/9 | 23 | chalmers.png raster; johan-portrait.jpg raster; prevas.png raster; stratsys.png raster | Y |
| /launch-video/composition.html | 24 (X) | 0 (X) | 0 | sv | - | — | N | N | - | 0 | 0/0 | 0 | - | N |
| /lokal/ | 56 | 163 (X) | 1 | sv | - | ok | Y | N | BreadcrumbList,TechArticle | 31 | 11/9 | 6 | - | Y |
| /lon/ | 52 | 141 | 1 | sv | - | ok | Y | N | BreadcrumbList,TechArticle | 28 | 6/5 | 2 | - | Y |
| /modell/ | 62 (X) | 159 (X) | 1 | sv | - | ok | Y | N | BreadcrumbList,TechArticle | 21 | 6/5 | 2 | - | Y |
| /mote/ | 65 (X) | 134 | 1 | sv | - | ok | Y | N | BreadcrumbList,TechArticle | 23 | 6/5 | 4 | - | Y |
| /prenumeration/ | 66 (X) | 144 | 1 | sv | - | ok | Y | N | BreadcrumbList,TechArticle | 32 | 6/5 | 3 | - | Y |
| /rea/ | 79 (X) | 146 | 1 | sv | - | ok | Y | N | BreadcrumbList,TechArticle | 24 | 6/5 | 2 | - | Y |
| /saker-ai/ | 65 (X) | 159 (X) | 1 | sv | - | ok | Y | N | BreadcrumbList,TechArticle,FAQPage | 38 | 12/7 | 9 | - | Y |
| /spel/ | 83 (X) | 163 (X) | 1 | sv | - | ok | Y | N | BreadcrumbList,TechArticle | 32 | 6/5 | 4 | - | Y |
| /tjanster/ | 58 | 145 | 1 | sv | - | ok | Y | N | BreadcrumbList,WebPage,OfferCatalog,FAQPage | 37 | 19/9 | 18 | - | Y |
| /tolk/ | 64 (X) | 152 | 1 | sv | - | ok | Y | N | BreadcrumbList,TechArticle | 31 | 6/5 | 1 | - | Y |
| /valja-ai-konsult/ | 62 (X) | 149 | 1 | sv | - | ok | Y | N | BreadcrumbList,Article | 34 | 16/9 | 9 | - | Y |

## A4. TODO_VERIFY (missing or unverifiable company facts)

- TODO_VERIFY: Organization `sameAs` contains only `https://www.linkedin.com/company/vectorpoint-ab/`. Do other official **company** profiles exist? GitHub `asoftersin`, Instagram `johanstudt` and LinkedIn `johan-studt` are on the Person, not the Organization.
- TODO_VERIFY: Street or postal address. Only the locality (Kungsbacka, Halland, SE) exists anywhere. Whether a street address should be published is the owner's decision.
- TODO_VERIFY: Phone number. None exists in the codebase. `contactPoint` is not set, only `email`.
- TODO_VERIFY: Official brand spelling for titles and llms.txt H1. The DoD says "VectorPoint", but the site uses "Vectorpoint" (Organization.name, 20 titles), "Vector Point AB" (legalName, 3 titles, publisher names) and "Vector Point". Not decided here.
- TODO_VERIFY: The facts below are present in the site copy, but I could not verify them from here (needed for the GEO-02 "100% factual accuracy" check): org.nr 559589-2000; "Developer of the Year 2024/2025 (Stratsys)"; the credentials "Azure AI Engineer" and "ISTQB"; "12+ år inom mjukvaruutveckling och kvalitetssäkring"; the regulation reference "förordning (EU) 2026/1744" and the dates 2 aug 2026 / 2 dec 2027 on /ai-forordningen/; the product claims on the guide pages (GPT-6.2 Astra, Nano Banana 3, Gemini 4 Live Translate, Canva Cora, Claude Desktop version 6.28899.0).
- TODO_VERIFY: Whether a raster logo should exist. The logo is SVG only (`assets/brand/vectorpoint-logo.svg`). `og-image.png` exists, but it is a 2400×1260 share image, not a logo.

## A5. Surprising / worth knowing

1. **The site's CLAUDE.md points to `docs/seo-geo-dod.md`, which does not exist in the vectorpoint repo.** `docs/` contains only `superpowers/specs/`. The DoD lives at Studt `docs/seo-geo-dod.md.txt`.
2. **The smoke test conflicts with TECH-04.** scripts/smoke-test.mjs requires every top-level folder with an index.html to be in the sitemap ("pages in sitemap") and fails if any page contains "noindex" ("every page has unique search metadata", `!/noindex/i.test(s)`). Making any folder page noindex would therefore break `npm test`. The test also checks only `og:url`, not twitter tags, title or description lengths, or BLUF.
3. Repo internals are publicly served by GitHub Pages because of `.nojekyll` and no exclusions: /CLAUDE.md, /README.md, /docs/superpowers/specs/2026-06-08-vectorpoint-landing-page-design.md, /scripts/*.mjs, /package.json and launch-video/*.mp4/.py/.sh. All return 200 locally.
4. On the homepage, the "Tidigare arbeten" logo strip shows Stratsys, Prevas and Chalmers (index.html L291–293), and the smoke test asserts it ("previous work sits in the hero"). According to Studt `CLAUDE.md`, Prevas is the **current** assignment, running until 2027-04-09, so the label "Tidigare arbeten" may need the owner's check. Factual wording only; not changed.
5. Organization `name` is "Vectorpoint" on / but "Vector Point AB" in every subpage's inline publisher and provider with the same @id. `#utbud` (OfferCatalog) is defined twice with different content (/ vs /tjanster/). Merging the graph across pages would produce conflicting values.
6. The 13 guide pages (DM landings) are indexable, in the sitemap and in llms.txt, but have no site nav and no footer. Their titles are mostly too long (up to 83 chars), and they account for most of the ONP-01 and LOC-02 failures.
7. None of the 22 subpages has twitter:card, even though the smoke test checks "twitter card" (only on index.html).
8. /launch-video/composition.html is an indexable 200 page with title "Vectorpoint launch video", no description and no H1. It is harmless while unlinked, but not noindexed.
9. Everything else is in good shape: zero broken internal links, the sitemap matches the files exactly, FAQ schema matches the visible text 1:1 on all 5 FAQ pages, all JSON-LD parses, and there is no consent or CLS risk from analytics.

