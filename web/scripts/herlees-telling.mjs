#!/usr/bin/env node
// Herlees-portie (backlog taak 19, sprintplan B1): telling vóór en na een gerichte herlezing door de stealth-lezer.
//
//   node web/scripts/herlees-telling.mjs <private.herlees_jjjjmmdd> [--json]
//       Leest de stand vooraf uit de back-uptabel (zie docs/data/herlees-portie-2026-12-09/aanvulling.sql), legt die
//       naast de live plek, de stealth-wachtrij en de wissende voorstellen in de Triage Inbox, en telt per kernfeit
//       wat erbij kwam, wat veranderde en wat verdween. Lat (sprintplan B1): hoogstens 3% van de gelezen plekken
//       met een gewist kernfeit. Een voorstel om te wissen telt mee: dat is een lezing die een kernfeit kwijt is.
//       Een voorstel dat apply_scrape later zelf afwijst (de site noemt het veld weer) telt niet. De noemer is het
//       aantal plekken dat zonder fout gelezen is. Bron 'pipeline' omvat ook de gewone scraper; die slaat plekken met
//       een geslaagde stealth-lezing over, maar een voorstel is niet hard aan de stealth-lezer toe te schrijven.
//       apply_scrape maakt geen tweede wis-voorstel als er al één openstaat: zulke plekken staan apart als bovengrens.
//
//   node web/scripts/herlees-telling.mjs <private.herlees_jjjjmmdd> --per-plek
//       Per plek de bron (domein van de eigen website, staat ook op de plekpagina) en de uitkomst, als Markdown-tabel
//       (T4, backlog 40: "verslag met per plek bron en uitkomst").
//
// Geen persoonsgegevens: het script leest alleen id, status en de kernvelden, nooit e-mail of telefoon.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

/** De kernfeiten van apply_scrape (`core`): alleen deze tellen voor de lat. */
export const KERN = ["departure", "checkout_until", "price_eur", "season", "open_all_year"];
/** Alle getelde velden: de kernfeiten plus de toeslagen die bij een prijs horen (apart in de tabel, niet in de lat). */
export const VELDEN = [...KERN, "price_extras"];
export const LAT = 0.03;
/** Backlog 66: komen er uit een portie meer dan zoveel voorstellen in de Triage Inbox, dan geen volgende portie zolang
 * P22 (mag de bewaker wis-voorstellen met advies "afwijzen" afwijzen) open staat. */
export const STOP_VOORSTELLEN = 60;
const TABEL = /^private\.herlees_\d{8}$/;

/** @param {string} tabel */
export function tellingSql(tabel) {
  if (!TABEL.test(tabel)) throw new Error(`Ongeldige tabel "${tabel}" (verwacht private.herlees_jjjjmmdd)`);
  const voor = VELDEN.map((f) => `'${f}', to_jsonb(b.${f})`).join(", ");
  const na = VELDEN.map((f) => `'${f}', to_jsonb(p.${f})`).join(", ");
  return `select b.place_id, p.slug,
       lower(regexp_replace(coalesce(p.website, ''), '^([a-z]+://)?(www\\.)?([^/:?#]+).*$', '\\3', 'i')) as bron,
       b.reason, b.status as status_voor, p.status as status_na,
       jsonb_build_object(${voor}) as voor,
       jsonb_build_object(${na}) as na,
       q.done_at is not null and q.done_at >= b.snap_at as gelezen,
       q.last_error as fout,
       coalesce((select jsonb_agg(distinct u.field_changed) from public.updates_queue u
                  where u.place_id = b.place_id and u.created_at >= b.snap_at and u.source = 'pipeline'
                    and u.status <> 'rejected' and u.new_value = 'null'::jsonb), '[]'::jsonb) as voorstel_wissen,
       coalesce((select jsonb_agg(distinct u.field_changed) from public.updates_queue u
                  where u.place_id = b.place_id and u.created_at >= b.snap_at and u.source = 'pipeline'
                    and u.status <> 'rejected' and u.new_value <> 'null'::jsonb), '[]'::jsonb) as voorstel_wijzigen,
       coalesce((select jsonb_agg(distinct u.field_changed) from public.updates_queue u
                  where u.place_id = b.place_id and u.created_at < b.snap_at and u.source = 'pipeline'
                    and u.new_value = 'null'::jsonb
                    and (u.status = 'pending' or u.decided_at >= b.snap_at)), '[]'::jsonb) as wis_vooraf,
       (select count(*)::int from public.updates_queue u
         where u.place_id = b.place_id and u.created_at >= b.snap_at and u.source = 'pipeline'
           and u.status <> 'rejected') as voorstellen
  from ${tabel} b
  join public.places p on p.id = b.place_id
  left join private.stealth_queue q on q.place_id = b.place_id
 order by b.place_id`;
}

