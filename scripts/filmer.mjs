// Skriver filmerna i filmer/filmer.json till startsidan och /filmer/.
//   node scripts/filmer.mjs
// Ny film: lägg till den i filmer.json och spara omslaget som assets/filmer/<slug>.webp (432 × 768).
// "startsida" i filen styr vilka filmer som visas på startsidan och i vilken ordning.
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const TEMAN = [
  ["jobb", "På jobbet", "Möten, mejl och uppgifter som tar tid. Här finns också det som kan gå fel."],
  ["bygg", "Bygg själv", "Du kan göra samma sak på din egen dator. Flera av filmerna har färdiga prompter."],
  ["forsta", "Förstå AI", "Hur modellerna fungerar, vad som är nytt och vad du kan strunta i."],
  ["hemma", "Hemma och på resan", "Små saker att prova AI på innan du använder den i arbetet."],
];
const MANADER = "januari februari mars april maj juni juli augusti september oktober november december".split(" ");
const esc = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const tid = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const datum = (d) => { const [y, m, dag] = d.split("-").map(Number); return `${dag} ${MANADER[m - 1]} ${y}`; };

const { startsida, filmer } = JSON.parse(await readFile("filmer/filmer.json", "utf8"));
filmer.sort((a, b) => b.datum.localeCompare(a.datum));
for (const f of filmer) {
  if (!existsSync(`assets/filmer/${f.slug}.webp`)) throw new Error(`Omslag saknas: assets/filmer/${f.slug}.webp`);
  if (!TEMAN.some(([id]) => id === f.tema)) throw new Error(`Okänt tema för ${f.slug}: ${f.tema}`);
  if (f.lank && !existsSync(`.${f.lank}index.html`)) throw new Error(`Sidan ${f.lank} finns inte (${f.slug})`);
}

const lank = (f, rubrik) => `<a class="film__lank" href="https://www.youtube.com/shorts/${f.youtube}" target="_blank" rel="noreferrer" data-film="${f.youtube}" data-goatcounter-click="film-${f.slug}">
              <span class="film__bild"><img src="/assets/filmer/${f.slug}.webp" alt="" width="432" height="768" loading="lazy" decoding="async"><span class="film__spela"><svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M2.5 1.2v9.6L10.8 6z" fill="currentColor"/></svg><span class="film__dold">Spela, </span>${tid(f.sekunder)}</span></span>
              <${rubrik} class="film__titel">${esc(f.titel)}</${rubrik}>
            </a>`;
const mer = (f) => f.lank ? `<a class="film__mer" href="${f.lank}">${esc(f.lanktext)}<span class="film__dold"> till filmen ${esc(f.titel)}</span></a>` : "";

const skriv = async (fil, delar) => {
  let html = await readFile(fil, "utf8");
  for (const [namn, innehall] of Object.entries(delar)) {
    const monster = new RegExp(`(<!-- ${namn}:start -->)[\\s\\S]*?(<!-- ${namn}:slut -->)`);
    if (!monster.test(html)) throw new Error(`Markeringen ${namn} saknas i ${fil}`);
    html = html.replace(monster, (_, a, b) => `${a}\n${innehall}\n${b}`);
  }
  await writeFile(fil, html);
};

await skriv("index.html", {
  filmer: `        <ul class="filmer filmer--rad">
${startsida.map((slug) => {
    const f = filmer.find((film) => film.slug === slug);
    if (!f) throw new Error(`Filmen ${slug} finns inte`);
    return `          <li class="film">
            ${lank(f, "h3")}
            <p class="film__text">${esc(f.text)}</p>
            ${mer(f)}
          </li>`;
  }).join("\n")}
        </ul>`,
  "filmer-antal": `<a class="btn btn--ghost" href="/filmer/" data-goatcounter-click="filmer-alla">Se alla ${filmer.length} filmer</a>`,
});

// Antalet i sidans beskrivning följer med.
await writeFile("filmer/index.html", (await readFile("filmer/index.html", "utf8")).replace(/content="\d+ korta filmer/g, `content="${filmer.length} korta filmer`));

const ld = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Hem", item: "https://vectorpoint.se/" },
      { "@type": "ListItem", position: 2, name: "Filmer", item: "https://vectorpoint.se/filmer/" },
    ] },
    {
      "@type": "CollectionPage", "@id": "https://vectorpoint.se/filmer/#webpage", isPartOf: { "@id": "https://vectorpoint.se/#website" }, name: "Korta filmer om AI på svenska", url: "https://vectorpoint.se/filmer/", inLanguage: "sv",
      dateModified: filmer[0].datum,
      author: { "@type": "Person", "@id": "https://vectorpoint.se/#founder", name: "Johan Studt" },
      publisher: { "@type": "Organization", "@id": "https://vectorpoint.se/#organization", name: "Vector Point AB", url: "https://vectorpoint.se/" },
      mainEntity: {
        "@type": "ItemList", numberOfItems: filmer.length,
        itemListElement: TEMAN.flatMap(([id]) => filmer.filter((f) => f.tema === id)).map((f, i) => ({
          "@type": "ListItem", position: i + 1,
          item: {
            "@type": "VideoObject", name: f.titel, description: f.text, inLanguage: "sv",
            thumbnailUrl: `https://vectorpoint.se/assets/filmer/${f.slug}.webp`, uploadDate: f.uppladdad,
            duration: `PT${Math.floor(f.sekunder / 60)}M${f.sekunder % 60}S`, embedUrl: `https://www.youtube.com/embed/${f.youtube}`,
          },
        })),
      },
    },
  ],
};
await skriv("filmer/index.html", {
  "filmer-data": `  <script type="application/ld+json">\n${JSON.stringify(ld, null, 1)}\n  </script>`,
  "filmer-uppdaterad": `<time datetime="${filmer[0].datum}">${datum(filmer[0].datum)}</time>`,
  "filmer-lista": TEMAN.map(([id, rubrik, ingress]) => `      <section id="${id}">
        <h2>${rubrik}</h2>
        <p class="section-sub">${ingress}</p>
        <ul class="filmer filmer--lista">
${filmer.filter((f) => f.tema === id).map((f) => `          <li class="film">
            ${lank(f, "h3")}
            <div class="film__ovrigt"><time class="film__datum" datetime="${f.datum}">${datum(f.datum)}</time>
            <p class="film__text">${esc(f.text)}</p>
            ${mer(f)}</div>
          </li>`).join("\n")}
        </ul>${id === "jobb" ? `
        <div class="card" style="margin-top:40px">
          <h3>Vill ni lära er det här på jobbet?</h3>
          <p>Digital halvdag för upp till 12 personer. Ni övar på era egna arbetsuppgifter. 16&nbsp;500 kr exkl. moms för hela gruppen.</p>
          <p style="margin-top:16px"><a class="btn btn--ghost" href="/ai-workshop/" data-goatcounter-click="filmer-halvdag">Se halvdagen</a></p>
        </div>` : ""}
      </section>`).join("\n\n"),
});
console.log(`${filmer.length} filmer, senast ${filmer[0].datum}`);
