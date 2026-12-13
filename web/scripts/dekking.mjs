#!/usr/bin/env node
// Dekking van vertrektijd en prijs per reden (backlog 84, invoer voor besluit P8). Alleen lezen: het wijzigt niets.
//
//   node web/scripts/dekking.mjs                 telling per reden voor vertrekregel en prijs (Markdown)
//   node web/scripts/dekking.mjs --steekproef    plus per reden 10 plekken (vaste volgorde op slug-hash, herhaalbaar)
//
// Elke gepubliceerde plek zonder vertrekregel (`departure is null`) of zonder prijs (`price_eur is null`) krijgt één
// hoofdreden, in deze volgorde (de eerste die past):
//   geen_website     geen eigen website: alleen een mens of de eigenaar kan het aanvullen
//   niet_te_lezen    website, maar geen bewaarde tekst in private.page_texts (de lezers kwamen er niet in)
//   alleen_huur      de tekst gaat alleen over huurverblijven (zelfde controle als alleen-huur.mjs)
//   in_inbox         er wacht een voorstel voor het veld in de Triage Inbox
//   eerder_afgewezen een voorstel met een waarde voor het veld is in de Triage Inbox afgewezen (een mens besliste al)
//   ai_vond_het      de AI-lezer vond een waarde, maar de controle wees het citaat af (private.page_texts.ai_result)
//   mogelijk_in_tekst de tekst lijkt het te noemen (vertrekwoord met een tijd, of een bedrag bij een nachttarief); een
//                    zoekregel, geen besluit: de steekproef in het verslag zegt hoe vaak het klopt
//   andere_bedragen  (alleen prijs) er staan bedragen, maar voor toeslagen, huurverblijven of seizoensplaatsen
//   pdf_of_boeking   de tekst verwijst naar een tarievenlijst of reglement om te downloaden (niet gelezen), of (bij
//                    prijs) naar een boekingsmodule zonder bedrag
//   weinig_gelezen   hoogstens één pagina gelezen: een andere pagina van de site kan het noemen
//   zegt_niets       meerdere pagina's gelezen en het staat er niet: alleen de eigenaar of een telefoontje
// Geen persoonsgegevens in de uitvoer: alleen slug, domein van de website (staat ook op de plekpagina) en een kort stuk
// tekst zonder e-mail of telefoonnummer (schoon()).
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { schoon } from "../src/lib/triage-advies.mjs";
import { huurSignaal, alNagelopen } from "./alleen-huur.mjs";

export const REDENEN = ["geen_website", "niet_te_lezen", "alleen_huur", "in_inbox", "eerder_afgewezen", "ai_vond_het", "mogelijk_in_tekst", "andere_bedragen", "pdf_of_boeking", "weinig_gelezen", "zegt_niets"];

export const UITLEG = {
  geen_website: "geen eigen website",
  niet_te_lezen: "website, maar geen bewaarde tekst (lezers kwamen er niet in)",
  alleen_huur: "tekst gaat alleen over huurverblijven",
  in_inbox: "voorstel wacht in de Triage Inbox",
  eerder_afgewezen: "een voorstel met waarde is in de Triage Inbox afgewezen (een mens besliste al)",
  ai_vond_het: "de AI-lezer vond een waarde, maar het citaat werd afgewezen",
  mogelijk_in_tekst: "de bewaarde tekst lijkt het te noemen (zoekregel, niet nagekeken)",
  andere_bedragen: "alleen bedragen voor toeslagen, huurverblijven of seizoensplaatsen",
  pdf_of_boeking: "verwijst naar reglement, pdf of boekingsmodule",
  weinig_gelezen: "hoogstens één pagina gelezen",
  zegt_niets: "meerdere pagina's gelezen, de site noemt het niet",
};

