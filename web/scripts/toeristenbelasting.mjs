#!/usr/bin/env node
// Toeristenbelasting per gemeente (backlog taak 64, T2 van 12 december 2026). Alleen lezen: dit script wijzigt niets.
//
//   node web/scripts/toeristenbelasting.mjs telling [Gemeente ...]
//       Telt de gepubliceerde plekken met "toeristen" in `price_extras`, zoekt per plek de gemeente op bij de
//       PDOK Locatieserver (reverse, type gemeente: de gemeente waarin het punt ligt) en print een Markdown-tabel per
//       gemeente. Met namen erachter ook per plek in die gemeenten het bedrag dat wij tonen.
//
//   node web/scripts/toeristenbelasting.mjs register <jaar> Gemeente [Gemeente ...]
//       Zoekt in het Gemeenteblad (repository.overheid.nl, SRU, tier 1) naar een verordening toeristenbelasting of
//       verblijfsbelasting voor dat jaar. Een treffer is nog geen bedrag: lees de tekst en neem het tarief over met
//       citaat, URL en datum van raadplegen (docs/data/toeristenbelasting-2027-2026-12-12.md).
//
// Nodig voor `telling`: SUPABASE_ACCESS_TOKEN (via web/scripts/sql.sh). Geen persoonsgegevens: alleen id, slug, naam,
// coördinaten en de toeslagen.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const SRU = "https://repository.overheid.nl/sru";
const PDOK = "https://api.pdok.nl/bzk/locatieserver/search/v3_1/reverse";

/** De toeslag(en) voor toeristenbelasting uit `price_extras`. */
export function toeristenToeslagen(extras) {
  return (Array.isArray(extras) ? extras : []).filter((e) => /toerist/i.test(String(e?.label ?? "")));
}

