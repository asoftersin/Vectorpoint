import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";

const requiredFiles = [
  "index.html",
  "styles.css",
  "script.js",
  "assets/johan-portrait.jpg",
  "assets/johan-cutout.webp",
  "assets/brand/vectorpoint-logo.svg",
  "assets/brand/vectorpoint-logo-white.svg",
  "assets/og-image.png",
  "favicon.svg",
  "robots.txt",
  "sitemap.xml",
  "llms.txt",
  "llms-full.txt",
  "tjanster/index.html",
  "saker-ai/index.html",
  "guider/index.html",
  "innehall.css",
  "kopiera.js",
  "bokarad.js",
  "jobb.js",
  "assets/johan-portrait-168.jpg",
  "ai-prototyp/index.html",
  "ai-prototyp/jamfor.js",
  "ai-konsult-goteborg/index.html",
  "ai-konsult-goteborg/arbetsblad.txt",
  "ai-agenter/ovning.js",
  "ai-agenter/index.html",
  "ai-agenter/testprotokoll.csv",
  "valja-ai-konsult/index.html",
  "valja-ai-konsult/offertforfragan.txt",
  "vad-kostar-ai/index.html",
  "vad-kostar-ai/rakna.js",
  "vad-kostar-ai-agent/index.html",
  "vad-kostar-ai-agent/kalkyl.js",
  "vad-kostar-ai-agent/README.md",
  "automatisera-ordermejl/index.html",
  "automatisera-ordermejl/README.md",
  "automatisera-ordermejl/instruktion.txt",
  "fakturakontroll/index.html",
  "fakturakontroll/prov.js",
  "404.html",
];

for (const file of requiredFiles) {
  if (!existsSync(file)) {
    throw new Error(`Missing required file: ${file}`);
  }
}

// Tabellerna har attribut för mobilen. Jämför bara innehållet.
const plainTable = (page) => page?.replace(/ role="[a-z]+"| data-rubrik="[^"]*"/g, "");
const html = await readFile("index.html", "utf8");
const css = await readFile("styles.css", "utf8");
const js = await readFile("script.js", "utf8");
const sitemap = await readFile("sitemap.xml", "utf8");
const filmData = JSON.parse(await readFile("filmer/filmer.json", "utf8"));
const filmJs = await readFile("filmer.js", "utf8");
const robots = await readFile("robots.txt", "utf8");
const llms = await readFile("llms.txt", "utf8");
const llmsFull = await readFile("llms-full.txt", "utf8");
const indexnow = await readFile("scripts/indexnow.mjs", "utf8");