const TIJD = String.raw`(?:[01]?\d|2[0-3])[:.][0-5]\d`;
// Een vertrekwoord met binnen 60 tekens (zelfde zin) een tijd. Ruim bedoeld: "mogelijk_in_tekst" is een kandidaat voor
// een mens, geen besluit. Een tijd die over een huurverblijf gaat, telt ook (de steekproef laat zien hoe vaak).
const VERTREK = new RegExp(String.raw`(?:uitcheck|check[\s-]?out|vertrek|verlaten|vrijmaken|vrij\s+maken)[^.\n]{0,60}?${TIJD}|${TIJD}[^.\n]{0,30}?(?:verlaten|vertrek|uitcheck)`, "gi");
// Treffers die niet over het vertrek van de gast gaan: route, bezoekers, annuleren, een voorbeeldboeking, vervoer.
const NIET_VERTREK = /(?:route|bezoeker|werkdag|annuler|wijziging|boot|veerpont|pont\b|bus\b|trein|\bdec\b|\bjan\b|receptie|winkel|restaurant)/i;
// Een bedrag (euro).
const BEDRAG = /(?:€|\beur\b|\beuro\b)\s*\d{1,3}(?:[.,]\d{1,2})?|\d{1,3}(?:[.,]\d{2})?\s*(?:€|euro)/i;
// Een nachttarief voor een kampeer- of camperplaats.
const NACHT = /(?:per\s+nacht|p\.?\s?n\.?(?!\w)|nachtprijs|per\s+overnachting|overnachting|kampeerplaats|campingplaats|camperplaats|camperplek|staanplaats|plaatsprijs|kampeertarie|campertarie|kamperen|\bcamper\b|caravan|\btent\b)/i;
// Een plaats voor een eigen kampeermiddel: met zo'n woord en een bedrag van minstens € 8 telt de regel als nachtprijs,
// ook als er "stroom" of "per persoon" bij staat ("Royale campingplaats met stroomaansluiting / € 34,95").
const PLAATS = /(?:kampeerplaats|campingplaats|camperplaats|camperplek|staanplaats|plaatsprijs|toeristische\s+plaats)/i;
// Een bedrag dat geen nachtprijs voor de plaats is: toeslagen, huurverblijven, seizoens- of jaarplaatsen.
const ANDERS = /(?:toeristenbelasting|extra|bijzet|toeslag|leden|langer|niet\s+toegestaan|zonder\s+recht|extra\s+persoon|p\.?\s?p\.?(?!\w)|per\s+persoon|kind|hond|huisdier|stroom|douche|bezoeker|seizoen|jaarplaats|vaste\s+plaats|week|weekend|midweek|chalet|lodge|bungalow|huisje|accommodatie|safaritent|appartement|vakantiehuis|groep|borg|annuler|reserverings?kosten|boot|ligplaats)/i;
// Een verwijzing naar een tarievenlijst of reglement om te downloaden (een gelezen pdf heeft de kopregel `### (pdf)`).
const PDF = /(?:download\w*|\bpdf\b)[^.\n]{0,60}(?:tarie|prijs|prijzen|reglement|huisregel|voorwaarden)|(?:tarie\w*|prijslijst|reglement|huisregels)[^.\n]{0,60}(?:download|\bpdf\b)/i;
// Prijs alleen in een boekingsmodule.
const BOEKING = /(?:boek(?:en)?\s+(?:nu|direct|online)|online\s+(?:boeken|reserveren)|reserveer\s+(?:nu|direct|online)|beschikbaarheid|bekijk\s+(?:de\s+)?(?:prijzen|tarieven))/i;
const AI_VERTREK = new Set(["vast", "vrij", "per24"]);

