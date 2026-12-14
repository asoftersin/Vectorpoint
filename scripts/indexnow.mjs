// Meddelar Bing och andra sökmotorer i IndexNow att sidor har ändrats.
// Kör efter att ändringen är live. Utan adresser visas bara hjälp.
//   npm run indexnow -- /ai-forordningen/ /lokal/
//   npm run indexnow -- --alla
// Nyckeln är offentlig och bevisar bara att vi styr domänen. Protokoll: https://www.indexnow.org/documentation
import { readFile } from "node:fs/promises";

const origin = "https://vectorpoint.se";
const key = "96982cfa38f33060d09b00a525d8822c";
const sitemap = await readFile(new URL("../sitemap.xml", import.meta.url), "utf8");
const known = [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(([, url]) => url);
const args = process.argv.slice(2);
if (!args.length) {
  console.log("Ange sökvägar som /lokal/ eller --alla för hela sitemapen.");
  process.exit(1);
}
const urlList = args.includes("--alla") ? known : args.map((path) => new URL(path, origin).href);
const unknown = urlList.filter((url) => !known.includes(url));
if (unknown.length) throw new Error(`Finns inte i sitemap.xml: ${unknown.join(", ")}`);

// Skicka bara sådant som redan går att läsa på den publika sajten.
for (const url of [`${origin}/${key}.txt`, ...urlList]) {
  const response = await fetch(url, { method: "HEAD" });
  if (!response.ok) throw new Error(`${url} svarar ${response.status}. Vänta tills sidan är publicerad.`);
}

const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: "vectorpoint.se", key, urlList }),
});
console.log(`${response.status} ${response.statusText} för ${urlList.length} adresser`);
if (!response.ok) process.exit(1);
