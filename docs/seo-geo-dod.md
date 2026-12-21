# SEO & GEO Definition of Done — vectorpoint.se

## Global Agent Rules
- **Target Domain:** `https://vectorpoint.se`
- **No Fabricated Facts:** NEVER invent company details (Org.nr, office address, client names, case study metrics, pricing, certifications, or social URLs). Extract facts strictly from existing site copy/config. If a required field is missing, insert `TODO_VERIFY: <description>` and list it in the final verification report.
- **SSR Verification Rule:** All checks for HTML, headings, metadata, links, and JSON-LD MUST be verified against rendered HTML (production build output or `curl` without JavaScript execution), not just source template files.
- **Fail-Closed QA:** A goal is NOT complete until an independent verification pass confirms `PASS` on all in-scope IDs below.

---

## 1. GEO (Generative Engine Optimization) & AI Retrieval

- **[GEO-01] AI Crawler Governance (`robots.txt`)**
  - **Requirement:** `/robots.txt` exists at root, returns `200 OK`, references the canonical XML sitemap, and explicitly defines rules for AI crawlers (`OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`) with zero unintended `Disallow: /` on public pages.
  - **Verify:** `curl` `/robots.txt` and inspect directives against all public routes.

- **[GEO-02] `/llms.txt` Specification**
  - **Requirement:** `/llms.txt` exists at root (`https://vectorpoint.se/llms.txt`), returns `200 OK` (`text/plain` or `text/markdown`), and follows standard llms.txt formatting:
    - `# VectorPoint` (H1)
    - `>` 1–2 sentence factual summary of what VectorPoint does, who it serves, and primary market.
    - `##` grouped Markdown bullet links (`- [Page Title](https://vectorpoint.se/...): 1-line factual description`) covering core services, about, case studies/proof, and contact.
  - **Verify:** `curl` `/llms.txt`, confirm `200 OK`, zero broken links, and 100% factual accuracy.

- **[GEO-03] BLUF (Answer-First) Content Blocks**
  - **Requirement:** Every core commercial, service, and informational page includes a concise, factual summary (40–60 words) directly beneath the `H1` or key `H2` questions stating what it is, who it is for, and the core value/outcome—without vague marketing fluff.
  - **Verify:** Inspect rendered HTML copy directly below `H1`/`H2` on each in-scope page.

- **[GEO-04] Entity & Fact Density**
  - **Requirement:** Core claims, processes, and differentiators are written as clear, quotable declarative sentences (Subject + Predicate + Object) suitable for LLM extraction and citation.
  - **Verify:** Review rendered page copy for unambiguous factual statements.

- **[GEO-05] Machine-Readable Data Structures**
  - **Requirement:** Comparisons, specs, feature matrices, and step-by-step processes use semantic HTML (`<table>`, `<ul>`, `<ol>`, `<dl>`) rather than text embedded in images or non-semantic `<div>` grids.
  - **Verify:** Inspect rendered DOM for semantic tags on lists, tables, and steps.

- **[GEO-06] SSR / Initial HTML Parity**
  - **Requirement:** Primary copy, headings, navigation/footer links, canonicals, and JSON-LD are present in initial server-rendered HTML without client-side JS hydration.
  - **Verify:** `curl -s <url>` (no JS) contains full main text, `H1`, links, and `<script type="application/ld+json">`.

---

## 2. Entity SEO & Structured Data (Schema.org)

- **[SCH-01] Connected `@id` Entity Graph**
  - **Requirement:** JSON-LD on every page connects entities using consistent `@id` URIs (e.g., `https://vectorpoint.se/#organization`, `https://vectorpoint.se/#website`, `<page-url>#webpage`) rather than disconnected islands.
  - **Verify:** Parse all JSON-LD blocks per page and confirm valid `@id` cross-references.

- **[SCH-02] Complete `Organization` Entity**
  - **Requirement:** Homepage and About/Contact pages output `Organization` (or `ProfessionalService` / `LocalBusiness` if applicable) with `name`, `url`, `logo`, `description`, `contactPoint`/`email`, `areaServed`, and `sameAs` links to verified official profiles.
  - **Verify:** Inspect JSON-LD output; verify no placeholder/fabricated URLs (`TODO_VERIFY` if missing).

- **[SCH-03] Page-Type Specific Schema**
  - **Requirement:**
    - Service/Product pages include `Service` or `Product` linked via `provider` -> `#organization`.
    - Articles/Insights include `Article` or `TechArticle` with `author` (`Person`), `publisher` -> `#organization`, `datePublished`, and `dateModified`.
    - Pages with visible Q&A sections include `FAQPage` matching the visible question/answer text 1:1.
    - Non-homepage routes include `BreadcrumbList`.
  - **Verify:** Inspect rendered JSON-LD per template type and confirm 1:1 parity with visible content.

- **[SCH-04] Zero Schema Syntax or Required-Field Errors**
  - **Requirement:** All `<script type="application/ld+json">` blocks parse as valid JSON with `@context: "https://schema.org"`, valid `@type`, and zero missing required properties.
  - **Verify:** Run JSON parse + schema property validation script against rendered HTML.

---

## 3. Technical SEO & Performance Hygiene

