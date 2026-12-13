#!/usr/bin/env node
// Controle "alleen huurverblijven" (backlog 67c). Steekproef ronde 5 en 6 vonden plekken zonder kampeer- of
// camperplaats (Schuttenbelt, De Ruif, De Tovertuin, Residence de Eese): de tijd die we toonden hoorde bij lodges of
// safaritenten. Dit script leest de bewaarde paginatekst (private.page_texts) van gepubliceerde plekken en meldt de
// plekken waar de tekst alleen over huurverblijven gaat. Alleen lezen: het wijzigt niets; elke melding is "nakijken".
//
//   node web/scripts/alleen-huur.mjs            tabel met de gemelde gepubliceerde plekken
//   node web/scripts/alleen-huur.mjs --concept  ook de concepten
//
// Nagelopen plekken (backlog 67d, verslag docs/data/alleen-huur-2026-12-13.md) staan in NAGELOPEN en worden niet
// opnieuw gemeld: een camping met een eigen kampeerpagina nooit, een plek zonder kampeerplaats alleen zolang de
// vertrekregel leeg is (komt er toch een tijd terug, dan meldt de controle hem weer).
// Backlog 67e: een plek zonder kampeerplaats hoort niet online, en een camping die het hele jaar dicht is ook niet. Ze
// staan als concept met status_locked; het script meldt apart elke nagelopen plek die toch weer gepubliceerd staat.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { schoon } from "../src/lib/triage-advies.mjs";

// Woorden voor een huurverblijf. "kamers" en "accommodaties" tellen mee: een camping met kampeerplaatsen noemt die
// daarnaast bijna altijd zelf (zie STERK).
const HUUR = /\b(?:lodges?|chalets?|vakantiehuis(?:je|jes|en)?|vakantiewoning(?:en)?|bungalows?|safaritent(?:en)?|glamping(?:tent(?:en)?)?|tenthuisje?s?|stacaravans?|appartement(?:en)?|groepsaccommodaties?|huuraccommodaties?|verhuuraccommodaties?|boshuisje?s?|blokhut(?:ten)?|pipowagens?|tiny ?houses?|b&b|bed (?:&|and|en) breakfast|luxe tent(?:en)?|accommodaties?|kamers?)\b/g;
// Een woord dat een plaats voor een eigen kampeermiddel noemt. Eén zo'n woord is genoeg om niet te melden.
const STERK = /(?:kampeerplaats|kampeerplek|camping ?plaats|camperplaats|camperplek|camperstaanplaats|staanplaats|toeristische plaats|kampeerveld|trekkersveld|camperparkeerplaats|\bpitch|stellpl[aä]tz)/g;
// Breder: kamperen, caravan, camper, tent. Komt ook voor in huisregels van een park zonder kampeerplaatsen ("geen tent
// naast de accommodatie"), dus één keer telt niet. "Luxe tenten" zijn huurverblijven en tellen hier niet.
const BREED = /(?:kampeer|kamperen|\bcampers?\b|\bcaravans?\b|(?<!luxe )\btent(?:en)?\b|vouwwagen)/g;
// Een zin die kampeerplaatsen uitsluit ("No pitches for tents or campers").
const NEE = /(?:no pitches|geen (?:kampeer|camper|staan)plaatsen|geen plaatsen voor (?:tenten|caravans|campers)|uitsluitend (?:onze )?(?:safaritenten|lodges|chalets|vakantiehuizen|accommodaties))/;

/**
 * Besluiten uit de naloopronde van 13 december 2026 (backlog 67d). "camping": er zijn kampeer- of camperplaatsen, de
 * bewaarde tekst ging over iets anders; bron is de kampeerpagina. "geen-kampeerplaats": de tijd is leeggemaakt en de
 * plek staat als concept met status_locked (67e). "dicht": het jaar waarin de camping volgens de eigen website het hele
 * jaar gesloten is (67e: ook concept met status_locked).
 * @type {Record<string, { besluit: "camping" | "geen-kampeerplaats", bron: string, dicht?: number }>}
 */