/** @param {unknown} v */
const leeg = (v) => v === null || v === undefined;

/**
 * @typedef {{ place_id: string, slug?: string, bron?: string, reason: string, status_voor: string, status_na: string,
 *   voor: Record<string, unknown>, na: Record<string, unknown>, gelezen: boolean, fout: string | null,
 *   voorstel_wissen: string[], voorstel_wijzigen: string[], wis_vooraf?: string[], voorstellen?: number }} Rij
 */

/**
 * Telt de uitkomst van een herlees-portie. De noemer van de lat: plekken die na de back-up zonder fout gelezen zijn.
 * @param {Rij[]} rijen
 */
export function telling(rijen) {
  /** @type {Record<string, { gevuld: number, gewijzigd: number, gewist: number, voorstel_wissen: number, voorstel_wijzigen: number }>} */
  const perVeld = Object.fromEntries(
    VELDEN.map((f) => [f, { gevuld: 0, gewijzigd: 0, gewist: 0, voorstel_wissen: 0, voorstel_wijzigen: 0 }]),
  );
  const uit = {
    totaal: rijen.length,
    gepubliceerd_voor: 0,
    gelezen: 0,
    gelezen_met_fout: 0,
    gelezen_zonder_fout: 0,
    open: 0,
    met_nieuw_kernfeit: 0,
    met_gewist_kernfeit: 0,
    /** Gelezen plekken met een kernveld dat vóór de portie al een open wis-voorstel had (niet zichtbaar in de telling) */
    met_open_wisvoorstel_vooraf: 0,
    nieuwe_vertrekregel: 0,
    nieuwe_prijs: 0,
    /** Voorstellen van de lezer in de Triage Inbox sinds de back-up (alle velden, ook toeslagen en notitie) */
    nieuwe_voorstellen: 0,
    concept_naar_gepubliceerd: 0,
    gepubliceerd_naar_concept: 0,
    /** @type {string[]} */
    uit_publicatie: [],
    per_veld: perVeld,
  };
  for (const r of rijen) {
    uit.nieuwe_voorstellen += Number(r.voorstellen ?? 0);
    if (r.status_voor === "published") uit.gepubliceerd_voor++;
    if (r.status_voor !== "published" && r.status_na === "published") uit.concept_naar_gepubliceerd++;
    if (r.status_voor === "published" && r.status_na !== "published") {
      uit.gepubliceerd_naar_concept++;
      uit.uit_publicatie.push(r.place_id);
    }
    if (!r.gelezen) {
      uit.open++;
      continue;
    }
    uit.gelezen++;
    if (r.fout) uit.gelezen_met_fout++;
    else uit.gelezen_zonder_fout++;
    if (r.wis_vooraf?.some((f) => KERN.includes(f))) uit.met_open_wisvoorstel_vooraf++;
    let nieuw = false;
    let gewist = false;
    for (const f of VELDEN) {
      const kern = KERN.includes(f);
      const a = r.voor?.[f];
      const b = r.na?.[f];
      const v = perVeld[f];
      if (leeg(a) && !leeg(b)) {
        v.gevuld++;
        if (kern) nieuw = true;
        if (f === "departure") uit.nieuwe_vertrekregel++;
        if (f === "price_eur") uit.nieuwe_prijs++;
      } else if (!leeg(a) && leeg(b)) {
        v.gewist++;
        if (kern) gewist = true;
      } else if (!leeg(a) && JSON.stringify(a) !== JSON.stringify(b)) v.gewijzigd++;
      if (r.voorstel_wissen?.includes(f)) {
        v.voorstel_wissen++;
        if (kern) gewist = true;
      }
      if (r.voorstel_wijzigen?.includes(f)) v.voorstel_wijzigen++;
    }
    if (nieuw) uit.met_nieuw_kernfeit++;
    if (gewist) uit.met_gewist_kernfeit++;
  }
  const aandeel = uit.gelezen_zonder_fout ? uit.met_gewist_kernfeit / uit.gelezen_zonder_fout : null;
  return {
    ...uit,
    aandeel_gewist: aandeel,
    binnen_lat: aandeel === null ? null : aandeel <= LAT,
    /** null zolang de portie niet uitgelezen is: er kunnen dan nog voorstellen bijkomen */
    volgende_portie: uit.open > 0 ? null : uit.nieuwe_voorstellen <= STOP_VOORSTELLEN,
  };
}

