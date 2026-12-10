/** Reeks voor het dagdiagram op Beheer > Statistieken. Zuiver, zodat het te testen is. */
export type DayRow = { day: string; page_views: number; sessions: number };
export type DayPoint = { day: string; views: number; sessions: number };

/** YYYY-MM-DD, `delta` dagen verschoven (UTC, dus zonder zomertijd-sprongen) */
export function shiftDay(day: string, delta: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/**
 * Precies `days` opeenvolgende dagen eindigend op de laatste dag uit de data (of `today` als die later is).
 * Een dag zonder rij telt als 0: de database geeft alleen dagen met bezoek terug.
 */
export function daySeries(rows: DayRow[], days: number, today: string): DayPoint[] {
  const byDay = new Map(rows.map((r) => [r.day.slice(0, 10), r]));
  const last = rows.reduce((m, r) => (r.day.slice(0, 10) > m ? r.day.slice(0, 10) : m), today);
  return Array.from({ length: Math.max(0, days) }, (_, i) => {
    const day = shiftDay(last, i - days + 1);
    const r = byDay.get(day);
    return { day, views: Number(r?.page_views ?? 0), sessions: Number(r?.sessions ?? 0) };
  });
}

/* ---------------------------------------------------------------------------------------------------------------- */
/* A7: Groei-zone op de beheer-startpagina. Bron: public.admin_groei(p_days) (migratie 20261210030000), die alleen   */
/* public.events en public.consent_log leest, met dezelfde tellingen als admin_stats. Geen nieuwe tracking.         */
/* ---------------------------------------------------------------------------------------------------------------- */

export type GroeiTelling = { bezoeken: number; weergaven: number; zoekopdrachten: number; websites: number; gebeld: number; routes: number };
export type Groei = {
  generated_at: string;
  dagen: number;
  /** Begin van deze periode (= einde van de vorige) */
  grens: string;
  /** Begin van de vorige periode */
  van: string;
  /** Oudste opgeslagen gebeurtenis (events gaan na 13 maanden weg); null als er nog niets gemeten is */
  eerste_meting: string | null;
  nu: GroeiTelling;
  vorige: GroeiTelling;
  toestemming: { keuzes: number; statistieken: number };
};

export type GroeiVeld = "bezoeken" | "weergaven" | "zoekopdrachten" | "doorkliks" | "routes";

/**
 * R45: doorkliks naar website en telefoon worden geteld sinds 7 november 2026 (commit 1d9e478, migratie
 * 20261107120000_doorkliks_website_telefoon). Een periode die daarvóór begint, is voor doorkliks niet volledig gemeten.
 */
export const DOORKLIKS_SINDS = "2026-11-07T00:00:00+01:00";

/** De tegels van de Groei-zone; `bron` staat in de code zodat elk getal herleidbaar is (backlog 26) */
export const GROEI_TEGELS: { veld: GroeiVeld; label: string; uitleg: string; bron: string }[] = [
  { veld: "bezoeken", label: "Bezoeken", uitleg: "Verschillende bezoeken", bron: "events: count(distinct session_id)" },
  { veld: "weergaven", label: "Paginaweergaven", uitleg: "Pagina's geopend", bron: "events: name = 'page_view'" },
  { veld: "zoekopdrachten", label: "Zoekopdrachten", uitleg: "Via het zoekveld", bron: "events: name = 'search'" },
  { veld: "doorkliks", label: "Doorkliks", uitleg: "Naar website of telefoon van een plek", bron: "events: private.is_contact_click (website + telefoon)" },
  { veld: "routes", label: "Route geopend", uitleg: "In een kaart-app", bron: "events: private.is_route_open" },
];

export function groeiWaarde(t: GroeiTelling, veld: GroeiVeld): number {
  return veld === "doorkliks" ? Number(t.websites ?? 0) + Number(t.gebeld ?? 0) : Number(t[veld] ?? 0);
}

/**
 * Is de vorige periode voor dit getal volledig gemeten? Alleen dan is een vergelijking eerlijk. Niet als er nog geen
 * meting is, als de oudste meting ná het begin van de vorige periode ligt, of (doorkliks) als de vorige periode vóór
 * R45 begint.
 */
// Let op: dit zegt alleen dat de meting vóór de vorige periode begon, niet dat er elke dag iets binnenkwam (een dag
// zonder toestemming of met een storing telt als 0). Daarom heet het in de zin "gemeten sinds", geen dekkingsbewijs.
export function vorigeGemeten(g: Pick<Groei, "van" | "eerste_meting">, veld: GroeiVeld): boolean {
  if (!g.eerste_meting) return false;
  const van = Date.parse(g.van);
  if (!(Date.parse(g.eerste_meting) <= van)) return false;
  return veld !== "doorkliks" || Date.parse(DOORKLIKS_SINDS) <= van;
}

export type GroeiZin = { tekst: string; toon: "goed" | "slecht" | "gelijk" | "geen" };

const nl = new Intl.NumberFormat("nl-NL");

/** "12 oktober" in Nederlandse tijd */
export function groeiDag(iso: string): string {
  return new Date(iso).toLocaleDateString("nl-NL", { day: "numeric", month: "long", timeZone: "Europe/Amsterdam" });
}

/**
 * De zin onder een tegel: het verschil met de vorige periode, of eerlijk waarom er geen vergelijking is. Meer is goed
 * voor alle groeicijfers. Een procent alleen als de vorige periode meer dan 0 had (anders is het oneindig).
 */
export function groeiZin(g: Groei, veld: GroeiVeld): GroeiZin {
  const periode = `de vorige ${g.dagen === 1 ? "dag" : `${nl.format(g.dagen)} dagen`}`;
  if (!vorigeGemeten(g, veld)) {
    if (!g.eerste_meting) return { tekst: "Nog niets gemeten", toon: "geen" };
    const sinds = veld === "doorkliks" && Date.parse(DOORKLIKS_SINDS) > Date.parse(g.eerste_meting) ? DOORKLIKS_SINDS : g.eerste_meting;
    return { tekst: `Geen vergelijking: gemeten sinds ${groeiDag(sinds)}`, toon: "geen" };
  }
  const nu = groeiWaarde(g.nu, veld);
  const vorige = groeiWaarde(g.vorige, veld);
  if (nu === vorige) return { tekst: `Gelijk aan ${periode}`, toon: "gelijk" };
  const verschil = nu - vorige;
  const getal = `${verschil > 0 ? "+" : "−"}${nl.format(Math.abs(verschil))}`;
  // Geen "(+0%)": onder een half procent laten we het procent weg (code-review A7)
  const p = vorige > 0 ? Math.round((Math.abs(verschil) / vorige) * 100) : 0;
  const procent = p > 0 ? ` (${verschil > 0 ? "+" : "−"}${nl.format(p)}%)` : "";
  return { tekst: `${getal}${procent} tegen ${periode} (${nl.format(vorige)})`, toon: verschil > 0 ? "goed" : "slecht" };
}

/** Is er in beide periodes helemaal niets gemeten? Dan toont de zone een lege staat met uitleg in plaats van nullen. */
export function groeiLeeg(g: Groei): boolean {
  return GROEI_TEGELS.every((t) => groeiWaarde(g.nu, t.veld) === 0 && groeiWaarde(g.vorige, t.veld) === 0);
}
