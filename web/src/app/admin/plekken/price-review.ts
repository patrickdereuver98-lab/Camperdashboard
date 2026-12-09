// Beheer, Plekken: verdachte prijzen (R47) en de site-cache verversen na opslaan. Los van React zodat het te testen is.
import { SUSPICIOUS_CAMPING_PRICE, suspiciousPrice } from "@/lib/price-check";
import type { PlaceKind } from "@/lib/types";

export type PriceRow = {
  id: string;
  name: string;
  town: string | null;
  kind: string;
  price_eur: number | null;
  price_note: string | null;
  /** `sources->beheer`: de velden die beheer heeft vastgezet (R61); een nieuwe lezing wordt dan een voorstel */
  beheer?: unknown;
};
/** `checked`: beheer heeft de prijs vastgezet, dus nagekeken in de bron (B6, 9 december 2026) */
export type SuspiciousRow = PriceRow & { price_eur: number; reason: string; checked: boolean };

/** Heeft beheer de nachtprijs vastgezet? Alleen een lijst met "price_eur" telt; al het andere is "nee". */
export function priceChecked(beheer: unknown): boolean {
  return Array.isArray(beheer) && beheer.includes("price_eur");
}

/** Ruime voorselectie in de database; `suspiciousPrice` beslist. Lage prijzen en vanaf-prijzen (met hoogste tarief). */
export const SUSPICIOUS_PREFILTER = `price_eur.lt.${SUSPICIOUS_CAMPING_PRICE},price_note.ilike.vanaf*`;

/**
 * De plekken met een verdachte nachtprijs, met de reden en of beheer hem al heeft nagekeken; laagste prijs eerst.
 * Een signaal, geen oordeel: veel minicampings rekenen echt een lage plaatsprijs plus een prijs per persoon.
 */
export function suspiciousRows(rows: PriceRow[]): SuspiciousRow[] {
  const out: SuspiciousRow[] = [];
  for (const r of rows) {
    if (r.price_eur === null) continue;
    const reason = suspiciousPrice({ kind: r.kind as PlaceKind, name: r.name, priceEur: r.price_eur, priceNote: r.price_note ?? undefined });
    if (reason) out.push({ ...r, price_eur: r.price_eur, reason, checked: priceChecked(r.beheer) });
  }
  return out.sort((a, b) => a.price_eur - b.price_eur || a.name.localeCompare(b.name, "nl"));
}

/**
 * Vraag de site om de plekken opnieuw op te halen (route /api/admin/revalidate; was /api/revalidate, die niet bestaat, gevonden 26 november 2026). Fouten negeren we: de cache verloopt
 * vanzelf, en het opslaan zelf is dan al gelukt.
 */
export async function revalidatePlaces(token: string | undefined, doFetch: typeof fetch = fetch): Promise<void> {
  if (!token) return;
  try {
    await doFetch("/api/admin/revalidate", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ tags: ["places"] }),
    });
  } catch {
    // De cache verloopt vanzelf
  }
}