/** @param {ReturnType<typeof telling>} t */
export function verslag(t) {
  const pct = (/** @type {number} */ n, /** @type {number} */ d) => (d ? `${((100 * n) / d).toFixed(1).replace(".", ",")}%` : "–");
  const regels = [
    `Portie: ${t.totaal} plekken (${t.gepubliceerd_voor} gepubliceerd vooraf); gelezen ${t.gelezen}, nog open ${t.open}, gelezen met fout ${t.gelezen_met_fout}, zonder fout ${t.gelezen_zonder_fout}.`,
    `Nieuw kernfeit: ${t.met_nieuw_kernfeit} plekken (${pct(t.met_nieuw_kernfeit, t.gelezen_zonder_fout)}); nieuwe vertrekregel ${t.nieuwe_vertrekregel}, nieuwe prijs ${t.nieuwe_prijs}.`,
    `Gewist kernfeit (gewist of voorstel om te wissen; toeslagen tellen niet mee): ${t.met_gewist_kernfeit} plekken (${pct(t.met_gewist_kernfeit, t.gelezen_zonder_fout)}); lat 3%: ${t.binnen_lat === null ? "nog niets gelezen" : t.binnen_lat ? "gehaald" : "NIET gehaald"}.`,
    `Bovengrens: nog ${t.met_open_wisvoorstel_vooraf} gelezen plekken hadden vooraf al een open wis-voorstel voor een kernveld (een tweede voorstel komt er dan niet bij).`,
    `Nieuwe voorstellen in de Triage Inbox voor de plekken van deze portie (bron pipeline, niet afgewezen): ${t.nieuwe_voorstellen}; grens ${STOP_VOORSTELLEN} zolang P22 open staat: ${t.volgende_portie === null ? (t.nieuwe_voorstellen > STOP_VOORSTELLEN ? "al erboven, geen volgende portie" : "portie nog niet uitgelezen") : t.volgende_portie ? "eronder, een volgende portie mag" : "erboven, geen volgende portie"}.`,
    `Status: concept → gepubliceerd ${t.concept_naar_gepubliceerd}, gepubliceerd → concept ${t.gepubliceerd_naar_concept}.`,
    "",
    "| Veld | Gevuld | Gewijzigd | Gewist | Voorstel wissen | Voorstel wijzigen |",
    "|---|---|---|---|---|---|",
    ...VELDEN.map((f) => {
      const v = t.per_veld[f];
      return `| \`${f}\` | ${v.gevuld} | ${v.gewijzigd} | ${v.gewist} | ${v.voorstel_wissen} | ${v.voorstel_wijzigen} |`;
    }),
  ];
  if (t.uit_publicatie.length) regels.push("", `Uit de publicatie gevallen: ${t.uit_publicatie.join(", ")}`);
  return regels.join("\n");
}