export const NAGELOPEN = {
  "de-kreitsberg-zeeland": { besluit: "camping", bron: "https://www.dekreitsberg.nl/nl/boerderijcamping/" },
  "de-tureluur-bladel": { besluit: "camping", bron: "https://www.detureluur.com/minicamping/" },
  "erve-raewyck-radewijk": { besluit: "camping", bron: "https://www.raewyck.nl/huren/kamperen/" },
  "het-zonnige-veld-heiloo": { besluit: "camping", bron: "https://hetzonnigeveld.nl/tarieven-camping/" },
  // "In 2027 is Wilgenheerd gesloten voor gasten. We nemen een sabbatical" (gelezen 13 december 2026).
  "landgoed-wilgenheerd-ulrum": { besluit: "camping", bron: "https://www.wilgenheerd.nl/logeren-op-de-camping/", dicht: 2027 },
  "natuurkampeerterrein-gloeiend-groen-gassel": { besluit: "camping", bron: "https://www.gloeiend-groen.nl/natuurkampeerterrein/" },
  "camping-vis-west-terschelling": { besluit: "geen-kampeerplaats", bron: "https://dehaanvakantie.nl/index.php/parken-terschelling/camping-vis-formerum" },
  "campland-arcen-arcen": { besluit: "geen-kampeerplaats", bron: "https://campland.nl/accommodaties/" },
  "de-akker-ommeren": { besluit: "geen-kampeerplaats", bron: "https://www.bbdeakker.nl/" },
  "de-pindabult-nijverdal": { besluit: "geen-kampeerplaats", bron: "https://www.reggegroep.nl/index.php/verhuur/blokhut-t-iemenschoer" },
  "de-roerdomp-oost-west-en-middelbeers": { besluit: "geen-kampeerplaats", bron: "https://www.deroerdomp.nl/veel-gestelde-vragen/" },
  "schreiershoek-dokkum": { besluit: "geen-kampeerplaats", bron: "https://www.schreiershoek.nl/veelgestelde-vragen/" },
  "vakantiepark-mooi-oavelt-havelte": { besluit: "geen-kampeerplaats", bron: "https://www.mooioavelt.nl/jaarplaats/" },
  "waterpark-langelille-langelille": { besluit: "geen-kampeerplaats", bron: "https://www.waterparklangelille.nl/" },
  "waterpark-langelille-langelille-2": { besluit: "geen-kampeerplaats", bron: "https://www.dormio.nl/resorts-hotels/dormio-waterpark-langelille" },
};

/**
 * Of een gemelde plek al nagelopen is en dus niet opnieuw gemeld hoeft te worden.
 * @param {string} slug
 * @param {string | null | undefined} vertrekregel waarde van places.departure
 */
export function alNagelopen(slug, vertrekregel) {
  const n = Object.hasOwn(NAGELOPEN, slug) ? NAGELOPEN[slug] : undefined;
  if (!n) return false;
  return n.besluit === "camping" || !vertrekregel;
}

/**
 * Of een nagelopen plek niet gepubliceerd hoort te staan: geen kampeerplaats voor losse gasten, of de camping is in
 * `jaar` of een later jaar waarin hij volgens de website dicht is. Bij 1 januari 2027 als livegang telt 2026 mee, zodat
 * de plek niet vlak voor een gesloten jaar weer online komt. Na het dichte jaar meldt de controle niets meer: dan de
 * website opnieuw lezen (zie het verslag van 67e).
 * @param {string} slug
 * @param {number} jaar het huidige jaar
 */
export function hoortNietOnline(slug, jaar) {
  const n = Object.hasOwn(NAGELOPEN, slug) ? NAGELOPEN[slug] : undefined;
  if (!n) return false;
  if (n.besluit === "geen-kampeerplaats") return true;
  return typeof n.dicht === "number" && jaar <= n.dicht;
}

const tel = (re, t) => (t.match(re) ?? []).length;