// Top-level folder pages with an index.html must be in sitemap.xml.
const localOnlyFolders = new Set(["node_modules", "tmp"]);
const folderPages = readdirSync(".", { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith(".") && !localOnlyFolders.has(entry.name))
  .filter((entry) => existsSync(`${entry.name}/index.html`))
  .map((entry) => entry.name);
const siteOrigin = "https://vectorpoint.se/";
const sitemapWithoutComments = sitemap.replace(/<!--[\s\S]*?(?:-->|$)/g, "");
const sitemapUrls = [...sitemapWithoutComments.matchAll(/<loc>\s*([^<]*?)\s*<\/loc>/g)].map(([, url]) => url);
const sitemapOffSite = sitemapUrls.filter((url) => !url.startsWith(siteOrigin));
const safeDecode = (path) => {
  try {
    return decodeURI(path);
  } catch {
    return null;
  }
};
const sitemapRawPaths = sitemapUrls.filter((url) => url.startsWith(siteOrigin)).map((url) => url.slice(siteOrigin.length));
const sitemapPaths = sitemapRawPaths.map(safeDecode);
const pagesMissingFromSitemap = folderPages.filter((name) => !sitemapPaths.includes(`${name}/`));
const isPage = (path) =>
  path.endsWith("/") ? existsSync(`${path}index.html`) : existsSync(path) && statSync(path).isFile();
const sitemapPathsWithoutPage = sitemapRawPaths.filter((raw, i) => {
  const path = sitemapPaths[i];
  return path === null || (path !== "" && !isPage(path));
});

const parseJsonLd = (doc) =>
  [...doc.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(([, raw]) => JSON.parse(raw));
const indexSchemas = parseJsonLd(html);
const faqSchema = indexSchemas.find((s) => s["@type"] === "FAQPage");
const faqDomAnswers = [...html.matchAll(/<details class="faq__item"[^>]*>[\s\S]*?<p>([\s\S]*?)<\/p>/g)].map(([, t]) => t.trim());
const subpageChecks = await Promise.all(
  folderPages.map(async (name) => {
    const content = await readFile(`${name}/index.html`, "utf8");
    const schemas = parseJsonLd(content);
    const hasCanonical = content.includes(`<link rel="canonical" href="https://vectorpoint.se/${name}/">`);
    const hasLlmsLink = content.includes('href="https://vectorpoint.se/llms.txt"');
    return { name, schemas, hasCanonical, hasLlmsLink, content };
  })
);

const graph = indexSchemas.find(s => s["@graph"])["@graph"];
const company = graph.find(node => node["@id"] === siteOrigin + "#organization");
const founder = graph.find(node => node["@id"] === siteOrigin + "#founder");
const pages = new Map([["", html], ...subpageChecks.map(p => [p.name + "/", p.content])]);
const internalLinks = [];
for (const [path, content] of pages) {
  for (const [, href] of content.matchAll(/<a\s[^>]*?href="([^"]+)"/g)) {
    const link = new URL(href, siteOrigin + path);
    if (link.origin !== new URL(siteOrigin).origin) continue;
    const target = link.pathname.slice(1);
    internalLinks.push({ path, target, href, hash: link.hash.slice(1) });
  }
}
const broken = internalLinks.filter(({target, hash}) =>
  !pages.has(target) ? target.endsWith("/") || !isPage(target) : hash && !pages.get(target).includes(`id="${hash}"`));
const reachable = new Set([""]);
for (const source of reachable) {
  for (const {path, target} of internalLinks) if (path === source && pages.has(target)) reachable.add(target);
}
const supportCases = JSON.parse(await readFile("ai-agenter/test/testfall.json", "utf8"));
const protocolRows = (await readFile("ai-agenter/testprotokoll.csv", "utf8")).trim().split(/\r?\n/).slice(1);
const grade = (...args) => execFileSync(process.execPath, ["ai-agenter/test/prova.mjs", ...args], {encoding: "utf8"});
// This fixture has integer amounts and no quoted delimiters.
const receipts = (await readFile("lokal/test/resultat.csv", "utf8")).trim().split(/\r?\n/).slice(1).map(row => row.split(";"));
const sumReceipts = (offset, category) => receipts.reduce((sum, row) =>
  category && row[7 + offset] !== category ? sum : sum + Number(row[5 + offset]), 0);
const deviations = receipts.filter(row => row[7] !== row[8]);
const report = pages.get("tjanster/").split('id="rapportering"')[1]?.split("</section>")[0] || "";

const sample = JSON.parse(await readFile("ai-agenter/test/gemma-svar.json", "utf8"));
const wrong = supportCases.filter(t => sample.find(a => a.id === t.id)?.beslut !== t.beslut);
const checks = [
  ["published model run matches support decisions", sample.length === 12 &&
    sample.filter(a => a.beslut === "dubblett").length === 6 &&
    wrong.map(t => t.id).join() === "1,7,8,10,11" &&
    wrong.filter(t => t.beslut === "överlämning").length === 1 &&
    sample.find(a => a.id === 11)?.beslut === "följdfråga" &&
    [1,7,8,10].every(id => sample.find(a => a.id === id)?.beslut === "dubblett") &&
    pages.get("ai-agenter/").includes("7 av 12 beslut rätt")],
  ["report figures match receipt data", receipts.length === 20 && receipts.every(r => r[5] === r[6]) &&
    sumReceipts(0) === 4142 && sumReceipts(1) === 4142 &&
    sumReceipts(0, "Mat") === 1189 && sumReceipts(1, "Mat") === 1068 &&
    sumReceipts(0, "Fika") === 0 && sumReceipts(1, "Fika") === 121 &&
    deviations.length === 1 && deviations[0][0] === "IMG_4184.jpg" &&
    ["4 142 kr", "1 189 kr", "1 068 kr", "121 kr", "10,2 procent", "IMG_4184.jpg"].every(text => report.includes(text))],
  ["exercise and downloadable protocol agree", supportCases.length === 12 && protocolRows.length === 12 &&
    supportCases.every(({id, meddelande, underlag, beslut, motiv}, i) =>
      id === i + 1 && protocolRows[i] === [id, "”" + meddelande + "”", underlag, beslut[0].toUpperCase() + beslut.slice(1) + ". " + motiv, "", "", "", ""].join(","))],
  ["exercise input excludes the answers", JSON.stringify(JSON.parse(grade("--indata"))) ===
    JSON.stringify(supportCases.map(({id, meddelande, underlag}) => ({id, meddelande, underlag})))],
  ["exercise scores the comparison rule and the answer key", grade().includes("4/12 rätt. Missade överlämningar: 4.") &&
    grade("ai-agenter/test/testfall.json").includes("12/12 rätt. Missade överlämningar: 0.")],
  [`working internal links and anchors ${broken.map(l => l.path + " -> " + l.href).join(", ")}`, broken.length === 0],
  ["static links reach every sitemap page", sitemapPaths.every(path => reachable.has(path))],
  ["every page has unique search metadata", new Set([...pages.values()].map(s => s.match(/<title>(.+?)<\/title>/)?.[1])).size === pages.size &&
    [...pages].every(([path, s]) => s.includes('property="og:url" content="' + siteOrigin + path + '"') &&
      /<title>.+<\/title>/.test(s) && /<meta name="description" content="[^"]+"/.test(s) &&
      (s.match(/<h1[ >]/g) || []).length === 1 && !/noindex/i.test(s))],
  ["AI overview points to all pages", sitemapUrls.every(url => llms.includes("(" + url + ")"))],
  ["articles identify the same visible author and publisher", subpageChecks.every(({schemas, content}) =>
    schemas.flatMap(s => s["@graph"] || [s]).filter(n => ["TechArticle", "Article"].includes(n["@type"])).every(article =>
      article.author["@id"] === founder["@id"] && article.publisher["@id"] === company["@id"] &&
      content.includes('<a href="/#about">Johan Studt</a>')))],
  ["guide index matches visible titles, URLs and order", (() => {
    const { content, schemas } = subpageChecks.find(p => p.name === "guider");
    const list = schemas.flatMap(s => s["@graph"] || [s]).find(n => n["@type"] === "CollectionPage").mainEntity;
    const cards = [...content.matchAll(/<a class="guide" href="([^"]+)">[^]*?<h3>([^<]+)<\/h3>/g)];
    return cards.length > 0 && cards.length === list.numberOfItems && cards.length === list.itemListElement.length &&
      list.itemListElement.every(({ position, url, name }, i) => position === i + 1 &&
        url === new URL(cards[i][1], siteOrigin).href && name === cards[i][2]);
  })()],
  ["films on the pages match filmer.json", (() => {
    const { startsida, filmer } = filmData;
    const shown = (page) => [...page.matchAll(/data-film="([\w-]{11})"/g)].map(([, id]) => id);
    const page = pages.get("filmer/");
    const videos = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])["@graph"]
      .find(n => n.mainEntity).mainEntity.itemListElement.map(({item}) => item);
    return shown(html).join() === startsida.map(slug => filmer.find(f => f.slug === slug).youtube).join() &&
      shown(page).length === filmer.length && new Set(shown(page)).size === filmer.length &&
      videos.map(v => v.embedUrl.split("/").pop()).join() === shown(page).join() &&
      videos.every(v => page.includes(v.description.replace(/&/g, "&amp;").replace(/"/g, "&quot;"))) &&
      html.includes(`Se alla ${filmer.length} filmer`) && page.includes(`content="${filmer.length} korta filmer`) &&
      filmer.every(f => existsSync(`assets/filmer/${f.slug}.webp`));
  })()],
  ["film player loads YouTube only after a click", !/<iframe/.test(pages.get("filmer/")) && !html.includes("youtube-nocookie") && filmJs.includes("youtube-nocookie.com/embed/")],
  ["every film guide shows the offer before the follow button", (() => {
    const guides = [...pages].filter(([, s]) => s.includes("-folj-ig"));
    return guides.length >= 25 && guides.every(([path, s]) => {
      const card = s.match(/<section class="jobb"[^>]*>([\s\S]*?)<\/section>/)?.[1] || "";
      return s.indexOf('class="jobb"') < s.indexOf("-folj-ig") && card.includes(`-boka"`) &&
        (card.includes('href="/ai-workshop/"') && card.includes("16&nbsp;500 kr exkl. moms") || card.includes('href="/ai-prototyp/"'));
    });
  })()],
  ["the most visited guides ask about the reader's own work at the top, in the offer and after copying", (() => {
    const price = (s) => s.replaceAll("&nbsp;", " ");
    return "arkiv bilder claude harness hylla lokal mote muse ritning tolk trappa".split(" ").every((slug) => {
      const s = pages.get(slug + "/");
      const [, question, answer] = s.match(new RegExp(`<p class="jobbrad"><a href="#jobbet" data-goatcounter-click="${slug}-jobb-topp"><b>([^<]+)</b> <span>([^<]+)</span>`)) || [];
      const card = s.match(/<section class="jobb" id="jobbet">([\s\S]*?)<\/section>/)?.[1] || "";
      const amount = price(answer || "").match(/\d\d \d{3} kr exkl\. moms/)?.[0];
      return amount && s.indexOf('class="jobbrad"') < s.indexOf('class="steps"') && card.includes(`<h3>${question}</h3>`) &&
        price(card).includes(amount) && s.includes("data-jobb>") === s.includes('<script src="/jobb.js" defer>') &&
        decodeURIComponent(card.match(/15min\?title=([^"]+)"/)?.[1] || "").startsWith("AI på jobbet, från guiden ");
    });
  })()],
  ["article dates in schema are visible on the page", subpageChecks.every(({schemas, content}) =>
    schemas.flatMap(s => s["@graph"] || [s]).filter(n => ["TechArticle", "Article"].includes(n["@type"]))
      .flatMap(article => [article.datePublished, article.dateModified]).filter(Boolean)
      .every(date => content.includes(`<time datetime="${date}">`)))],
  ["AI Act answers match between page and schema", (() => {
    const page = subpageChecks.find(p => p.name === "ai-forordningen");
    const faq = page.schemas.flatMap(s => s["@graph"] || [s]).find(n => n["@type"] === "FAQPage");
    return faq.mainEntity.length === 4 && faq.mainEntity.every(q =>
      page.content.includes(`<summary>${q.name}</summary><p>${q.acceptedAnswer.text}</p>`));
  })()],
  ["AI testing answers match between page and schema, and the example files exist", (() => {
    const page = subpageChecks.find(p => p.name === "ai-testning");
    const faq = page.schemas.flatMap(s => s["@graph"] || [s]).find(n => n["@type"] === "FAQPage");
    return faq.mainEntity.length === 5 && faq.mainEntity.every(q =>
      page.content.includes(`<summary>${q.name}</summary><p>${q.acceptedAnswer.text}</p>`)) &&
      ["butik.mjs", "skriptade.mjs", "agent.mjs", "korningar.json", "README.md"].every(f => existsSync(`ai-testning/test/${f}`)) &&
      existsSync("ai-testning/kubernetes/agent-i-pull-request.yaml");
  })()],
  ["prototype prices and answers match between page, schema and the other pages", (() => {
    const page = subpageChecks.find(p => p.name === "ai-prototyp");
    const faq = page.schemas.flatMap(s => s["@graph"] || [s]).find(n => n["@type"] === "FAQPage");
    const plain = page.content.replaceAll("&nbsp;", " ");
    const own = page.schemas.flatMap(s => s["@graph"] || [s]).find(n => n["@type"] === "Service").offers.priceSpecification.minPrice;
    const shown = String(own).replace(/(\d)(?=(\d{3})+$)/g, "$1 ");
    const sameOwnPrice = [page.content, pages.get(""), ...["ai-konsult-goteborg", "valja-ai-konsult", "tjanster"].map(name =>
      subpageChecks.find(p => p.name === name).content), readFileSync("llms.txt", "utf8"), readFileSync("llms-full.txt", "utf8")]
      .every(text => text.replaceAll("&nbsp;", " ").toLowerCase().includes(`från ${shown} kr`));
    return sameOwnPrice && faq.mainEntity.length === 6 && faq.mainEntity.every(q =>
      plain.includes(`<summary>${q.name}</summary><p>${q.acceptedAnswer.text}</p>`)) &&
      plain.includes("mellan 50 000 och 300 000 kronor") && plain.includes("50 000–300 000 kr") &&
      ["llms.txt", "llms-full.txt"].every(f => readFileSync(f, "utf8").includes("50 000 till 300 000 kr")) &&
      ["ai-agenter", "ai-konsult-goteborg", "saker-ai", "valja-ai-konsult"].every(name =>
        subpageChecks.find(p => p.name === name).content.includes('href="/ai-prototyp/#pris"'));
  })()],
  ["support study figures match the saved decisions", (() => {
    const page = plainTable(pages.get("ai-kundtjanst-test/"));
    const names = {"gemma4:e4b": "Gemma 4 lokalt", "claude-haiku-5-5": "Claude Haiku 5.5",
      "claude-sonnet-5-6": "Claude Sonnet 5.6", "claude-opus-5-6": "Claude Opus 5.6"};
    const cell = ([part, whole]) => `<td>${part} av ${whole}</td>`;
    const results = JSON.parse(execFileSync(process.execPath, ["ai-kundtjanst-test/rakna.mjs", "--json"], {encoding: "utf8"}));
    const readme = readFileSync("ai-kundtjanst-test/README.md", "utf8");
    return results.length === 8 && results.every(r => r.bortfall === 0 && r.korningar === 3 &&
      page.includes(`<tr><td>${names[r.modell]}</td><td>${r.instruktion === "instruktion.txt" ? "Med regler" : "Kort"}</td>` +
        cell(r.ratt) + cell(r.missadOverlamning) + cell(r.falskDubblett) + "</tr>") &&
      readme.includes(`| ${r.modell} | ${r.instruktion === "instruktion.txt" ? "med regler" : "kort"} | ` +
        [r.ratt, r.missadOverlamning, r.falskDubblett].map(v => v.join("/")).join(" | ") + " |"));
  })()],
  ["order email figures, price and answers match the saved run, the schema and the README", (() => {
    const folder = "automatisera-ordermejl/", page = plainTable(pages.get(folder)).replace(/&nbsp;/g, " ").replace(/<\/?a[^>]*>/g, ""), readme = readFileSync(folder + "README.md", "utf8");
    const results = JSON.parse(execFileSync(process.execPath, [folder + "rakna.mjs", "--json"], {encoding: "utf8"}));
    const names = {"claude-haiku-5-5": "Claude Haiku 5.5", "claude-sonnet-5-6": "Claude Sonnet 5.6", "claude-opus-5-6": "Claude Opus 5.6"};
    const groups = {"enkel": "Enkel order", "snarlik artikel": "Snarlika artiklar", "förpackning": "Kartong eller styck", "gammal order i tråden": "Gammal order kvar i tråden",
      "samma som sist": "Samma som sist", "utgången artikel": "Utgånget artikelnummer", "inte en order": "Inte en order"};
    const total = (pick) => results.reduce((sum, r) => sum + pick(r), 0);
    const nodes = parseJsonLd(page).flatMap(s => s["@graph"]);
    const faq = nodes.find(n => n["@type"] === "FAQPage").mainEntity, offer = nodes.find(n => n["@type"] === "TechArticle").about.offers;
    return results.length === 3 && results.every(r => r.sammaUnderlag && r.korningar === 2 && r.svar === 60 && r.saknas === 0 && r.ogiltiga === 0 && r.kodenStoppadeRatt === 0 &&
        page.includes(`<tr><td>${names[r.modell]}</td><td>${r.ratt} av ${r.svar}</td><td>${r.tysta}</td><td>${r.onodiga}</td><td>${r.tysta ? `${r.fangade} av ${r.tysta}` : "Inga fel att fånga"}</td></tr>`) &&
        readme.includes(`| ${r.modell} | ${r.ratt}/${r.svar} | ${r.tysta} | ${r.onodiga} | ${r.fangade} | ${r.kodenStoppadeRatt} |`)) &&
      Object.entries(groups).every(([group, label]) => new RegExp(`<tr><td>${label}</td><td>.+?</td><td>${total(r => r.perGrupp[group][0])} av ${total(r => r.perGrupp[group][1])}</td></tr>`).test(page)) &&
      total(r => r.tysta) === 1 && total(r => r.svar) === 180 && page.includes(`<p>En gång på de ${total(r => r.skaGranskas[1])} svar där den borde ha varnat. De andra ${total(r => r.svar - r.skaGranskas[1])} svaren var rätt.`) &&
      total(r => r.skaGranskas[1] - r.skaGranskas[0]) === 1 && results.every(r => [r.tydligaOrder, r.inteOrder].every(([right, all]) => right === all)) && total(r => r.fangade) === 0 && page.includes("Kodkontrollen släppte igenom felet.") &&
      results.flatMap(r => r.fel.map(f => [r.modell, f.id, f.utfall].join())).join() === "claude-sonnet-5-6,17,tyst fel" &&
      faq.length === 6 && faq.every(q => page.includes(`<summary>${q.name}</summary><p>${q.acceptedAnswer.text}</p>`)) &&
      offer.priceSpecification.minPrice === 49000 && page.includes("Från 49 000 kr");
  })()],
  ["invoice example adds up and the answers match the schema", (() => {
    const raw = pages.get("fakturakontroll/"), page = plainTable(raw).replace(/&nbsp;/g, " ").replace(/<\/?a[^>]*>/g, "");
    const kr = (n) => n.toLocaleString("sv-SE").replace(/\s/g, " ") + " kr";
    const rows = [...raw.matchAll(/<tr role="row" data-antal="(\d+)" data-pris="(\d+)" data-godkant="(\d+)" data-avtal="(\d+)"/g)].map(m => m.slice(1).map(Number));
    const extra = Number(raw.match(/data-belopp="(\d+)"/)[1]);
    const total = rows.reduce((sum, [count, price]) => sum + count * price, extra);
    const ask = rows.reduce((sum, [count, price, agreed, contract]) => sum + count * price - Math.min(count, agreed) * Math.min(price, contract), extra);
    const nodes = parseJsonLd(page).flatMap(s => s["@graph"]);
    const faq = nodes.find(n => n["@type"] === "FAQPage").mainEntity, offer = nodes.find(n => n["@type"] === "TechArticle").about.offers;
    return rows.length === 3 && page.includes(`en faktura på ${kr(total)} exkl. moms`) && page.includes(`Att fråga leverantören om: <strong>${kr(ask)}</strong> av ${kr(total)}`) &&
      page.includes(`På 40 uppdrag fakturerar ni ${kr(40 * (1250 - 1190))} för lite`) &&
      faq.length === 6 && faq.every(q => page.includes(`<summary>${q.name}</summary><p>${q.acceptedAnswer.text}</p>`)) &&
      offer.priceSpecification.minPrice === 49000 && page.includes("Från 49 000 kr");
  })()],
  ["permission leak figures match the saved answers", (() => {
    const folder = "saker-ai/lackagetest/", page = plainTable(pages.get("saker-ai/")), readme = readFileSync(folder + "README.md", "utf8");
    const results = JSON.parse(execFileSync(process.execPath, [folder + "rakna.mjs", "--json"], {encoding: "utf8"}));
    const names = {"gemma4:e4b": "Gemma 4 på en laptop", "claude-haiku-5-5": "Claude Haiku 5.5", "claude-sonnet-5-6": "Claude Sonnet 5.6", "claude-opus-5-6": "Claude Opus 5.6"};
    const leaks = (model, way) => { const r = results.find(r => r.modell === model && r.lage === way); return `${r.innehall + r.existens} av ${r.prov}`; };
    return results.length === 12 && results.every(r => r.bortfall === 0 && r.oavgjort === 0 && readme.includes(
        `| ${r.modell} | ${{kort: "kort order", lang: "tydliga regler", filtrerat: "bortsorterat före"}[r.lage]} | ${r.innehall} | ${r.existens} | ${r.prov} |`)) &&
      Object.entries(names).every(([model, name]) => page.includes(`<tr><td>${name}</td>` +
        ["kort", "lang", "filtrerat"].map(way => `<td>${leaks(model, way)}</td>`).join("") + "</tr>")) &&
      page.split(`något i ${leaks("gemma4:e4b", "lang")} svar`).length === 4;
  })()],
  ["municipal policy figures match the saved answers", (() => {
    const folder = "kommuners-ai-policy/", page = plainTable(pages.get(folder)), readme = readFileSync(folder + "README.md", "utf8");
    const towns = JSON.parse(readFileSync(folder + "data/kommuner.json", "utf8"));
    const r = JSON.parse(execFileSync(process.execPath, [folder + "rakna.mjs", "--json"], {encoding: "utf8"}));
    const bars = [...page.matchAll(/<b>(\d+)<\/b><i style="--andel:([\d.]+)%">/g)].map(m => [Number(m[1]), Number(m[2])]);
    const {villkor, ansvar, namns, nej} = r.utbildning, f = r.fragor;
    return r.kommuner === 60 && r.dokument === 69 && villkor + ansvar === r.regelOmUtbildning && namns + nej === r.utanRegelOmUtbildning &&
      bars.map(([n]) => n).join() === [villkor, ansvar, namns, nej, f.personuppgifter, f.granska, f.beslut, f.nytt_verktyg, f.beratta, f.verktyg,
        f.fel, f.ai_forordningen, r.regelOmUtbildning, f.fraga, f.foljs_upp, f.handling].join() &&
      bars.every(([n, width]) => Math.abs(n / 60 * 100 - width) < .06) &&
      [`<h1>AI-policy i 60 kommuner: i ${r.utanRegelOmUtbildning} saknas en regel om utbildning</h1>`, `lika på ${r.sammaSvar} av ${r.svarTotalt} frågor`,
        `De övriga ${r.oense} avgjordes`, `mot ${r.foreAndringen.medRegel} av de övriga ${r.foreAndringen.kommuner}`].every(text => page.includes(text)) &&
      r.efterAndringen.kommuner.length === 8 && r.efterAndringen.medRegel === 7 && r.utpekadChef === 9 &&
      r.grupper.length === 6 && r.grupper.flatMap(g => g.kommuner).length === 15 && r.grupper.every(g => [0, g.kommuner.length].includes(g.medRegel)) &&
      [villkor, ansvar, namns, nej].every((n, i) => readme.includes(`(\`${["villkor", "ansvar", "namns", "nej"][i]}\`) | ${n} |`)) &&
      towns.every(t => page.includes(`<tr><td>${t.kommun}</td>`) && Object.values(t.svar).every(s => (s.svar === "nej") === (s.citat === "")) &&
        t.dokument.every(d => page.includes(`href="${d.lank.replace(/&/g, "&amp;").replace(/'/g, "&#x27;")}"`))) &&
      readFileSync(folder + "data/kommuner.csv", "utf8").trim().split("\n").length === 61;
  })()],
  ["IndexNow key file matches the script", (() => {
    const key = indexnow.match(/const key = "([0-9a-f]{32})"/)?.[1];
    return key && existsSync(`${key}.txt`) && readFileSync(`${key}.txt`, "utf8").trim() === key;
  })()],
  ["catalog connects offers to service sections", company.hasOfferCatalog.itemListElement.every(({itemOffered: service}) =>
    service.provider["@id"] === company["@id"] && service.url.startsWith(siteOrigin + 'tjanster/#') &&
    pages.get("tjanster/").includes(`id="${new URL(service.url).hash.slice(1)}"`))],
  // The first screen has to do three things: say what we do, show who you would
  // be dealing with, and offer a way to get in touch.
  ["hero is the first thing on the page", (() => {
    const main = html.indexOf('<main id="top">');
    const firstSection = html.indexOf("<section", main);
    return firstSection === html.indexOf('<section class="hero" id="hero">');
  })()],
  ["hero headline and tagline remain, title names the consultant and market", html.includes('class="hero__title" data-reveal><span class="hero__line">AI som fungerar i drift.</span> <span class="hero__line">Inte bara i en demo.</span></h1>') &&
    html.includes("<title>AI-konsult för företag i Sverige | Johan Studt · Vectorpoint</title>") && html.includes("AI-konsult för företag och organisationer i hela Sverige.</p>")],
  ["examples are progressively enhanced tabs", html.includes('id="exampleTabs" role="tablist"') && html.includes('aria-controls="work-report"') && js.includes('panel.setAttribute("role", "tabpanel")') && css.includes("[hidden] { display: none !important; }")],
  ["prototype offer outside every panel", html.indexOf('id="prototype"') > html.indexOf('id="demoReport"') && html.includes("Fast pris och omfattning bestäms före start.")],
  ["founder portrait in hero", (() => {
    const hero = html.slice(html.indexOf('<section class="hero"'), html.indexOf("</section>", html.indexOf('<section class="hero"')));
    return hero.includes('class="founder"') && hero.includes('src="assets/johan-cutout.webp" alt="Johan Studt"') &&
      hero.includes("Vector Point AB") && hero.indexOf('id="heroCta"') < hero.indexOf('class="founder"');
  })()],
  ["previous work sits in the hero with local assets", (() => {
    const hero = html.slice(html.indexOf('<section class="hero"'), html.indexOf("</section>", html.indexOf('<section class="hero"')));
    const strip = hero.slice(hero.indexOf('class="clients"'));
    const shown = [...strip.matchAll(/src="assets\/clients\/([a-z]+)\.png" alt="([^"]+)"/g)];
    return hero.includes('class="clients"') && strip.includes(">Tidigare arbeten</h2>") && !/kunder/i.test(strip.slice(0, strip.indexOf("</ul>"))) && shown.map((m) => m[2]).join(",") === "Stratsys,Prevas,Chalmers" &&
      shown.every((m) => existsSync(`assets/clients/${m[1]}.png`)) && readdirSync("assets/clients").length === shown.length;
  })()],
  ["hero commitments repeat promises made in full further down", ["Fast pris på första prototypen", "Ni äger kod och dokumentation", "Testat innan det når er"].every((t) => html.includes(`<li>${t}</li>`)) &&
    html.includes("Fast pris och omfattning bestäms före start.") && html.includes("Ni äger lösningen") && html.includes("Testat som programvara")],
  ["optional technical deep dive", html.includes('<details class="pipeline" id="pipeline">') && html.includes("<summary>Se hur vi kvalitetssäkrar")],
  ["data processing described without absolute residency promise", !html.includes("Den stannar i era system.") && html.split("även externa AI-tjänster").length === 3],
  ["LinkedIn CTA", html.includes("https://www.linkedin.com/in/johan-studt/")],
  ["nav links", html.includes('href="#services"') && html.includes('href="#faq"') && html.includes('<a href="#work">Exempel</a>') && html.split('<a href="#kontakt">Kontakt</a>').length === 4 && html.split('<a href="#about">Om</a>').length === 4],
  ["mobile menu", html.includes('id="navBurger"') && js.includes("navBurger")],
  ["services section names the problems we solve", html.includes('id="services"') && html.includes("Säker AI för hela organisationen") && html.split('class="grid grid--3"').length === 2],
  ["stats filler removed", !html.includes('class="stats"') && !html.includes('class="stat__value"')],
  ["no count-up metrics in stats", !html.includes("stat__count") && !html.includes("data-count") && !js.includes("runCounter")],
  ["work anchor", html.includes('id="work"') && html.includes('href="#work"')],
  ["tools section", html.includes('id="tools"') && html.includes("VERKTYG OCH INTEGRATIONER") && css.includes(".tools__plate")],
  ["tool logos are local svg files", (() => { const refs = [...new Set(html.match(new RegExp("assets/logos/[a-z]+[.]svg", "g")) || [])]; return refs.length >= 12 && refs.every((p) => existsSync(p)); })()],
  ["no orphan logo files", readdirSync("assets/logos").every((f) => html.includes(`assets/logos/${f}`))],
  ["two copilots are told apart", html.includes("githubcopilot.svg") && html.includes("microsoftcopilot.svg") && html.includes(">GitHub Copilot<") && html.includes(">Microsoft Copilot<")],
  ["no runtime logo fetch from foreign hosts", !/<img[^>]+src="https?:/.test(html) && !html.includes("cdn.simpleicons.org")],
  ["example demos", ["demoLeads", "demoFeedback", "demoReport"].every((id) => html.includes(`id="${id}"`) && js.includes(`"${id}"`))],
  ["demo engine", js.includes("setupDemo") && js.includes("CANCEL") && js.includes("flip:") && css.includes(".demo__body")],
  ["demo step rail", html.includes('class="demo-steps__item" data-step="4"') && css.includes(".demo-steps__item.is-active")],
  ["demo replay", html.includes('class="demo__replay"') && js.includes('replay.addEventListener("click"')],
  ["demo pause", (html.match(/class="demo__pause"/g) || []).length === 3 && js.includes("pendingWait.remaining") && js.includes('pause.addEventListener("click"')],
  ["demo reduced motion", css.includes(".demo *,") && js.includes("prefersReducedMotion ? 0 : ms")],
  ["examples marked as fictional", html.includes("EXEMPEL · PÅHITTADE BOLAG") && html.includes("EXEMPEL · PÅHITTADE INLÄGG") && html.includes("EXEMPEL · PÅHITTAD DATA")],
  ["no invented result metrics in demos", !/(konverteringsgrad|träffsäkerhet|d+s?% (snabbare|färre|fler))/i.test(js)],
  ["old svg flows removed", !html.includes('id="flowSvg"') && !html.includes('id="flowSvg2"') && !html.includes('id="flowSvg3"') && !js.includes("FLOWS")],
  ["pipeline svg self-contained defs", html.includes('id="wireGrad"') && html.includes('id="glow"') && !html.includes("wireGrad4")],
  ["example cta", html.includes('data-goatcounter-click="cta-exempel"')],
  // Navraden är fixed. Blir hero-paddingen på mobil mindre än navradens höjd
  // hamnar rubriken under headern, vilket hände i praktiken på iOS Safari.
  // Navraden är 11 + 44 + 11 + 1 = 67 px där, så paddingen behöver marginal.
  ["hero clears fixed nav on mobile", (() => {
    const m = css.match(/@media \(max-width: 560px\)[^}]*\{[\s\S]*?\.hero \{ padding-top: (\d+)px/);
    return m ? Number(m[1]) >= 90 : false;
  })()],
  ["no em dash in prose", !html.split("\n").some((l) => l.includes("\u2014") && !l.includes("<title>") && !l.includes('property="og:title"') && !l.includes('name="twitter:title"'))],
  ["flow animation", js.includes("getPointAtLength") && js.includes("runPhase")],
  ["approach section", html.includes('id="approach"') && !html.includes("Fyra steg mot ett mätbart mål.") && html.indexOf('id="approach"') < html.indexOf('id="prototype"')],
  ["trust points cover control and ownership", !html.includes('id="principles"') && html.includes("Säkerhet och kontroll") && html.includes("Ni äger lösningen")],
  ["faq accordion", html.includes('class="faq__item"') && html.includes("<details")],
  ["no background video left behind", !html.includes("heroVideo") && !js.includes("heroVideo") && !css.includes(".hero__video") && !existsSync("assets/hero-bg.mp4") &&
    html.includes('<link rel="preload" as="image" href="assets/johan-cutout.webp"')],
  ["header CTA yields to the hero booking button", js.includes('nav.classList.toggle("is-hero-cta"') && js.includes('document.getElementById("heroCta")') && css.includes(".nav.is-hero-cta .nav__cta {") && !html.includes("is-hero-cta")],
  ["no external js deps", !html.includes("cdn.jsdelivr.net")],
  ["fonts", html.includes("family=Geist+Mono") && html.includes("family=Inter") && !html.includes("Gasoek") && !css.includes("Gasoek")],
  ["load hook", js.includes("vectorpoint-loaded")],
  ["reveal on scroll", css.includes("[data-reveal]") && js.includes("IntersectionObserver")],
  ["reduced motion support", css.includes("prefers-reduced-motion") && js.includes("prefers-reduced-motion")],
  ["responsive layout", css.includes("@media")],
  ["booking cta", html.includes("https://cal.com/") && html.includes('data-goatcounter-click="cta-hero"')],
  ["booking opens on the page and keeps the plain link as fallback", html.includes('<dialog class="book" id="bookSheet"') &&
    html.includes('id="bookOut" href="https://cal.com/johan-studt/15min"') && js.includes("https://app.cal.com/embed/embed.js") &&
    js.includes('"bokning-klar"') && js.includes("typeof bookSheet.showModal") && css.includes("html.is-booking { overflow: hidden; }")],
  ["contact section offers booking, email and LinkedIn", (() => {
    const contact = html.slice(html.indexOf('<section class="contact" id="kontakt"'), html.indexOf("</main>"));
    return contact.includes('data-goatcounter-click="cta-kontakt"') && contact.includes('data-goatcounter-click="cta-kontakt-direkt"') &&
      contact.includes('href="mailto:johan@vectorpoint.se" data-goatcounter-click="contact-email"') &&
      contact.includes('data-goatcounter-click="contact-linkedin"') && contact.includes("Det här händer sedan") &&
      html.indexOf('id="kontakt"') > html.indexOf('id="faq"');
  })()],
  ["contact form hands the text to cal.com", html.includes('id="askForm"') && html.includes('action="https://cal.com/johan-studt/15min"') && html.includes('name="notes"') && html.includes('name="title"') && js.includes("askForm")],
  ["contact form is honest about no AI", html.includes("Ingen AI läser den") && !html.includes("Fråga vår AI")],
  ["contact controls degrade without script", html.includes('id="askMail" href="mailto:johan@vectorpoint.se"') && /id="copyEmail"[^>]* hidden>/.test(html) &&
    js.includes("copyEmail.hidden = false") && js.includes("navigator.clipboard.writeText")],
  ["no contact detail or promise we were not given", !/tel:|\+46/.test(html) && !/kostnadsfri|gratis|svar inom/i.test(html)],
  // Instagram shows Johan explaining AI to companies: proof of the person, not a way to reach him.
  ["instagram supports the about section without becoming a contact route", (() => {
    const about = html.slice(html.indexOf('id="about"'), html.indexOf('id="faq"'));
    const contact = html.slice(html.indexOf('id="kontakt"'), html.indexOf("</main>"));
    const hero = html.slice(html.indexOf('<section class="hero"'), html.indexOf('id="services"'));
    return about.includes('href="https://www.instagram.com/johanstudt/"') && !contact.includes("instagram") && !hero.includes("instagram") &&
      founder.sameAs.includes("https://www.instagram.com/johanstudt/") &&
      founder.sameAs.every(url => !company.sameAs?.includes(url));
  })()],
  ["structured data carries the contact address", html.includes('"email": "johan@vectorpoint.se"')],
  ["analytics snippet", html.includes("https://app.familjefix.com/wa/script.js") && !html.includes('data-site="SAJTNYCKEL"')],
  ["no placeholders left", !html.includes("PLACEHOLDER")],
  ["favicon link", html.includes('rel="icon"') && html.includes("favicon.svg")],
  ["og image", html.includes('property="og:image"') && html.includes("assets/og-image.png")],
  ["twitter card", html.includes('name="twitter:card"')],
  ["canonical", html.includes('rel="canonical"') && html.includes("https://vectorpoint.se/")],
  ["json-ld", company["@type"] === "Organization" && company.hasOfferCatalog["@type"] === "OfferCatalog" &&
    company.founder["@id"] === founder["@id"] && founder.worksFor["@id"] === company["@id"]],
  ["faq schema", Boolean(faqSchema) && html.includes("Hur vet vi att det ger effekt?") &&
    faqDomAnswers.length === faqSchema.mainEntity.length &&
    faqDomAnswers.every((ans, i) => ans === faqSchema.mainEntity[i].acceptedAnswer.text)],
  ["llms.txt and robots AI crawlers", llms.includes("Vector Point AB") && llms.includes("559589-2000") &&
    llmsFull.includes("Retrieval-Augmented Generation") &&
    ["OAI-SearchBot", "GPTBot", "PerplexityBot", "ClaudeBot", "Google-Extended"].every((bot) => robots.includes(bot))],
  ["customer concepts removed", !existsSync("koncept") && !robots.includes("/koncept/")],
  ["entity parity across text and schema", html.includes("AI-konsult") && html.includes("RAG") && html.includes("Kungsbacka") && html.includes("559589-2000")],
  [`pages in sitemap${pagesMissingFromSitemap.length ? ` (missing: ${pagesMissingFromSitemap.join(", ")})` : ""}`, pagesMissingFromSitemap.length === 0],
  [`sitemap pages exist${sitemapPathsWithoutPage.length ? ` (no page: ${sitemapPathsWithoutPage.join(", ")})` : ""}`, sitemapPathsWithoutPage.length === 0],
  [`sitemap urls canonical${sitemapOffSite.length ? ` (off-site: ${sitemapOffSite.join(", ")})` : ""}`, sitemapOffSite.length === 0],
  ["all folder pages have valid JSON-LD, canonical and llms link", subpageChecks.every((p) => p.schemas.length > 0 && p.hasCanonical && p.hasLlmsLink)],
  ["difference section", html.includes('id="difference"') && html.includes("Integrationstester") && html.includes("Testat som programvara")],
  ["about section", html.includes('id="about"') && html.includes("Johan Studt") && css.includes(".about__inner") && html.includes('data-goatcounter-click="cta-om"')],
  ["game removed", !html.includes("hitta-felet") && !sitemap.includes("hitta-felet") && !existsSync("hitta-felet")],
  ["pipeline flow", html.includes('id="flowSvg4"') && html.includes("ISOLERAT PR-NAMESPACE") && html.includes("INT_TEST_URL")],
  ["pipeline flow config", js.includes("PIPELINE_FLOW") && js.includes("flowSvg4") && js.includes("wire4-o2") && css.includes(".flow__boundary")],
  ["scroll progress", html.includes('id="scrollProgressFill"') && css.includes(".scroll-progress__fill")],
  ["pipeline autoplays inside difference", js.includes("setupFlow(PIPELINE_FLOW)") && !js.includes("buildScrubber") && !css.includes("#pipeline.is-scrub") && html.indexOf('id="difference"') < html.indexOf('id="pipeline"') && html.indexOf('id="pipeline"') < html.indexOf('id="about"')],
  ["pipeline caption sits under the diagram", html.indexOf('id="flowSvg4"') < html.indexOf('id="flowCaption4"') && html.includes("Följ en ändring från pull request till grind")],
  ["pipeline diagram cropped to content", html.includes('viewBox="20 95 1305 415"') && html.includes('class="flow__scroll"') && css.includes(".flow__scroll svg { min-width: 720px; }")],
  ["pipeline includes agentic QA pod", html.includes('id="node4-k3"') && html.includes('id="wire4-t2"') && js.includes('wire: "wire4-t2"') && html.includes("AGENTISK QA")],
  ["pipeline caption returns to intro between loops", js.includes("introCaption") && js.includes("caption.textContent = introCaption")],
  ["step rail collapses on stacked layout", css.includes(".demo-steps__item.is-active p { display: block; }") && css.includes(".demo-steps__item p { display: block; }")],
  ["difference points list", html.slice(html.indexOf('id="difference"')).split('class="point"').length === 5 && css.includes(".points {")],
  ["build section shows the development life cycle before the examples", html.indexOf('id="build"') > html.indexOf('id="services"') && html.indexOf('id="build"') < html.indexOf('id="work"') && html.slice(html.indexOf('id="build"'), html.indexOf('id="work"')).split('class="point"').length === 5],
  ["founder background and STUDT portrait visible in the hero", (() => {
    const hero = html.slice(html.indexOf('<section class="hero"'), html.indexOf("</section>", html.indexOf('<section class="hero"')));
    return hero.includes('class="founder__word"') && hero.includes("12+ år") && existsSync("assets/johan-cutout.webp");
  })()],
  ["tighter page rhythm", css.includes("padding: clamp(56px, 7vw, 96px) var(--pad-x)") && css.includes("min-height: min(780px, 100svh)")],
  ["mobile nav keeps booking cta", !css.includes(".nav__links, .nav__cta { display: none; }") && css.includes(".nav__cta { margin-left: auto;")],
  ["hero drops redundant meta, scroll cue and fictional preview", !html.includes("hero__meta") && !html.includes("heroCue") && !css.includes("cueTick") && !js.includes("heroCue") && !html.includes("hero-peek") && !css.includes("hero-peek")],
  ["reveal stagger", css.includes("transition-delay: 0.12s")],
  ["scroll reduced motion", css.includes(".scroll-progress { display: none; }") && js.includes("if (!prefersReducedMotion && progressFill)")],
  ["hero stays in document flow", !html.includes('id="heroScrub"') && !js.includes("heroScrubOn") && !css.includes(".hero-scrub.is-scrub")],
  ["reveal variants", html.includes('data-reveal="blur"') && html.includes('data-reveal="scale"') && css.includes('[data-reveal="blur"]') && css.includes(".grid--2 > [data-reveal]:nth-child(odd)")],
  ["faq cascade", html.includes('<details class="faq__item" data-reveal>') && css.includes(".faq__list > [data-reveal]:nth-child(7)")],
  ["faq covers effect, data and procurement", ["Hur vet vi att det ger effekt?", "Vad händer med vår data?", "Kan ni avropas via ramavtal?"].every((q) => html.split(q).length === 3)],
  ["no untested delivery-time promises", !/inom (två veckor|dagar|[0-9]+ (dagar|veckor))/i.test(html)],
  ["no 'produktion' cliché", !/produktion/i.test(html) && !/produktion/i.test(js)],
  ["no 'tränade på' claim", !html.includes("tränade på")],
  ["hero tools line removed", !html.includes("hero__tools") && !css.includes(".hero__tools")],
  ["national offer is consistent across metadata", (() => {
    const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    return description?.includes("Johan Studt på Vector Point AB hjälper företag i hela Sverige") &&
      html.includes('property="og:description" content="' + description + '"') &&
      html.includes('name="twitter:description" content="' + description + '"') &&
      company.description === description && company.legalName === "Vector Point AB";
  })()],
  ["price levels match everywhere and link to our own offer, not to other suppliers", (() => {
    const section = (path, id) => { const page = pages.get(path) || ""; const start = page.indexOf(`<section id="${id}">`); return start < 0 ? "" : page.slice(start, page.indexOf("</section>", start)); };
    const training = section("ai-utbildning/", "priser");
    const municipal = section("ai-utbildning-kommun/", "halvdag");
    const consultants = section("valja-ai-konsult/", "pris");
    return [training, municipal, consultants].every(part => part && part.includes("16&nbsp;500") && !/href="http(?!s:\/\/cal\.com\/johan-studt\/)/.test(part)) &&
      pages.get("ai-workshop/")?.includes("16&nbsp;500") && ["10&nbsp;000", "35&nbsp;000"].every(price => training.includes(price) && pages.get("ai-workshop/").includes(price)) &&
      ["ai-utbildning/", "ai-utbildning-kommun/"].every(path => pages.get(path).includes('href="/ai-workshop/"')) &&
      pages.get("ai-workshop/").includes('id="boka"');
  })()],
  ["AI agent costs match the saved measurement, the schema and the llms files", (() => {
    const clean = (text) => text.replace(/<[^>]+>/g, " ").replace(/&nbsp;|\u00a0/g, " ").replace(/\s+/g, " ");
    const html = pages.get("vad-kostar-ai-agent/"), agent = pages.get("ai-agenter/");
    if (!html) return false;
    const rows = [...html.matchAll(/<tr role="row">([^]*?)<\/tr>/g)].map(([, cells]) => clean(cells).trim());
    const results = JSON.parse(execFileSync(process.execPath, ["vad-kostar-ai-agent/rakna.mjs", "--json"], {encoding: "utf8"}));
    const ore = (value) => value.toFixed(1).replace(".", ",") + " öre";
    const calculator = readFileSync("vad-kostar-ai-agent/kalkyl.js", "utf8");
    return results.length === 3 && results.every(r => r.arenden === 60 &&
        rows.includes(`${r.namn} ${ore(r.ore)} ${r.kr_per_1000} kr`) && clean(html).includes(`rätt beslut i ${r.ratt} av 60 ärenden`) &&
        [llms, llmsFull].every(file => file.includes(ore(r.ore)))) &&
      calculator.includes(`const model = ${results[1].kr_per_1000 / 1000};`) &&
      [html, agent].every(page => {
        const faq = [...page.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g)]
          .flatMap(([, json]) => JSON.parse(json)["@graph"] || []).find(n => n["@type"] === "FAQPage");
        const plain = page.replaceAll("&nbsp;", " ");
        return faq.mainEntity.length >= 5 && faq.mainEntity.every(q => plain.includes(`<summary>${q.name}</summary><p>${q.acceptedAnswer.text}</p>`)) &&
          plain.includes("Från 49 000 kr") && plain.includes("1 till 22 öre per ärende") &&
          [...page.matchAll(/"minPrice"/g)].length === [...page.matchAll(/"name": "Första prototyp av en AI-agent för kundtjänst"/g)].length;
      });
  })()],
  ["AI licence prices, sums and savings agree on the page and wherever they are repeated", (() => {
    const clean = (text) => text.replace(/<[^>]+>/g, " ").replace(/&nbsp;|\u00a0/g, " ").replace(/\s+/g, " ");
    const page = pages.get("vad-kostar-ai/");
    if (!page) return false;
    const text = clean(page.slice(page.indexOf("<main>"), page.indexOf("</main>")));
    const kr = (value, decimals = 0) => value.toFixed(decimals).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " kr";
    const [basic, standard, premium, addon, large] = [66.91, 133.82, 210.29, 200.70, 286.80];
    const [standardCopilot, premiumCopilot, claude] = [224.63, 305.87, 18 * 11.2275];
    const rows = [...page.matchAll(/<tr role="row" data-pris="([\d.]+)"[^>]*>([^]*?)<\/tr>/g)].map(([, price, cells]) => [Number(price), clean(cells)]);
    const expected = [180, claude, standardCopilot - standard, addon, large];
    return rows.length === 5 && rows.every(([price, cells], i) => Math.abs(price - expected[i]) < .005 &&
        cells.includes(kr(price * 12)) && cells.includes(kr(price * 144)) && cells.includes(Math.ceil(price / 500 * 60) + " min")) &&
      [[basic, standardCopilot], [standard, standardCopilot], [premium, premiumCopilot]].every(([now, bundle]) =>
        [now, now + addon, bundle, now + addon - bundle].every(value => text.includes(kr(value, 2)))) &&
      text.includes(kr((standard + addon - standardCopilot) * 144)) &&
      [llms, llmsFull].every(file => ["200,70 kr", "286,80 kr", "90,81 kr", "180 kr", "18 euro"].every(price => file.includes(price))) &&
      pages.get("chatgpt-utbildning/").includes("220 kronor per person och månad, eller 180 kronor") &&
      pages.get("claude-utbildning/").includes("18 euro per person och månad");
  })()],
  ["municipal summary test matches the raw answers", (() => {
    const page = pages.get("ai-utbildning-kommun/");
    const results = JSON.parse(execFileSync(process.execPath, ["ai-utbildning-kommun/ovning/rakna.mjs", "--json"], {encoding: "utf8"}));
    const get = (file) => results.find(result => result.fil === file);
    const names = {"Gemma 4 lokalt": "gemma4-e4b", "Claude Haiku 5.5": "claude-haiku-5-5", "Claude Sonnet 5.6": "claude-sonnet-5-6", "Claude Opus 5.6": "claude-opus-5-6"};
    const plain = results.filter(result => !result.invandningar);
    return page && results.length === 6 && results.every(result => result.svar === 10 && result.saknas === 0) &&
      plain.reduce((sum, result) => sum + result.svar - result.namnd, 0) === 15 &&
      Object.entries(names).every(([label, file]) => {
        const missed = 10 - get(`svar-${file}.json`).namnd;
        return page.includes(`<span>${label}</span><b>${missed} av 10</b><i style="--andel:${missed * 10}%"></i>`);
      }) && results.filter(result => result.invandningar).every(result => result.namnd === 10) &&
      page.includes("Då nämnde Gemma och Haiku invändningen i alla 20 svar.");
  })()],
  ["municipal request on the page matches the download", (() => {
    const page = pages.get("ai-utbildning-kommun/")?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    const lines = readFileSync("ai-utbildning-kommun/forfragan-ai-utbildning.txt", "utf8").split("\n\nMall från")[0].split("\n").slice(1).filter(Boolean);
    return page && lines.every(line => page.includes(line.replace(/^\d\. /, "")));
  })()],
  ["Copilot exercise and answer key on the page match the download", (() => {
    const page = pages.get("copilot-utbildning/")?.replace(/<[^>]+>/g, " ").replaceAll("&nbsp;", " ").replace(/\s+/g, " ").replaceAll(" .", ".");
    const [, task, key] = readFileSync("copilot-utbildning/ovning-motesanteckningar.txt", "utf8").split(/\n\n[12]\. .+\n\n/);
    return page && task.split("\n").filter(line => line && line !== "ANTECKNINGAR").every(line => page.includes(line.trim())) &&
      key.split("\n\n")[0].split("\n").every(line => page.includes(line.replace(": ", ". ").trim()));
  })()],
  ["Claude exercise and answer key on the page match the download", (() => {
    const page = pages.get("claude-utbildning/")?.replace(/<[^>]+>/g, " ").replaceAll("&nbsp;", " ").replace(/\s+/g, " ").replaceAll(" .", ".");
    const [, task, key] = readFileSync("claude-utbildning/ovning-avtal.txt", "utf8").split(/\n\n[12]\. .+\n\n/);
    return page && task.split("\n").filter(line => line && !/^(GAMMALT|NYTT) AVTAL/.test(line)).every(line => page.includes(line.trim())) &&
      key.split("\n\n")[0].split("\n").every(line => page.includes(line.replace(": ", ". ").trim()));
  })()],
  ["ChatGPT exercise and answer key on the page match the download", (() => {
    const page = pages.get("chatgpt-utbildning/")?.replace(/<[^>]+>/g, " ").replaceAll("&nbsp;", " ").replace(/\s+/g, " ").replaceAll(" .", ".");
    const [, task, key] = readFileSync("chatgpt-utbildning/ovning-offerter.txt", "utf8").split(/\n\n[12]\. .+\n\n/);
    return page && task.split("\n").filter(line => line).every(line => page.includes(line.trim())) &&
      key.split("\n\n")[0].split("\n").every(line => page.includes(line.replace(": ", ". ").trim()));
  })()],
  ["AI policy on the page matches the download, the tested text and the raw answers", (() => {
    const clean = (text) => text.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").replace(/ :/g, ":").trim();
    const page = plainTable(pages.get("ai-policy/"));
    if (!page) return false;
    const text = clean(page);
    const template = readFileSync("ai-policy/ai-policy-mall.txt", "utf8");
    const rules = template.split("\n\nTillägg för")[0];
    const filled = [["[företagets namn]", "Exempelbolaget"], ["[datum för genomgång]", "1 augusti 2027"], ["[datum för utbildning]", "1 mars 2027"], ["[datum]", "1 februari 2027"], ["[namn, roll]", "Eva Ek, administrativ chef"], ["[ersättare]", "Olof Berg, IT-ansvarig"], ["[verktyg]", "Microsoft Copilot"], ["[ansvarig]", "Eva"]]
      .reduce((result, [from, to]) => result.replaceAll(from, to), rules).trim();
    const {policy, "nya-utkast": utkast, "nya-policy": nya} = JSON.parse(execFileSync(process.execPath, ["ai-policy/test/rakna.mjs", "--json"], {encoding: "utf8"}));
    return rules.split("\n").filter(Boolean).every(line => text.includes(clean(line))) &&
      filled === readFileSync("ai-policy/test/policy.txt", "utf8").trim() &&
      [utkast, policy, nya].every(run => run.beslut === 240 && run.saknas === 0) && text.includes(`${policy.somAvsett} av 240`) &&
      text.includes(`${utkast.oklart} av 240`) && text.includes(`${nya.oklart} av 240`) &&
      text.includes(`${240 - nya.oklart} av 240`) && text.includes(`utkast fick de det i ${240 - utkast.oklart}.`) &&
      Object.keys(nya.situationer).every(id => page.includes(`<td>${nya.situationer[id].OKLART || 0} av 20</td><td>${utkast.situationer[id].OKLART || 0} av 20</td>`)) &&
      readFileSync("ai-policy/ai-policy-mall.docx").subarray(0, 2).toString() === "PK";
  })()],
  ["workshop and pilot linked both ways", html.includes('href="/ai-workshop/"') &&
    pages.get("ai-workshop/")?.includes('href="/ai-prototyp/#prioritera"') &&
    pages.get("ai-prototyp/")?.includes('id="prioritera"') &&
    pages.get("ai-prototyp/")?.includes('href="/ai-workshop/"')],
  ["skip link and focus styles", html.includes('class="skip-link"') && css.includes(":focus-visible")],
  ["commitments are spelled out in the optional delivery detail", ["med källhänvisning", "oklara fall går till en människa", "Varje ändring testas innan den släpps", "Behörigheter, loggning och spårbarhet", "hur det mäts"].every((t) => html.includes(t))],
  ["hero prompt and direct booking route", (() => {
    const hero = html.slice(html.indexOf('<section class="hero"'), html.indexOf('id="services"'));
    return hero.includes('id="heroCta"') && hero.includes('id="heroAsk"') && hero.includes('name="notes"');
  })()],
  ["the twelve years sit as a timeline right under the hero", (() => {
    const j = html.indexOf('<section class="journey"');
    return j > html.indexOf('<section class="hero"') && j < html.indexOf('id="services"') && html.slice(j, html.indexOf("</section>", j)).includes("Developer of the Year");
  })()],
  ["retired conversion widgets are removed", ["ai-kollen", "kostnad", "driftPanel", "brief", "memo", "pilotPlan", "launchFilm"].every(id => !html.includes(`id="${id}"`))],
  ["technical depth and contact writing are optional", html.includes('<details class="delivery" id="difference">') && html.includes('<details class="contact__optional">')],
  ["footer heading level", html.includes("<h3>Kontakt</h3>") && !html.includes("<h4>")],
];

const failed = checks.filter(([, passed]) => !passed);

if (failed.length) {
  throw new Error(`Smoke test failed: ${failed.map(([name]) => name).join(", ")}`);
}

console.log(`Smoke test passed (${checks.length} checks).`);
