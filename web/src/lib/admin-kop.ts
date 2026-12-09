/**
 * A1 (sprintplan 8 december 2026): de kop en de zones van de beheer-startpagina. Eén kop met begroeting, datum en de
 * stand ("Alles in orde" of het aantal problemen), daaronder vaste zones in een vaste volgorde. Los van React zodat de
 * regels te testen zijn. Tijd altijd in Europe/Amsterdam en uit de meting (generated_at), niet uit de browser.
 */

import type { Toon } from "./admin-status";

const TZ = "Europe/Amsterdam";

/** De zones van de startpagina, in deze volgorde (sprintplan A1). `id` is het anker in de zonenavigatie. */
export const ZONES = [
  { id: "vandaag", titel: "Vandaag te doen", uitleg: "Wachtrijen met werk, grootste eerst. Een klik opent de lijst." },
  { id: "gezondheid", titel: "Gezondheid", uitleg: "Diensten, geplande taken en fouten van de laatste 24 uur." },
  { id: "plekken", titel: "Plekken", uitleg: "Zes getallen met de trend van 14 dagen, nieuwe plekken en de laatste besluiten. Een klik opent de lijst." },
  { id: "support", titel: "Support", uitleg: "Per soort hoeveel er open staat en hoe oud het oudste is. Meldingen via Meld inhoud krijgen binnen 5 werkdagen antwoord." },
  { id: "groei", titel: "Groei", uitleg: "Bezoek, zoekopdrachten en campagnes." },
  { id: "updates", titel: "Updates", uitleg: "Wat de bouwers doen en welke updates van pakketten klaarliggen." },
  { id: "lancering", titel: "Lancering", uitleg: "Dagen tot 1 januari 2027, voortgang per fase uit het lanceerplan en de besluiten die op jou wachten." },
] as const;

export type ZoneId = (typeof ZONES)[number]["id"];

/** Datum van de livegang (sprintplan, LANCERING.md) */
export const LIVEGANG = "2027-01-01";

function delen(now: number): { jaar: number; maand: number; dag: number; uur: number } {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23" }).formatToParts(new Date(now));
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value);
  return { jaar: g("year"), maand: g("month"), dag: g("day"), uur: g("hour") };
}

/** "Goedemorgen" (6 tot 12 uur), "Goedemiddag" (12 tot 18), "Goedenavond" (18 tot 24), "Goedenacht" (0 tot 6), Nederlandse tijd */
export function begroeting(now: number): string {
  const { uur } = delen(now);
  if (uur < 6) return "Goedenacht";
  if (uur < 12) return "Goedemorgen";
  if (uur < 18) return "Goedemiddag";
  return "Goedenavond";
}

/** "woensdag 9 december 2026", Nederlandse tijd */
export function kopDatum(now: number): string {
  return new Date(now).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: TZ });
}

/** Hele kalenderdagen (Nederlandse datum) van `now` tot `doel` (jjjj-mm-dd). Negatief als de datum voorbij is. */
export function dagenTot(now: number, doel: string = LIVEGANG): number {
  const { jaar, maand, dag } = delen(now);
  const [j, m, d] = doel.split("-").map(Number);
  return Math.round((Date.UTC(j, m - 1, d) - Date.UTC(jaar, maand - 1, dag)) / 86_400_000);
}

/** Zin bij de lanceerdatum: "Nog 23 dagen tot de livegang", "Morgen live", "Vandaag live", "Live sinds 1 januari 2027" */
export function lanceerTekst(now: number, doel: string = LIVEGANG): string {
  const n = dagenTot(now, doel);
  if (n > 1) return `Nog ${n} dagen tot de livegang`;
  if (n === 1) return "Morgen gaat de site live";
  if (n === 0) return "Vandaag gaat de site live";
  const [j, m, d] = doel.split("-").map(Number);
  const datum = new Date(Date.UTC(j, m - 1, d, 12)).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric", timeZone: TZ });
  return `Live sinds ${datum}`;
}

/**
 * De stand in de kop. Storingen (rood) gaan voor; zonder storing tellen de aandachtspunten (oranje). Grijs ("geen
 * gegevens") is geen probleem en geen "in orde": dat staat bij het lampje zelf.
 */
export function kopStand(storingen: number, aandacht: number): { toon: Exclude<Toon, "off">; tekst: string } {
  if (storingen > 0) return { toon: "bad", tekst: `${storingen} ${storingen === 1 ? "storing" : "storingen"}` };
  if (aandacht > 0) return { toon: "warn", tekst: `${aandacht} ${aandacht === 1 ? "aandachtspunt" : "aandachtspunten"}` };
  return { toon: "ok", tekst: "Alles in orde" };
}
