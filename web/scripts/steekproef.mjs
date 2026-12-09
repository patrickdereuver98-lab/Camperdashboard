#!/usr/bin/env node
// Steekproef op juistheid van de vertrekregel (LANCERING D.1, review 16 november R86: maandelijks herhalen).
//
//   node web/scripts/steekproef.mjs trek [--zaad steekproef-2026-12-08] [--vast 20] [--vrij 10] [--sluit-uit a.json,b.json]
//       Trekt gelaagd uit de gepubliceerde plekken met een getoonde vertrekregel en een website: laag "vast"
//       (vaste vertrektijd) en laag "vrij_per24" (Zonder vertrektijd). Volgorde = md5(id || zaad), dus herhaalbaar.
//       Plekken uit eerdere steekproeven (JSON met een veld slug) gaan eruit. Schrijft JSON naar stdout (via sql.sh).
//   node web/scripts/steekproef.mjs telling <steekproef.json>[,<steekproef2.json>…] <uitkomst.json> [...]
//       Telt de oordelen per laag (meerdere rondes opgeteld: trekkingen met komma's, uitkomsten als losse bestanden) en geeft juistheid = juist / (juist + fout) met een Wilson-interval van 95%.
//       "twijfel" telt apart en gaat niet in de noemer; het verslag noemt elke twijfel bij naam.
//
// Geen persoonsgegevens: het script leest en schrijft alleen slug, naam, website en de vertrekvelden.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

export const OORDELEN = ["juist", "fout", "twijfel", "site_zegt_niets", "niet_leesbaar"];
const SLUG = /^[a-z0-9-]{1,200}$/;
const ZAAD = /^[A-Za-z0-9._-]{1,80}$/;

/**
 * Wilson-interval (95%) voor k successen uit n; null als n = 0.
 * @param {number} k
 * @param {number} n
 * @returns {{ p: number, laag: number, hoog: number } | null}
 */
export function wilson(k, n, z = 1.96) {
  if (!Number.isInteger(k) || !Number.isInteger(n) || k < 0 || n < 0 || k > n) throw new Error(`Ongeldige telling ${k}/${n}`);
  if (n === 0) return null;
  const p = k / n;
  const z2 = z * z;
  const noemer = 1 + z2 / n;
  const midden = (p + z2 / (2 * n)) / noemer;
  const marge = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / noemer;
  return { p, laag: Math.max(0, midden - marge), hoog: Math.min(1, midden + marge) };
}

/**
 * SQL voor de gelaagde trekking. Alleen vaste waarden en gecontroleerde slugs gaan erin.
 * @param {{ zaad: string, vast: number, vrij: number, uitsluiten?: string[] }} o
 */
export function trekSql({ zaad, vast, vrij, uitsluiten = [] }) {
  if (!ZAAD.test(zaad)) throw new Error(`Ongeldig zaad "${zaad}"`);
  for (const n of [vast, vrij]) if (!Number.isInteger(n) || n < 0 || n > 500) throw new Error(`Ongeldige laaggrootte ${n}`);
  const slugs = [...new Set(uitsluiten)];
  for (const s of slugs) if (!SLUG.test(s)) throw new Error(`Ongeldige slug "${s}"`);
  const uit = slugs.length ? `and slug not in (${slugs.map((s) => `'${s}'`).join(",")})` : "";
  return `with basis as (
  select p.*, case when departure = 'vast' then 'vast' else 'vrij_per24' end as laag,
         md5(p.id::text || '${zaad}') as h
  from public.places p
  where status = 'published' and website is not null
    and departure is not null and departure_check is distinct from 'afgewezen'
    ${uit}
), genummerd as (
  select *, row_number() over (partition by laag order by h) rn from basis
)
select laag, slug, name, kind, province, website, departure, checkout_until, checkin_from, departure_check, times_note,
       coalesce(sources->>'website_parser', '') parser, (sources->'beheer') is not null as beheer_bewerkt
from genummerd where (laag = 'vast' and rn <= ${vast}) or (laag = 'vrij_per24' and rn <= ${vrij}) order by laag, rn;`;
}

/**
 * @typedef {{ juist: number, fout: number, twijfel: number, site_zegt_niets: number, niet_leesbaar: number,
 *   juistheid: { p: number, laag: number, hoog: number } | null }} Stand
 */

/**
 * Telt oordelen per laag. Elke uitkomst moet bij een plek uit de steekproef horen en een bekend oordeel hebben.
 * @param {{ slug: string, laag: string }[]} steekproef
 * @param {{ slug: string, vertrek: { oordeel: string } }[]} uitkomsten
 * @returns {{ lagen: (Stand & { laag: string })[], totaal: Stand, ontbreekt: string[] }}
 */
