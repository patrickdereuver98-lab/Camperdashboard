/**
 * Filters van `/admin/plekken` uit de link (A3 deel 2): de tegels van de Plekken-zone op de beheer-startpagina openen
 * de lijst met hetzelfde filter. Alleen bekende waarden; iets anders valt terug op de standaard (alles tonen).
 */

export type PlekStatusFilter = "alle" | "published" | "draft" | "hidden";
export type BekendFilter = "alle" | "onbekend" | "bekend";
export type PlekWeergave = "plekken" | "nakijken" | "prijzen";

export type PlekkenFilter = { status: PlekStatusFilter; vertrek: BekendFilter; prijs: BekendFilter; weergave: PlekWeergave };

const kies = <T extends string>(waarde: string | null, opties: readonly T[], standaard: T): T =>
  opties.includes(waarde as T) ? (waarde as T) : standaard;

export function plekkenFilter(params: { get(naam: string): string | null }): PlekkenFilter {
  return {
    status: kies(params.get("status"), ["alle", "published", "draft", "hidden"] as const, "alle"),
    vertrek: kies(params.get("vertrek"), ["alle", "onbekend", "bekend"] as const, "alle"),
    prijs: kies(params.get("prijs"), ["alle", "onbekend", "bekend"] as const, "alle"),
    weergave: kies(params.get("weergave"), ["plekken", "nakijken", "prijzen"] as const, "plekken"),
  };
}