- **[TECH-01] Canonical URLs & Protocol Consistency**
  - **Requirement:** HTTP and non-canonical host variants (`www.` vs apex) resolve in a single `301` hop to the canonical `https://vectorpoint.se` format. Every indexable page outputs a self-referencing `<link rel="canonical" href="...">` matching exact trailing-slash convention.
  - **Verify:** Check canonical `<link>` in rendered HTML on every route; verify redirect behavior where testable.

- **[TECH-02] Clean XML Sitemap**
  - **Requirement:** `/sitemap.xml` (or sitemap index) returns `200 OK`, is valid XML, is declared in `robots.txt`, and includes ONLY indexable `200 OK` canonical URLs (no `noindex`, `3xx`, `4xx`, or dev/staging URLs).
  - **Verify:** Fetch `/sitemap.xml`, validate XML structure, and check HTTP status of listed URLs.

- **[TECH-03] Zero Broken Links or Redirect Chains**
  - **Requirement:** Zero internal `<a href>` links return `4xx`/`5xx`, and zero internal links point to redirecting URLs (`301`/`302`).
  - **Verify:** Crawl internal links across built/local site and confirm `200 OK`.

- **[TECH-04] Indexability Controls**
  - **Requirement:** Utility/non-value routes (internal search, admin, auth, thank-you, thin tag pages) carry `noindex, follow` (meta robots or `X-Robots-Tag`) and are excluded from `sitemap.xml`. All core public pages allow indexing.
  - **Verify:** Check `<meta name="robots">` and headers across all routes.

- **[TECH-05] Image & Core Web Vitals Readiness**
  - **Requirement:** Content images use modern formats (`WebP`/`AVIF` where supported), explicit `width` and `height` attributes (or CSS aspect-ratio preventing CLS), lazy-loading on below-the-fold images (never `loading="lazy"` on the LCP hero image), and descriptive `alt` text.
  - **Verify:** Inspect `<img>` elements in rendered HTML and check Lighthouse/CWV targets (`LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`) where browser tooling is available.

---

## 4. On-Page SEO & Semantic Architecture

- **[ONP-01] Unique Metadata Within Length Limits**
  - **Requirement:** Every indexable page has:
    - Unique `<title>` (**50–60 characters**), front-loaded with primary topic + brand (`| VectorPoint`).
    - Unique `<meta name="description">` (**120–155 characters**), accurately summarizing value and matching page intent.
    - Populated Open Graph (`og:title`, `og:description`, `og:image`, `og:url`, `og:type`) and Twitter card tags.
  - **Verify:** Scripted character-count and uniqueness check across all routes.

- **[ONP-02] Strict Heading Hierarchy**
  - **Requirement:** Exactly one `<h1>` per page matching primary search intent, followed by sequential nesting (`H1 -> H2 -> H3`) with zero skipped levels and no styling-only heading tags (e.g., `<h4>` used for footer titles or decorative eyebrows).
  - **Verify:** Extract heading outline (`H1`–`H6`) from rendered HTML per route.

- **[ONP-03] Contextual Internal Linking & No Orphans**
  - **Requirement:** Every core page has at least 2–3 contextual internal links to related services/content using descriptive anchor text (zero generic *"click here"*, *"read more"*, *"läs mer"* standalone anchors). Every indexable page is reachable from navigation, footer, or contextual links (0 orphan pages).
  - **Verify:** Inspect internal link graph and anchor text in rendered HTML.

- **[ONP-04] Single Primary Intent (Anti-Cannibalization)**
  - **Requirement:** Each core URL targets a distinct primary topic/keyword intent with no duplicate or competing title/H1 targets across routes.
  - **Verify:** Compare URL -> Title -> H1 mapping table across the entire site.

---

## 5. `.se` Localization, E-E-A-T & Compliance

- **[LOC-01] Language & `hreflang` Accuracy**
  - **Requirement:** `<html lang="...">` accurately matches visible page language (`sv` / `sv-SE` or `en`). If multi-language routes exist, bidirectional `<link rel="alternate" hreflang="...">` tags (including self-referencing and `x-default`) are present with valid `200 OK` return URLs.
  - **Verify:** Inspect `<html>` `lang` attribute and `hreflang` pairs across localized routes.

- **[LOC-02] Visible E-E-A-T & Legal Identity**
  - **Requirement:** Footer, About, and Contact pages clearly display verified company identity (legal entity name, Swedish Org.nr if applicable, location/region, real contact method), and insights/articles show real author attribution.
  - **Verify:** Confirm visible presence on rendered About/Contact/Footer templates (flag missing info with `TODO_VERIFY`).

- **[LOC-03] Non-Blocking Consent & Crawl Parity**
  - **Requirement:** Cookie/GDPR consent banners and analytics scripts do not block rendering of main HTML content, do not hide text from crawlers, and do not cause layout shift (`CLS`).
  - **Verify:** Confirm primary page content renders cleanly in initial HTML and without layout shift.

---

## 6. QA Verification Gate (Mandatory Output Format)

Before marking any `/goal` complete, the QA/verifier subagent MUST output a Verification Report in this exact structure:

1. **Files Modified / Inspected:** Exact file paths and routes tested.
2. **DoD Status Table:**
   - Columns: `ID | Status (PASS / FAIL / N/A) | Evidence (exact curl/script/HTML observation)`
3. **TODO_VERIFY Items:** List every missing company fact requiring human input.
4. **Final Verdict:** `APPROVED` (only if 0 in-scope items are `FAIL`) or `BLOCKED` (list exact failing IDs).