// Doorway-meting (backlog 44): hoe dun zijn de indexeerbare landingspagina's? Puur en zonder Next.js, zodat
// `scripts/seo-doorway.ts` en `tests/seo-doorway.test.ts` hetzelfde gebruiken als de sitemap.
import { areaPath, areasIn, departurePath, DEPARTURE_SEO, indexable, indexableArea, inGroup, MIN_KNOWN_DEPARTURE, provinceSlug, type SeoDeparture } from "./seo-pages";
import { departureKind } from "./search";
import { PROVINCES, type PlaceSummary } from "./types";

export type LandingKind = "provincie" | "plaats" | "eiland" | "uitslapers";

export interface LandingRow {
  kind: LandingKind;
  path: string;
  title: string;
  /** Aantal gepubliceerde plekken op de pagina */
  places: number;
  /** Plekken waarvan de vertrektijd bekend is (departureKind is niet "onbekend") */
  knownDeparture: number;
  /** Plekken met een bekende prijs, en het bereik daarvan; zonder prijs blijft het leeg */
  priced: number;
  priceMin?: number;
  priceMax?: number;
  /** Staat de pagina in de sitemap (MIN_PLACES, bij plaatsen en eilanden ook MIN_KNOWN_DEPARTURE)? Provinciepagina's staan er altijd in. */
  inSitemap: boolean;
}

function row(kind: LandingKind, path: string, title: string, list: PlaceSummary[], inSitemap: boolean): LandingRow {
  const prices = list.map((p) => p.priceEur).filter((n): n is number => typeof n === "number");
  return {
    kind,
    path,
    title,
    places: list.length,
    knownDeparture: list.filter((p) => departureKind(p) !== "onbekend").length,
    priced: prices.length,
    priceMin: prices.length ? Math.min(...prices) : undefined,
    priceMax: prices.length ? Math.max(...prices) : undefined,
    inSitemap,
  };
}

/** Alle landingspagina's die `sitemap.ts` kent, met hun cijfers. De regels voor de sitemap staan daar en hier gelijk. */
export function landingRows(all: PlaceSummary[]): LandingRow[] {
  const out: LandingRow[] = [];
  for (const prov of PROVINCES) {
    const inProv = all.filter((p) => p.province === prov);
    out.push(row("provincie", `/camperplaatsen/${provinceSlug(prov)}`, prov, inProv, true));
    for (const g of Object.keys(DEPARTURE_SEO) as SeoDeparture[]) {
      const list = inGroup(inProv, g);
      out.push(row("uitslapers", departurePath(g, prov), `${DEPARTURE_SEO[g].short} in ${prov}`, list, indexable(list.length)));
    }
    for (const a of areasIn(all, prov)) out.push(row(a.kind, areaPath(prov, a.slug), `${a.name} (${prov})`, a.places, indexableArea(a.places)));
  }
  return out;
}

/** Wat een andere drempel met de sitemap doet: hoeveel pagina's van een soort blijven er over */
export function drempelEffect(rows: LandingRow[], drempels: number[]): { drempel: number; perSoort: Record<LandingKind, number>; totaal: number }[] {
  const kinds: LandingKind[] = ["provincie", "plaats", "eiland", "uitslapers"];
  return drempels.map((drempel) => {
    const perSoort = Object.fromEntries(kinds.map((k) => [k, 0])) as Record<LandingKind, number>;
    // Provinciepagina's blijven altijd in de sitemap (twaalf vaste pagina's), de drempel geldt voor de rest
    // Plaatsen en eilanden hebben daarnaast MIN_KNOWN_DEPARTURE bekende vertrektijden nodig (backlog 52)
    for (const r of rows) {
      const gebiedOk = r.kind === "plaats" || r.kind === "eiland" ? r.knownDeparture >= MIN_KNOWN_DEPARTURE : true;
      if (r.kind === "provincie" || (r.places >= drempel && gebiedOk)) perSoort[r.kind]++;
    }
    return { drempel, perSoort, totaal: kinds.reduce((s, k) => s + perSoort[k], 0) };
  });
}

/** De dunste indexeerbare pagina's (zonder provincies): eerst de minste plekken, dan de minste met bekende vertrektijd */
export function dunste(rows: LandingRow[], n: number): LandingRow[] {
  return rows
    .filter((r) => r.kind !== "provincie" && r.inSitemap)
    .sort((a, b) => a.places - b.places || a.knownDeparture - b.knownDeparture || a.path.localeCompare(b.path))
    .slice(0, n);
}