/** CQL-zoekvraag voor de verordening van één gemeente, gepubliceerd vanaf `vanaf` (jjjj-mm-dd). */
export function registerQuery(gemeente, vanaf) {
  if (!/^[\p{L} .'-]+$/u.test(gemeente)) throw new Error(`Ongeldige gemeentenaam "${gemeente}"`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(vanaf)) throw new Error(`Ongeldige datum "${vanaf}"`);
  return (
    `c.product-area==officielepublicaties and dt.creator=="${gemeente}" and dt.date>=${vanaf}` +
    ` and (dt.title any "toeristenbelasting" or dt.title any "verblijfsbelasting")`
  );
}

const ontsnap = (s) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

/** Records uit een SRU-antwoord van het Gemeenteblad: titel, datum, gemeente en link. */
export function parseRegister(xml) {
  const totaal = Number(/<sru:numberOfRecords>(\d+)</.exec(xml)?.[1] ?? 0);
  const records = [...xml.matchAll(/<sru:record>([\s\S]*?)<\/sru:record>/g)].map(([, r]) => ({
    titel: ontsnap(/<dcterms:title>([\s\S]*?)<\/dcterms:title>/.exec(r)?.[1]?.trim() ?? ""),
    datum: /<dcterms:available>([^<]*)</.exec(r)?.[1] ?? null,
    gemeente: /<dcterms:creator[^>]*>([^<]*)</.exec(r)?.[1] ?? null,
    url: /<gzd:preferredUrl>([^<]*)</.exec(r)?.[1] ?? null,
  }));
  return { totaal, records };
}

/** Hoort de titel bij de verordening van dat belastingjaar? ("... toeristenbelasting 2027", "... Teylingen 2027") */
export function isVerordeningVoorJaar(titel, jaar) {
  return /verordening/i.test(titel) && /(toeristen|verblijfs)belasting/i.test(titel) && new RegExp(`\\b${jaar}\\b`).test(titel);
}

function sql(query) {
  const script = path.join(path.dirname(fileURLToPath(import.meta.url)), "sql.sh");
  return JSON.parse(execFileSync(script, [query], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
}

async function gemeenteVan(lat, lng) {
  const url = `${PDOK}?lat=${lat}&lon=${lng}&type=gemeente&rows=1&fl=gemeentenaam,gemeentecode,afstand`;
  for (let poging = 1; poging <= 4; poging++) {
    try {
      const res = await fetch(url);
      if (res.status >= 400 && res.status < 500) return null; // ongeldige vraag (bv. geen coördinaten): niet herhalen
      if (!res.ok) throw new Error(`PDOK ${res.status}`);
      const doc = (await res.json()).response?.docs?.[0];
      return doc && doc.afstand === 0 ? doc.gemeentenaam : null; // afstand 0: het punt ligt in de gemeente
    } catch (e) {
      if (poging === 4) throw e;
      await new Promise((r) => setTimeout(r, 1000 * poging));
    }
  }
  return null;
}

const euro = (n) => (n == null ? "" : `€ ${Number(n).toFixed(2).replace(".", ",")}`);

async function telling(namen) {
  const plekken = sql(
    `select id, slug, name, lat, lng, price_eur, tourist_tax_included, price_extras from public.places
     where status = 'published' and price_extras::text ilike '%toeristen%' order by slug`,
  );
  let i = 0;
  const werker = async () => {
    while (i < plekken.length) {
      const p = plekken[i++];
      p.gemeente = await gemeenteVan(p.lat, p.lng);
    }
  };
  await Promise.all(Array.from({ length: 8 }, werker));
  const per = new Map();
  for (const p of plekken) per.set(p.gemeente ?? "(onbekend)", [...(per.get(p.gemeente ?? "(onbekend)") ?? []), p]);
  console.log(`Gepubliceerde plekken met "toeristen" in price_extras: ${plekken.length}, in ${per.size} gemeenten.\n`);
  console.log("| Gemeente | Plekken |\n|---|---|");
  for (const [g, ps] of [...per].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])))
    console.log(`| ${g} | ${ps.length} |`);
  for (const naam of namen) {
    const ps = per.get(naam) ?? [];
    console.log(`\n## ${naam}: ${ps.length} plekken\n\n| Plek | Prijs | Inbegrepen | Toeristenbelasting bij ons |\n|---|---|---|---|`);
    for (const p of ps) {
      const tb = toeristenToeslagen(p.price_extras).map((e) => `${euro(e.amount)} ${e.unit ?? "(geen eenheid)"}`);
      console.log(`| \`${p.slug}\` | ${euro(p.price_eur)} | ${p.tourist_tax_included ?? ""} | ${tb.join("; ")} |`);
    }
  }
}

async function register(jaar, namen) {
  if (!/^\d{4}$/.test(jaar)) throw new Error(`Ongeldig jaar "${jaar}"`);
  const vanaf = `${Number(jaar) - 1}-06-01`;
  for (const g of namen) {
    const url = `${SRU}?operation=searchRetrieve&version=2.0&maximumRecords=20&query=${encodeURIComponent(registerQuery(g, vanaf))}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`SRU ${res.status} voor ${g}`);
    const { totaal, records } = parseRegister(await res.text());
    if (totaal > records.length) console.log(`${g}: let op, ${totaal} treffers, alleen de eerste ${records.length} bekeken`);
    const raak = records.filter((r) => isVerordeningVoorJaar(r.titel, jaar));
    console.log(`${g}: ${raak.length ? "" : `geen verordening ${jaar} in het Gemeenteblad (gezocht vanaf ${vanaf})`}`);
    for (const r of raak) console.log(`  ${r.datum} ${r.titel} ${r.url}`);
    // Een doorlopende verordening zonder jaartal in de titel telt hier niet; noem de overige treffers.
    for (const r of records.filter((x) => !raak.includes(x))) console.log(`  (ander) ${r.datum} ${r.titel} ${r.url}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [modus, ...rest] = process.argv.slice(2);
  const klaar = modus === "telling" ? telling(rest) : modus === "register" ? register(rest[0], rest.slice(1)) : null;
  if (!klaar) {
    console.error("Gebruik: toeristenbelasting.mjs telling [Gemeente ...] | register <jaar> Gemeente [...]");
    process.exit(2);
  }
  klaar.catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