export function telling(steekproef, uitkomsten) {
  const laagVan = new Map();
  for (const p of steekproef) {
    if (laagVan.has(p.slug)) throw new Error(`Plek "${p.slug}" staat dubbel in de steekproef`);
    laagVan.set(p.slug, p.laag);
  }
  const gezien = new Set();
  /** @type {Record<string, Record<string, number>>} */
  const perLaag = {};
  for (const u of uitkomsten) {
    const laag = laagVan.get(u.slug);
    if (!laag) throw new Error(`Uitkomst voor onbekende plek "${u.slug}"`);
    if (gezien.has(u.slug)) throw new Error(`Dubbele uitkomst voor "${u.slug}"`);
    gezien.add(u.slug);
    const o = u.vertrek?.oordeel;
    if (!OORDELEN.includes(o)) throw new Error(`Onbekend oordeel "${o}" bij "${u.slug}"`);
    perLaag[laag] ??= Object.fromEntries(OORDELEN.map((x) => [x, 0]));
    perLaag[laag][o] += 1;
  }
  const ontbreekt = steekproef.filter((p) => !gezien.has(p.slug)).map((p) => p.slug);
  /** @param {Record<string, number>} t */
  const stand = (t) =>
    /** @type {Stand} */ ({
      juist: t.juist, fout: t.fout, twijfel: t.twijfel, site_zegt_niets: t.site_zegt_niets, niet_leesbaar: t.niet_leesbaar,
      juistheid: wilson(t.juist, t.juist + t.fout),
    });
  const lagen = Object.entries(perLaag).map(([laag, t]) => ({ laag, ...stand(t) }));
  const tot = Object.fromEntries(OORDELEN.map((x) => [x, lagen.reduce((s, l) => s + l[/** @type {keyof Stand} */ (x)], 0)]));
  return { lagen, totaal: stand(tot), ontbreekt };
}

const pct = (x) => `${Math.round(x * 100)}%`;

/** Markdown-tabel van een telling. */
export function tabel({ lagen, totaal }) {
  const rij = (naam, t) =>
    `| ${naam} | ${t.juist} | ${t.fout} | ${t.twijfel} | ${t.site_zegt_niets} | ${t.niet_leesbaar} | ${
      t.juistheid ? `${pct(t.juistheid.p)} | ${pct(t.juistheid.laag)} tot ${pct(t.juistheid.hoog)}` : "n.v.t. | n.v.t."
    } |`;
  return [
    "| Laag | Juist | Fout | Twijfel | Site zegt niets | Niet leesbaar | Juistheid | Interval (95%) |",
    "|---|---|---|---|---|---|---|---|",
    ...lagen.map((l) => rij(l.laag, l)),
    rij("**Totaal**", totaal),
  ].join("\n");
}

function main(argv) {
  const [cmd, ...rest] = argv;
  if (cmd === "trek") {
    const opt = { zaad: `steekproef-${new Date().toISOString().slice(0, 10)}`, vast: 20, vrij: 10, uitsluiten: [] };
    for (let i = 0; i < rest.length; i += 2) {
      const [k, v] = [rest[i], rest[i + 1]];
      if (k === "--zaad") opt.zaad = v;
      else if (k === "--vast") opt.vast = Number(v);
      else if (k === "--vrij") opt.vrij = Number(v);
      else if (k === "--sluit-uit")
        opt.uitsluiten = v.split(",").flatMap((f) => JSON.parse(readFileSync(f, "utf8")).map((x) => x.slug));
      else throw new Error(`Onbekende optie ${k}`);
    }
    const sh = path.join(path.dirname(fileURLToPath(import.meta.url)), "sql.sh");
    process.stdout.write(execFileSync(sh, [trekSql(opt)], { encoding: "utf8" }));
    return;
  }
  if (cmd === "telling") {
    const [s, ...u] = rest;
    if (!s || !u.length) throw new Error("Gebruik: telling <steekproef.json>[,…] <uitkomst.json> [...]");
    const lees = (f) => JSON.parse(readFileSync(f, "utf8"));
    const res = telling(s.split(",").flatMap(lees), u.flatMap(lees));
    console.log(tabel(res));
    if (res.ontbreekt.length) console.log(`\nZonder uitkomst: ${res.ontbreekt.join(", ")}`);
    return;
  }
  throw new Error("Gebruik: steekproef.mjs trek|telling …");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  }
}
