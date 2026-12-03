// Losse loospunten en waterpunten uit OpenStreetMap (public.service_points): geen plek om te overnachten, wel waar je
// je cassette leegt of water tankt. Kaartlaag "Lozen en water", besluit Patrick 3 december 2026 (README 157).
// Alleen wat in de data staat: onbekend (bijvoorbeeld of het gratis is) laten we weg.

export type ServicePoint = {
  id: number;
  /** dump = loospunt (amenity=sanitary_dump_station), water = waterpunt (amenity=water_point) */
  type: "dump" | "water";
  /** Ook water tanken (bij een loospunt) */
  water: boolean | null;
  fee: boolean | null;
  name: string | null;
  openingHours: string | null;
  lat: number;
  lng: number;
};

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const bool = (v: unknown) => (typeof v === "boolean" ? v : null);
const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

/** Rijen uit de database (of de API) naar punten; ongeldige rijen en punten buiten Nederland vallen weg */
export function cleanServicePoints(rows: unknown): ServicePoint[] {
  if (!Array.isArray(rows)) return [];
  const out: ServicePoint[] = [];
  for (const r of rows) {
    if (!r || typeof r !== "object") continue;
    const o = r as Record<string, unknown>;
    const lat = num(o.lat);
    const lng = num(o.lng);
    const id = num(o.id);
    if (lat == null || lng == null || id == null || lat < 50.7 || lat > 53.6 || lng < 3.2 || lng > 7.3) continue;
    if (o.type !== "dump" && o.type !== "water") continue;
    out.push({
      id,
      type: o.type,
      water: bool(o.water),
      fee: bool(o.fee),
      name: text(o.name, 80),
      openingHours: text(o.opening_hours ?? o.openingHours, 120),
      lat,
      lng,
    });
  }
  return out;
}

/** Wat het punt is, in gewone woorden */
export function serviceLabel(p: Pick<ServicePoint, "type" | "water">): string {
  if (p.type === "water") return "Waterpunt";
  return p.water ? "Loospunt met water" : "Loospunt";
}

/** Kosten, alleen als het bekend is */
export function serviceFee(p: Pick<ServicePoint, "fee">): string | null {
  return p.fee === true ? "Betaald" : p.fee === false ? "Gratis" : null;
}

/** Openingstijden: alleen "Altijd open" vertalen we; de rest staat in de notatie van OpenStreetMap en laten we weg */
export function serviceHours(p: Pick<ServicePoint, "openingHours">): string | null {
  return p.openingHours?.trim() === "24/7" ? "Altijd open" : null;
}

export function serviceGeoJSON(points: ServicePoint[]): GeoJSON.FeatureCollection<GeoJSON.Point, { id: number; type: string }> {
  return {
    type: "FeatureCollection",
    features: points.map((p) => ({ type: "Feature", properties: { id: p.id, type: p.type }, geometry: { type: "Point", coordinates: [p.lng, p.lat] } })),
  };
}
