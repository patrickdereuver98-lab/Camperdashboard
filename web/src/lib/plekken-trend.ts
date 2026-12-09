/**
 * Plekken-zone van de beheer-startpagina (sprintplan A3): de uitkomst van `admin_plekken_zone()` omzetten in reeksen
 * van 14 dagen. Een dag zonder dagstand blijft `null` (geen meting, dus geen getal); er wordt nooit iets ingevuld of
 * doorgetrokken. Pure functies, zonder klok: "vandaag" komt uit de database (Nederlandse datum).
 */

/** De getallen die per dag bewaard worden in `private.plekken_dagstand` */
export const PLEKKEN_VELDEN = ["gepubliceerd", "concept", "met_vertrekregel", "zonder_prijs", "verdachte_prijs", "dubbelen"] as const;
export type PlekkenVeld = (typeof PLEKKEN_VELDEN)[number];
export type PlekkenTelling = Record<PlekkenVeld, number>;

export type PlekkenZone = {
  generated_at: string;
  /** Nederlandse datum, jjjj-mm-dd */
  vandaag: string;
  nu: PlekkenTelling;
  nieuw_vandaag: number;
  nieuw_week: number;
  nieuw_per_dag: { dag: string; n: number }[];
  dagstand: ({ dag: string } & PlekkenTelling)[];
  eerste_meting: string | null;
};

export type TrendPunt = { dag: string; waarde: number | null };

export const TREND_DAGEN = 14;

/** jjjj-mm-dd plus of min een aantal dagen, op de kalender (zonder tijdzone of zomertijd) */
export function plusDagen(dag: string, n: number): string {
  const d = new Date(`${dag}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** De 14 dagen tot en met vandaag, oudste eerst */
export function trendDagen(vandaag: string, dagen = TREND_DAGEN): string[] {
  return Array.from({ length: dagen }, (_, i) => plusDagen(vandaag, i - dagen + 1));
}

/**
 * Reeks van één getal over 14 dagen. Vandaag telt het actuele getal (`nu`), want de dagstand van vandaag wordt pas 's
 * avonds gemeten. Een eerdere dag zonder dagstand is `null`.
 */
export function plekkenReeks(zone: PlekkenZone, veld: PlekkenVeld): TrendPunt[] {
  const perDag = new Map(zone.dagstand.map((r) => [r.dag, r[veld]]));
  return trendDagen(zone.vandaag).map((dag) => ({
    dag,
    waarde: dag === zone.vandaag ? zone.nu[veld] : (perDag.get(dag) ?? null),
  }));
}

/**
 * Nieuw toegevoegde plekken per dag over 14 dagen. Dit komt uit `created_at` van plekken die nu nog bestaan: een dag
 * zonder nieuwe plek is echt 0, niet onbekend.
 */
export function nieuwReeks(zone: PlekkenZone): TrendPunt[] {
  const perDag = new Map(zone.nieuw_per_dag.map((r) => [r.dag, r.n]));
  return trendDagen(zone.vandaag).map((dag) => ({ dag, waarde: perDag.get(dag) ?? 0 }));
}

/**
 * Verschil tussen het eerste en het laatste bekende punt van de reeks, met de dag van het eerste punt. `null` als er
 * minder dan twee bekende punten zijn: dan is er nog geen trend.
 */
export function trendVerschil(reeks: TrendPunt[]): { verschil: number; sinds: string } | null {
  const bekend = reeks.filter((p): p is { dag: string; waarde: number } => p.waarde !== null);
  if (bekend.length < 2) return null;
  return { verschil: bekend[bekend.length - 1].waarde - bekend[0].waarde, sinds: bekend[0].dag };
}

/** Welke kant op goed is: meer gepubliceerd is goed, meer verdachte prijzen niet. Concept is geen oordeel. */
export type Richting = "omhoog" | "omlaag" | "neutraal";

/**
 * De zes tegels van de Plekken-zone (A3 deel 2), in deze volgorde. `href` opent de lijst met hetzelfde filter
 * (`/admin/plekken` leest `status`, `vertrek`, `prijs` en `weergave` uit de link, zie `admin-plekken-filter.ts`).
 */
export const PLEKKEN_TEGELS: { veld: PlekkenVeld; label: string; uitleg: string; href: string; goed: Richting }[] = [
  { veld: "gepubliceerd", label: "Gepubliceerd", uitleg: "Online te vinden", href: "/admin/plekken?status=published", goed: "omhoog" },
  { veld: "concept", label: "Concept", uitleg: "Nog niet online", href: "/admin/plekken?status=draft", goed: "neutraal" },
  { veld: "met_vertrekregel", label: "Met vertrekregel", uitleg: "Gepubliceerd, vertrekregel bekend", href: "/admin/plekken?status=published&vertrek=bekend", goed: "omhoog" },
  { veld: "zonder_prijs", label: "Zonder prijs", uitleg: "Gepubliceerd, nachtprijs onbekend", href: "/admin/plekken?status=published&prijs=onbekend", goed: "omlaag" },
  { veld: "verdachte_prijs", label: "Verdachte prijzen", uitleg: "Nog na te kijken in de bron", href: "/admin/plekken?weergave=prijzen", goed: "omlaag" },
  { veld: "dubbelen", label: "Mogelijke dubbelen", uitleg: "Paren binnen 150 meter", href: "/admin/dubbelen", goed: "omlaag" },
];

const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];

/** "9 december" uit jjjj-mm-dd, zonder tijdzone (het is al een Nederlandse datum) */
export function dagNaam(dag: string): string {
  const [, m, d] = dag.split("-").map(Number);
  return `${d} ${MAANDEN[m - 1]}`;
}

export type TrendZin = { tekst: string; toon: "goed" | "slecht" | "gelijk" | "geen" };

/**
 * De zin onder een tegel. Met minstens twee metingen: "+12 sinds 1 december" (met een echt minteken bij een daling);
 * de toon volgt `goed`. Anders zegt de zin eerlijk dat er nog geen trend is en sinds wanneer er gemeten wordt.
 */
export function trendZin(reeks: TrendPunt[], goed: Richting, eersteMeting: string | null): TrendZin {
  const t = trendVerschil(reeks);
  if (!t) {
    return {
      tekst: eersteMeting ? `Nog geen trend: eerste meting ${dagNaam(eersteMeting)}` : "Nog geen trend: er is nog geen dagstand gemeten",
      toon: "geen",
    };
  }
  const nf = new Intl.NumberFormat("nl-NL");
  if (t.verschil === 0) return { tekst: `Gelijk sinds ${dagNaam(t.sinds)}`, toon: "gelijk" };
  const getal = `${t.verschil > 0 ? "+" : "−"}${nf.format(Math.abs(t.verschil))}`;
  const beter = goed === "neutraal" ? null : (t.verschil > 0) === (goed === "omhoog");
  return { tekst: `${getal} sinds ${dagNaam(t.sinds)}`, toon: beter === null ? "gelijk" : beter ? "goed" : "slecht" };
}

/** Aantal dagen in de reeks met een meting (voor de schermlezer: "3 van 14 dagen gemeten") */
export function gemetenDagen(reeks: TrendPunt[]): number {
  return reeks.filter((p) => p.waarde !== null).length;
}