// Het bewijs komt uit de al geschoonde tekst (zonder e-mail en telefoon), zodat een adres op de rand van het
// venster niet half blijft staan.
function stuk(t, i, n) {
  return t.slice(Math.max(0, i - 80), i + n + 80).replace(/\s+/g, " ").trim();
}

/**
 * Meldt of een paginatekst alleen over huurverblijven gaat. Voorzichtig: een melding is een reden om na te kijken,
 * geen besluit.
 * @param {string | null | undefined} tekst
 * @returns {{ melden: boolean, reden: string, huur: number, sterk: number, breed: number, bewijs: string | null }}
 */
export function huurSignaal(tekst) {
  const t = schoon(String(tekst ?? "")).toLowerCase();
  const huur = tel(HUUR, t);
  const sterk = tel(STERK, t);
  const breed = tel(BREED, t);
  const nee = NEE.exec(t);
  // "Wij reserveren geen camperplaatsen" bij een camperplaats met tientallen keren "camperplaats" is geen uitsluiting.
  if (nee && sterk <= 2) {
    return { melden: true, reden: "de tekst sluit kampeerplaatsen uit", huur, sterk, breed, bewijs: stuk(t, nee.index, nee[0].length) };
  }
  if (huur >= 3 && sterk === 0 && breed <= 1) {
    HUUR.lastIndex = 0;
    const m = HUUR.exec(t);
    return { melden: true, reden: "alleen huurverblijven, geen kampeer- of camperplaats genoemd", huur, sterk, breed, bewijs: m ? stuk(t, m.index, m[0].length) : null };
  }
  return { melden: false, reden: "", huur, sterk, breed, bewijs: null };
}

function sql(q) {
  const sh = fileURLToPath(new URL("./sql.sh", import.meta.url));
  return JSON.parse(execFileSync(sh, [q], { encoding: "utf8", maxBuffer: 512 * 1024 * 1024 }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const status = process.argv.includes("--concept") ? "('published','draft')" : "('published')";
  const rijen = sql(`select p.slug, p.status, p.kind, p.departure, p.checkout_until::text as vertrek, t.text as tekst
    from public.places p join private.page_texts t on t.place_id = p.id
    where p.merged_into is null and p.status in ${status} order by p.slug`);
  const signaal = rijen.map((r) => ({ ...r, ...huurSignaal(r.tekst) })).filter((r) => r.melden);
  const gemeld = signaal.filter((r) => !alNagelopen(r.slug, r.departure));
  console.log(`Gelezen: ${rijen.length} plekken met bewaarde tekst; gemeld: ${gemeld.length} (nakijken, niets gewijzigd); al nagelopen: ${signaal.length - gemeld.length}\n`);
  console.log("| Plek | Status | Soort | Vertrek | Huur / sterk / breed | Reden | Bewijs |\n|---|---|---|---|---|---|---|");
  for (const r of gemeld) {
    const b = r.bewijs ? `"${r.bewijs.slice(0, 160).replace(/\|/g, "/")}"` : "";
    console.log(`| \`${r.slug}\` | ${r.status} | ${r.kind ?? ""} | ${r.vertrek ?? r.departure ?? "leeg"} | ${r.huur} / ${r.sterk} / ${r.breed} | ${r.reden} | ${b} |`);
  }
  // Backlog 67e: nagelopen plekken die niet online horen maar toch gepubliceerd staan (los van de bewaarde tekst).
  const slugs = Object.keys(NAGELOPEN).map((s) => `'${s.replace(/'/g, "''")}'`).join(",");
  const online = sql(`select slug, status_locked from public.places where status = 'published' and slug in (${slugs}) order by slug`);
  const fout = online.filter((r) => hoortNietOnline(r.slug, new Date().getFullYear()));
  console.log(`\nNagelopen en niet voor online, toch gepubliceerd: ${fout.length}${fout.length ? " (zet terug op concept met status_locked)" : ""}`);
  for (const r of fout) console.log(`- \`${r.slug}\` (${NAGELOPEN[r.slug].besluit}${NAGELOPEN[r.slug].dicht ? `, dicht in ${NAGELOPEN[r.slug].dicht}` : ""})`);
}
