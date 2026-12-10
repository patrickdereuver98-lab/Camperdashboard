// Doorway-meting van de landingspagina's (backlog 44). Telt per pagina de plekken, de plekken met bekende
// vertrektijd en het prijsbereik, en zegt wat een andere drempel met de sitemap doet. Alleen lezen.
//
//   node --no-warnings --import ./tests/register.mjs scripts/seo-doorway.ts [--bron=<url of bestand>] [--dunste=25]
//
// Standaard leest het script de plekkenlijst van https://camperdashboard.vercel.app/api/places (gepubliceerde plekken).
import { readFileSync } from "node:fs";
import { drempelEffect, dunste, landingRows } from "../src/lib/seo-doorway.ts";
import { MIN_PLACES } from "../src/lib/seo-pages.ts";
import type { PlaceSummary } from "../src/lib/types.ts";

const arg = (naam: string) => process.argv.find((a) => a.startsWith(`--${naam}=`))?.slice(naam.length + 3);
const bron = arg("bron") ?? "https://camperdashboard.vercel.app/api/places";
const aantal = Number(arg("dunste") ?? 25);

const tekst = /^https?:/.test(bron) ? await (await fetch(bron)).text() : readFileSync(bron, "utf8");
const all = JSON.parse(tekst) as PlaceSummary[];
const rows = landingRows(all);

const euro = (n?: number) => (n === undefined ? "" : `€ ${n.toFixed(2).replace(".", ",")}`);
console.log(`Bron: ${bron}, ${all.length} plekken, MIN_PLACES = ${MIN_PLACES}\n`);
console.log("| Drempel | Provincie | Plaats | Eiland | Uitslapers | Totaal in sitemap |\n|---|---|---|---|---|---|");
for (const e of drempelEffect(rows, [3, 4, 5, 6, 8, 10])) console.log(`| ${e.drempel}${e.drempel === MIN_PLACES ? " (nu)" : ""} | ${e.perSoort.provincie} | ${e.perSoort.plaats} | ${e.perSoort.eiland} | ${e.perSoort.uitslapers} | ${e.totaal} |`);
console.log(`\nDunste indexeerbare pagina's (${aantal}):\n`);
console.log("| Pagina | Plekken | Met vertrektijd | Met prijs | Prijsbereik |\n|---|---|---|---|---|");
for (const r of dunste(rows, aantal)) console.log(`| ${r.path} | ${r.places} | ${r.knownDeparture} | ${r.priced} | ${r.priced ? `${euro(r.priceMin)} tot ${euro(r.priceMax)}` : ""} |`);