/** Aantal gelezen pagina's in een bewaarde tekst (één kopregel `### <adres>` per pagina), minstens 1 als er tekst is. */
export function paginas(tekst) {
  if (!tekst) return 0;
  return Math.max(1, (String(tekst).match(/^### /gm) ?? []).length);
}

/** Elke regel geschoond (zonder e-mail of telefoon), de regelovergangen blijven staan. */
const schoonRegels = (tekst) => String(tekst).split("\n").map((r) => schoon(r)).join("\n");

/** De tekst zonder kopregels (`### <adres>`): een adres als .../huisregels is geen inhoud. */
const inhoud = (tekst) => String(tekst).split("\n").filter((r) => !r.startsWith("### ")).join("\n");

/**
 * Een kort stuk tekst rond de eerste treffer die niet wordt uitgesloten, zonder e-mail of telefoon. Eerst schonen, dan
 * knippen: een adres op de rand van het venster blijft anders half staan (review backlog 84).
 */
function rond(ruw, re, uitsluiten = null) {
  const tekst = schoonRegels(ruw);
  const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`);
  for (const m of tekst.matchAll(g)) {
    const stuk = tekst.slice(Math.max(0, m.index - 50), m.index + m[0].length + 60);
    // De uitsluiting kijkt naar de zin rond de treffer ("Bezoekers worden geacht voor 23.00 uur te vertrekken").
    const zin = tekst.slice(Math.max(0, m.index - 80), m.index + m[0].length + 20).split(/[.!?\n]\s/).slice(-2).join(" ");
    if (uitsluiten && uitsluiten.test(zin)) continue;
    return stuk.replace(/\s+/g, " ").trim().slice(0, 170);
  }
  return null;
}

/** Regels met een bedrag: eerst een nachtprijs voor de plaats, anders een ander bedrag (toeslag, huur, seizoen). */
export function bedragen(tekst) {
  let nacht = null;
  let ander = null;
  for (const regel of inhoud(tekst).split("\n")) {
    if (!BEDRAG.test(regel)) continue;
    // Alleen de getallen die bij een euroteken of "euro" staan, niet jaartallen, ampère of huisnummers.
    const hoogste = Math.max(0, ...[...regel.matchAll(new RegExp(BEDRAG.source, "gi"))].map((m) => {
      const g = /(\d{1,3})(?:[.,](\d{1,2}))?/.exec(m[0]);
      return g ? Number(`${g[1]}.${g[2] ?? 0}`) : 0;
    }));
    const plaats = PLAATS.test(regel) && hoogste >= 8 && !/(?:seizoen|jaarplaats|week|toeristenbelasting|borg|ligplaats|langer)/i.test(regel);
    if (plaats || (NACHT.test(regel) && !ANDERS.test(regel))) nacht ??= regel;
    else ander ??= regel;
  }
  return { nacht, ander };
}

/**
 * Of de tekst een opgebouwd tarief noemt: een bedrag voor de plaats en een apart bedrag per persoon. Zo'n prijs viel
 * op 26 november buiten de prijsregel van de inbox (alleen een prijs per camperplek per nacht of all-in), dus dit telt
 * hoeveel plekken een besluit over "plaats plus twee personen" zou raken.
 * @param {string | null | undefined} tekst
 */
export function opbouw(tekst) {
  let plaats = false;
  let persoon = false;
  for (const regel of inhoud(tekst ?? "").split("\n")) {
    if (!BEDRAG.test(regel)) continue;
    if (/(?:per\s+persoon|p\.?\s?p\.?(?!\w)|volwassene|personen)/i.test(regel)) persoon = true;
    else if (/(?:plaats|camper|caravan|\btent\b|kampeermiddel)/i.test(regel) && !/(?:seizoen|jaarplaats|ligplaats|borg)/i.test(regel)) plaats = true;
  }
  return plaats && persoon;
}

/**
 * De hoofdreden waarom een veld ontbreekt.
 * @param {"vertrek" | "prijs"} veld
 * @param {{ slug: string, website: string | null, departure?: string | null, tekst: string | null,
 *   ai?: { vertrekregel?: string | null, vertrektijd?: string | null, nachtprijs?: number | null } | null, afgewezen?: string[] | null,
 *   inbox?: string[] | null, afgewezen_inbox?: string[] | null }} p
 * @returns {{ reden: string, bewijs: string | null }}
 */
export function reden(veld, p) {
  if (!p.website || !String(p.website).trim()) return { reden: "geen_website", bewijs: null };
  const tekst = p.tekst ? String(p.tekst) : "";
  if (!tekst.trim()) return { reden: "niet_te_lezen", bewijs: null };
  const kern = inhoud(tekst);
  const huur = huurSignaal(tekst);
  if (huur.melden && !alNagelopen(p.slug, p.departure ?? null)) return { reden: "alleen_huur", bewijs: huur.bewijs };
  const inbox = p.inbox ?? [];
  const velden = veld === "vertrek" ? ["departure", "checkout_until"] : ["price_eur"];
  if (inbox.some((f) => velden.includes(f))) return { reden: "in_inbox", bewijs: null };
  if ((p.afgewezen_inbox ?? []).some((f) => velden.includes(f))) return { reden: "eerder_afgewezen", bewijs: null };
  const afgewezen = (p.afgewezen ?? []).find((a) => a.startsWith(veld === "vertrek" ? "vertrek:" : "prijs:")) ?? null;
  if (veld === "vertrek") {
    if (AI_VERTREK.has(String(p.ai?.vertrekregel ?? ""))) {
      const tijd = /^\d{1,2}:\d{2}$/.test(String(p.ai?.vertrektijd ?? "")) ? ` ${p.ai?.vertrektijd}` : "";
      return { reden: "ai_vond_het", bewijs: `AI-lezer: ${p.ai?.vertrekregel}${tijd}${afgewezen ? `, afgewezen (${schoon(afgewezen)})` : ""}` };
    }
    const zin = rond(kern, VERTREK, NIET_VERTREK);
    if (zin) return { reden: "mogelijk_in_tekst", bewijs: zin };
  } else {
    if (typeof p.ai?.nachtprijs === "number") return { reden: "ai_vond_het", bewijs: `AI-lezer: € ${p.ai.nachtprijs}${afgewezen ? `, afgewezen (${schoon(afgewezen)})` : ""}` };
    const b = bedragen(tekst);
    if (b.nacht) return { reden: "mogelijk_in_tekst", bewijs: schoon(b.nacht).slice(0, 170) };
    if (b.ander) return { reden: "andere_bedragen", bewijs: schoon(b.ander).slice(0, 170) };
  }
  const verwijs = rond(kern, PDF) ?? (veld === "prijs" ? rond(kern, BOEKING) : null);
  if (verwijs) return { reden: "pdf_of_boeking", bewijs: verwijs };
  if (paginas(tekst) <= 1) return { reden: "weinig_gelezen", bewijs: null };
  return { reden: "zegt_niets", bewijs: null };
}

/** Telling per reden. @param {{ reden: string }[]} rijen */
export function telPerReden(rijen) {
  const uit = Object.fromEntries(REDENEN.map((r) => [r, 0]));
  for (const r of rijen) uit[r.reden] = (uit[r.reden] ?? 0) + 1;
  return uit;
}

/** Herhaalbare steekproef: de n plekken met de laagste hash van slug plus zaad. */
export function steekproef(rijen, n, zaad = "dekking-2026-12-13") {
  const h = (s) => createHash("sha256").update(`${zaad}:${s}`).digest("hex");
  return [...rijen].sort((a, b) => (h(a.slug) < h(b.slug) ? -1 : 1)).slice(0, n);
}

export const domein = (w) => String(w ?? "").replace(/^([a-z]+:\/\/)?(www\.)?/i, "").replace(/[/:?#].*$/, "").toLowerCase();

function sql(q) {
  const sh = fileURLToPath(new URL("./sql.sh", import.meta.url));
  return JSON.parse(execFileSync(sh, [q], { encoding: "utf8", maxBuffer: 512 * 1024 * 1024 }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const metSteekproef = process.argv.includes("--steekproef");
  const rijen = sql(`select p.slug, p.kind, p.website, p.departure, p.price_eur is null as zonder_prijs,
      p.departure is null as zonder_regel, t.text as tekst, t.ai_result -> 'antwoord' as ai,
      coalesce(t.ai_result -> 'afgewezen', '[]'::jsonb) as afgewezen,
      coalesce((select jsonb_agg(distinct q.field_changed) from public.updates_queue q
                 where q.place_id = p.id and q.status = 'pending'), '[]'::jsonb) as inbox,
      coalesce((select jsonb_agg(distinct q.field_changed) from public.updates_queue q
                 where q.place_id = p.id and q.status = 'rejected' and q.new_value <> 'null'::jsonb), '[]'::jsonb) as afgewezen_inbox
    from public.places p left join private.page_texts t on t.place_id = p.id
    where p.status = 'published' and p.merged_into is null and (p.departure is null or p.price_eur is null)
    order by p.slug`);
  for (const [veld, kolom, titel] of [["vertrek", "zonder_regel", "Zonder vertrekregel"], ["prijs", "zonder_prijs", "Zonder prijs"]]) {
    const groep = rijen.filter((r) => r[kolom]).map((r) => ({ ...r, ...reden(/** @type {"vertrek"|"prijs"} */ (veld), r) }));
    const tel = telPerReden(groep);
    console.log(`\n## ${titel}: ${groep.length}\n\n| Reden | Aantal | Uitleg |\n|---|---|---|`);
    for (const r of REDENEN) console.log(`| \`${r}\` | ${tel[r]} | ${UITLEG[r]} |`);
    if (veld === "prijs") {
      const opg = groep.filter((g) => g.tekst && opbouw(g.tekst));
      const per = REDENEN.map((r) => [r, opg.filter((g) => g.reden === r).length]).filter(([, n]) => n).map(([r, n]) => `${r} ${n}`).join(", ");
      console.log(`\nMet een opgebouwd tarief (plaats plus per persoon) in de tekst: ${opg.length} (${per})`);
    }
    if (!metSteekproef) continue;
    for (const r of REDENEN) {
      const s = steekproef(groep.filter((g) => g.reden === r), 10);
      if (!s.length) continue;
      console.log(`\n### ${titel}, \`${r}\` (${s.length} van ${tel[r]})\n\n| Plek | Soort | Website | Bewijs |\n|---|---|---|---|`);
      for (const g of s) console.log(`| \`${g.slug}\` | ${g.kind ?? ""} | ${domein(g.website) || "geen"} | ${g.bewijs ? `"${g.bewijs.replace(/\|/g, "/")}"` : ""} |`);
    }
  }
}