const NAAM = /** @type {Record<string, string>} */ ({
  departure: "vertrekregel",
  checkout_until: "vertrek tot",
  price_eur: "prijs",
  season: "seizoen",
  open_all_year: "open hele jaar",
  price_extras: "toeslagen",
});

/** @param {unknown} v */
const kort = (v) => (leeg(v) ? "leeg" : typeof v === "string" ? v : JSON.stringify(v));

/**
 * De uitkomst van één plek in gewone woorden: open, fout, of wat er per kernfeit veranderde (toeslagen alleen als
 * aantal, de volledige waarden staan in de back-up).
 * @param {Rij} r
 */
export function uitkomst(r) {
  if (!r.gelezen) return "nog niet gelezen";
  if (r.fout) return `fout: ${r.fout}`;
  /** @type {string[]} */
  const delen = [];
  for (const f of KERN) {
    const a = r.voor?.[f];
    const b = r.na?.[f];
    if (leeg(a) && !leeg(b)) delen.push(`${NAAM[f]} erbij (${kort(b)})`);
    else if (!leeg(a) && leeg(b)) delen.push(`${NAAM[f]} gewist (was ${kort(a)})`);
    else if (!leeg(a) && JSON.stringify(a) !== JSON.stringify(b)) delen.push(`${NAAM[f]} ${kort(a)} → ${kort(b)}`);
  }
  if (JSON.stringify(r.voor?.price_extras ?? null) !== JSON.stringify(r.na?.price_extras ?? null)) delen.push("toeslagen anders");
  const wis = (r.voorstel_wissen ?? []).filter((f) => KERN.includes(f));
  if (wis.length) delen.push(`voorstel wissen: ${wis.map((f) => NAAM[f]).join(", ")}`);
  const wijzig = (r.voorstel_wijzigen ?? []).filter((f) => KERN.includes(f));
  if (wijzig.length) delen.push(`voorstel wijzigen: ${wijzig.map((f) => NAAM[f]).join(", ")}`);
  if (r.status_voor !== r.status_na) delen.push(`${r.status_voor} → ${r.status_na}`);
  return delen.length ? delen.join("; ") : "gelezen, geen nieuw kernfeit";
}

/**
 * Markdown-tabel met per plek de bron en de uitkomst; plekken met een wijziging eerst.
 * @param {Rij[]} rijen
 */
export function perPlek(rijen) {
  const regels = rijen.map((r) => ({ r, u: uitkomst(r) }));
  const rang = (/** @type {string} */ u) =>
    u === "nog niet gelezen" ? 3 : u.startsWith("fout:") ? 2 : u === "gelezen, geen nieuw kernfeit" ? 1 : 0;
  regels.sort((x, y) => rang(x.u) - rang(y.u) || (x.r.slug ?? x.r.place_id).localeCompare(y.r.slug ?? y.r.place_id));
  const cel = (/** @type {string} */ t) => {
    const k = t.replaceAll("\n", " ").replaceAll("`", "'");
    return (k.length > 160 ? `${k.slice(0, 159)}…` : k).replaceAll("\\", "\\\\").replaceAll("|", "\\|");
  };
  return [
    "| Plek | Bron | Uitkomst |",
    "|---|---|---|",
    ...regels.map(({ r, u }) => `| \`${r.slug ?? r.place_id}\` | ${cel(r.bron || "–")} | ${cel(u)} |`),
  ].join("\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [tabel, ...rest] = process.argv.slice(2);
  try {
    const sql = tellingSql(tabel ?? "");
    const sh = fileURLToPath(new URL("./sql.sh", import.meta.url));
    const rijen = JSON.parse(execFileSync(sh, [sql], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
    if (!Array.isArray(rijen)) throw new Error(`Onverwacht antwoord: ${JSON.stringify(rijen).slice(0, 300)}`);
    if (rest.includes("--per-plek")) {
      console.log(perPlek(rijen));
    } else {
      const t = telling(rijen);
      console.log(rest.includes("--json") ? JSON.stringify(t, null, 2) : verslag(t));
    }
  } catch (e) {
    console.error(`herlees-telling: ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  }
}
