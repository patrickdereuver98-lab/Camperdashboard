import type { Filters } from "./search";

export type QuickChipKey = "vrij" | "uitslapers" | "camperplaatsen" | "open" | "voorzieningen";
export type QuickChip = { key: QuickChipKey; label: string; on: boolean; toggle: () => Filters };

/**
 * Snelle filters op de zoekpagina. Sinds 26 november 2026 (UI/UX-plan, T13, besluit eigenaar) hoogstens vier: de
 * vertrekgroep, Camperplaatsen (sinds 4 december 2026, besluit eigenaar: camping en camperplaats uit elkaar houden),
 * Nu open en Voorzieningen (opent de filtersheet). Gratis, 8+, Stroom en Lozen staan in de
 * filtersheet; Dichtbij in de tabbalk. Geen eigen kleur: een chip is uit (rand) of aan (bosgroen), review R49.
 */
/** Staat het filter op soort precies op camperplaats? (Dan toont de snelle chip het, niet de rij gekozen filters) */
export const onlyCamperplaatsen = (f: Pick<Filters, "kinds">) => f.kinds.length === 1 && f.kinds[0] === "camperplaats";

export function quickChips(f: Filters): QuickChip[] {
  return [
    // Eén vertrekchip (README 152): uitslapen = geen vaste vertrektijd of vertrek om 12:00 of later
    {
      key: "uitslapers",
      label: "Uitslapen",
      on: f.departure === "uitslapers" || f.departure === "vrij",
      toggle: () => ({ ...f, departure: f.departure === "uitslapers" || f.departure === "vrij" ? undefined : "uitslapers" }),
    },
    // Alleen de soort camperplaats; boer, jachthaven en camping kies je in de filtersheet onder Soort plek
    {
      key: "camperplaatsen",
      label: "Camperplaatsen",
      on: onlyCamperplaatsen(f),
      toggle: () => ({ ...f, kinds: onlyCamperplaatsen(f) ? [] : ["camperplaats"] }),
    },
    { key: "open", label: "Nu open", on: f.openNow, toggle: () => ({ ...f, openNow: !f.openNow }) },
    // Geen schakelaar: opent de filtersheet (in QuickChips); "aan" zodra er een voorziening gekozen is
    { key: "voorzieningen", label: "Voorzieningen", on: f.facilities.length > 0, toggle: () => f },
  ];
}
