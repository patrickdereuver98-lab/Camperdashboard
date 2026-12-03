// Ligt een plek in een milieuzone voor personenauto's? Alleen de zones uit src/data/milieuzones.json, met de hand
// gecontroleerd tegen milieuzones.nl (scripts/milieuzones.mjs, README 158). We zeggen nooit of jouw camper erin mag:
// dat hangt af van brandstof, emissieklasse en registratie, en daarvoor verwijzen we naar de kentekencheck.

import data from "../data/milieuzones.json" with { type: "json" };

type Ring = [number, number][];
export type Zone = { id: string; name: string; city: string; validFrom: string; validTo: string; info: string | null; polygons: Ring[][] };

/** Kentekencheck van de rijksoverheid (milieuzones.nl) */
export const ZONE_CHECK_URL = "https://www.milieuzones.nl/check";
/** Binnen deze afstand van de grens (buiten de zone) zeggen we "vlak bij" */
export const NEAR_M = 250;

const ZONES = (data as unknown as { zones: Zone[] }).zones;
export const ZONES_FETCHED_AT = (data as { fetchedAt: string }).fetchedAt;

function inRing(x: number, y: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** In het vlak: binnen de buitenrand en niet in een gat */
export function inPolygons(lat: number, lng: number, polygons: Ring[][]): boolean {
  return polygons.some(([outer, ...holes]) => inRing(lng, lat, outer) && !holes.some((h) => inRing(lng, lat, h)));
}

/** Kortste afstand in meters tot de rand van de vlakken (vlakke benadering, goed genoeg op een paar km) */
export function distanceToEdgeM(lat: number, lng: number, polygons: Ring[][]): number {
  const kx = Math.cos((lat * Math.PI) / 180) * 111_320;
  const ky = 110_540;
  let best = Infinity;
  for (const poly of polygons)
    for (const ring of poly)
      for (let i = 1; i < ring.length; i++) {
        const ax = (ring[i - 1][0] - lng) * kx;
        const ay = (ring[i - 1][1] - lat) * ky;
        const dx = (ring[i][0] - lng) * kx - ax;
        const dy = (ring[i][1] - lat) * ky - ay;
        const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
        best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
      }
  return best;
}

const validOn = (z: Zone, now: Date) => Date.parse(z.validFrom) <= now.getTime() && now.getTime() < Date.parse(z.validTo);

export type ZoneHit = { zone: Zone; where: "in" | "bij" };

/** De milieuzone waar de plek in ligt, of vlak bij (binnen 250 m van de grens); anders null */
export function milieuzoneFor(lat: number | undefined, lng: number | undefined, now: Date = new Date(), zones: Zone[] = ZONES): ZoneHit | null {
  if (lat == null || lng == null) return null;
  for (const zone of zones) {
    if (!validOn(zone, now)) continue;
    if (inPolygons(lat, lng, zone.polygons)) return { zone, where: "in" };
  }
  for (const zone of zones) {
    if (!validOn(zone, now)) continue;
    if (distanceToEdgeM(lat, lng, zone.polygons) <= NEAR_M) return { zone, where: "bij" };
  }
  return null;
}
