import { distanceKm, type LatLng } from "./geo";

/**
 * "Plekken in de buurt" zonder honderden rijen op te halen (backlog 98, egress). Vroeger vroeg de plekpagina alle
 * plekken in een vak van ±0,5° breedte en ±0,8° lengte op (±55 km, gemiddeld 506 plekken, ±99 kB gzip) om er zes te
 * tonen. Nu eerst alleen id en ligging in een klein vak; staan daar genoeg plekken die bewijsbaar dichterbij liggen
 * dan alles buiten dat vak, dan is dat het antwoord. Anders het oude grote vak, ook alleen id en ligging. Daarna
 * worden alleen de gekozen plekken volledig opgehaald. De uitkomst is dezelfde als vroeger: de dichtstbijzijnde
 * plekken binnen het grote vak (gemeten 17 december 2026 op alle 2.496 plekken: 0 verschillen; het kleine vak volstaat
 * bij 98,4%).
 */

/** Halve hoogte en breedte van een vak in graden */
export type Ring = { dLat: number; dLng: number };

/** Eerst ±11 km, dan het oude vak van ±55 km. Het laatste vak is de grens: verder zoeken we niet (zoals vroeger). */
export const NEARBY_RINGS: readonly Ring[] = [
  { dLat: 0.1, dLng: 0.16 },
  { dLat: 0.5, dLng: 0.8 },
];

const R = 6371;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** PostgREST-filter voor het vak rond een punt, op drie decimalen (zoals de vorige query) */
export function ringFilter(c: LatLng, { dLat, dLng }: Ring): string {
  return (
    `lat=gte.${(c.lat - dLat).toFixed(3)}&lat=lte.${(c.lat + dLat).toFixed(3)}` +
    `&lng=gte.${(c.lng - dLng).toFixed(3)}&lng=lte.${(c.lng + dLng).toFixed(3)}`
  );
}

/**
 * Elke plek buiten het vak ligt minstens zoveel km van het midden. Buiten de breedterand: minstens het verschil in
 * breedte. Buiten de lengterand: de kortste afstand over de bol bij de noordelijkste breedte van het vak (daar liggen
 * de lengtegraden het dichtst bij elkaar). De afronding van het filter op drie decimalen (±0,0005°) en een marge van
 * 1% houden de grens aan de veilige kant.
 */
export function ringRadiusKm(c: LatLng, { dLat, dLng }: Ring): number {
  const lat = rad(dLat - 0.0005) * R;
  const north = Math.min(90, Math.abs(c.lat) + dLat);
  const lng = 2 * R * Math.asin(Math.cos(rad(north)) * Math.sin(rad(dLng - 0.0005) / 2));
  return 0.99 * Math.min(lat, lng);
}

export type Located = LatLng & { id: string };

/** De `limit` dichtstbijzijnde plekken, zonder de plek zelf, met afstand */
export function nearest<T extends Located>(c: LatLng & { id: string }, rows: T[], limit: number): { row: T; km: number }[] {
  return rows
    .filter((r) => r.id !== c.id)
    .map((row) => ({ row, km: distanceKm(c, row) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, limit);
}

/**
 * Is het antwoord uit dit vak zeker hetzelfde als uit elk groter vak? Ja als er `limit` plekken zijn en de verste
 * daarvan dichterbij ligt dan elke plek buiten het vak.
 */
export function ringSuffices(c: LatLng, ring: Ring, picked: { km: number }[], limit: number): boolean {
  return picked.length >= limit && picked[limit - 1].km <= ringRadiusKm(c, ring);
}

/**
 * Ids van de dichtstbijzijnde plekken. `fetchRing` haalt id, lat en lng op binnen het filter van een vak. Het laatste
 * vak geeft altijd het antwoord, ook met minder dan `limit` plekken.
 */
export async function nearestIds(
  c: LatLng & { id: string },
  limit: number,
  fetchRing: (filter: string) => Promise<Located[]>,
  rings: readonly Ring[] = NEARBY_RINGS,
): Promise<{ id: string; km: number }[]> {
  for (let i = 0; i < rings.length; i++) {
    const picked = nearest(c, await fetchRing(ringFilter(c, rings[i])), limit);
    if (i === rings.length - 1 || ringSuffices(c, rings[i], picked, limit)) return picked.map((p) => ({ id: p.row.id, km: p.km }));
  }
  return [];
}
