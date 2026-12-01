import type { Filters } from "./search";

export type QuickChipKey = "vrij" | "uitslapers" | "open" | "voorzieningen";
export type QuickChip = { key: QuickChipKey; label: string; on: boolean; toggle: () => Filters };

/**
 * Snelle filters op de zoekpagina. Sinds 26 november 2026 (UI/UX-plan, T13, besluit eigenaar) hoogstens vier: de
 * twee vertrekgroepen, Nu open en Voorzieningen (opent de filtersheet). Gratis, 8+, Stroom en Lozen staan in de
 * filtersheet; Dichtbij in de tabbalk. Geen eigen kleur: een chip is uit (rand) of aan (bosgroen), review R49.
 */
export function quickChips(f: Filters): QuickChip[] {
  return [
    // Eén vertrekchip (README 149): uitslapen = geen vaste vertrektijd of vertrek om 12:00 of later
    {
      key: "uitslapers",
      label: "Uitslapen",
      on: f.departure === "uitslapers" || f.departure === "vrij",
      toggle: () => ({ ...f, departure: f.departure === "uitslapers" || f.departure === "vrij" ? undefined : "uitslapers" }),
    },
    { key: "open", label: "Nu open", on: f.openNow, toggle: () => ({ ...f, openNow: !f.openNow }) },
    // Geen schakelaar: opent de filtersheet (in QuickChips); "aan" zodra er een voorziening gekozen is
    { key: "voorzieningen", label: "Voorzieningen", on: f.facilities.length > 0, toggle: () => f },
  ];
}
