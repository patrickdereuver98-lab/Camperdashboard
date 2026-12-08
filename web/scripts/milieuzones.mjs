// Milieuzones voor personenauto's uit de officiële NDW-data (data.overheid.nl, CC0). Besluit Patrick, 3 december 2026
// (README 158): "moet 200% kloppen". Daarom alleen zones die we met de hand tegen milieuzones.nl hebben gecontroleerd
// (lijst ZONES hieronder); de rest van de NDW-data (zero-emissiezones, zones alleen voor vrachtauto's) geldt niet voor
// een camper die als personenauto is geregistreerd (RDW: "Dan gelden de regels voor een zero-emissiezone niet").
//
//   node scripts/milieuzones.mjs          schrijft src/data/milieuzones.json
//   node scripts/milieuzones.mjs --check  vergelijkt NDW met het bestand; exit 1 bij een verschil (workflow milieuzones)

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const NDW = "https://data.ndw.nu/api/rest/static-road-data/emission-zones/v1/map";
const OUT = new URL("../src/data/milieuzones.json", import.meta.url);

/**
 * Gecontroleerd op 3 december 2026 tegen milieuzones.nl/personen-en-bestelautos en /locaties-milieuzones: deze
 * gemeenten hebben een milieuzone voor dieselpersonenauto's, en de grens in de NDW-data hoort bij die zone.
 * Niet opgenomen, tot de grens met de hand is gecontroleerd:
 * - Arnhem: milieuzone voor personenauto's bestaat, maar NDW heeft alleen de zero-emissiezone als vlak.
 * - Eindhoven: blauwe zone voor personenauto's per 1 januari 2027, nog niet als eigen vlak in de NDW-data.
 */
const ZONES = [
  { identification: "Milieuzone Amsterdam", city: "Amsterdam", info: null },
  { identification: "LEZ Den Haag", city: "Den Haag", info: null },
  { identification: "LEZ Utrecht", city: "Utrecht", info: null },
];
/** Gemeenten met een milieuzone voor personenauto's die we (nog) niet tonen: een nieuw vlak hiervoor is een signaal */
const WATCH = ["Arnhem", "Eindhoven"];

const round = (c) => (typeof c[0] === "number" ? [Math.round(c[0] * 1e6) / 1e6, Math.round(c[1] * 1e6) / 1e6] : c.map(round));
const hash = (v) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);

async function fetchNdw() {
  const res = await fetch(NDW, { headers: { Accept: "application/json", "User-Agent": "VrijStaan-milieuzones" } });
  if (!res.ok) throw new Error(`NDW ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data?.features)) throw new Error("NDW: geen features");
  return data.features;
}

function build(features) {
  const zones = [];
  for (const z of ZONES) {
    const hits = features.filter((f) => f.properties?.identification === z.identification && f.properties?.zoneType === "ENVIRONMENTAL_ZONE");
    if (hits.length !== 1) throw new Error(`${z.identification}: ${hits.length} vlakken in NDW, verwacht 1`);
    const p = hits[0].properties;
    const g = hits[0].geometry;
    if (g?.type !== "Polygon" && g?.type !== "MultiPolygon") throw new Error(`${z.identification}: geen vlak`);
    zones.push({
      id: p.environmentalZoneId,
      name: `milieuzone van ${z.city}`,
      city: z.city,
      validFrom: p.validFrom,
      validTo: p.validTo,
      status: p.trafficOrderStatus,
      info: z.info ?? p.urlForInformation ?? null,
      // Altijd een lijst van vlakken (MultiPolygon), lengtegraad eerst
      polygons: round(g.type === "Polygon" ? [g.coordinates] : g.coordinates),
    });
  }
  return zones;
}

/** Signalen die een mens moet bekijken: nieuwe of gewijzigde milieuzones voor personenauto's */
function signals(features, stored) {
  const out = [];
  const fresh = build(features);
  for (const z of fresh) {
    const old = stored?.zones?.find((s) => s.id === z.id);
    if (!old) out.push(`${z.name}: nieuw of andere sleutel in NDW`);
    else {
      if (hash(old.polygons) !== hash(z.polygons)) out.push(`${z.name}: grens gewijzigd`);
      if (old.validFrom !== z.validFrom || old.validTo !== z.validTo) out.push(`${z.name}: geldig ${z.validFrom} tot ${z.validTo} (was ${old.validFrom} tot ${old.validTo})`);
    }
    // De plekpagina toetst op de datum van het bestand: een zone die binnen 30 dagen verloopt, moet een mens bekijken
    if (Date.parse(z.validTo) - Date.now() < 30 * 864e5) out.push(`${z.name}: verloopt op ${z.validTo}`);
  }
  // En het bestand zelf mag niet te oud worden (de geldigheid op de plekpagina hangt aan die datum)
  if (stored?.fetchedAt && Date.now() - Date.parse(stored.fetchedAt) > 180 * 864e5) out.push(`bestand is ouder dan 180 dagen (${stored.fetchedAt}), opnieuw ophalen`);
  for (const f of features) {
    const p = f.properties ?? {};
    const city = p.county?.name ?? "";
    if (p.zoneType === "ENVIRONMENTAL_ZONE" && WATCH.some((w) => city.includes(w) || String(p.identification).includes(w)))
      out.push(`${p.identification}: milieuzone in een gemeente die we nog niet tonen, controleren en eventueel toevoegen`);
  }
  return out;
}

const features = await fetchNdw();
if (process.argv.includes("--check")) {
  const stored = JSON.parse(readFileSync(OUT, "utf8"));
  const found = signals(features, stored);
  if (found.length) {
    console.error(`Milieuzones: ${found.length} verschil(len) met NDW. Draai \`node scripts/milieuzones.mjs\`, controleer tegen milieuzones.nl en commit.\n- ${found.join("\n- ")}`);
    process.exit(1);
  }
  console.log(`Milieuzones: gelijk aan NDW (${stored.zones.length} zones, opgehaald ${stored.fetchedAt})`);
} else {
  const zones = build(features);
  const doc = { source: NDW, license: "CC0 1.0 (NDW via data.overheid.nl)", fetchedAt: new Date().toISOString().slice(0, 10), checkedAgainst: "milieuzones.nl, 3 december 2026", zones };
  writeFileSync(OUT, JSON.stringify(doc) + "\n");
  console.log(`Geschreven: ${zones.length} zones (${zones.map((z) => z.city).join(", ")})`);
}
