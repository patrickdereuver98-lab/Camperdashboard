export type Fuel = "diesel" | "benzine" | "lpg" | "elektrisch";

/**
 * Camperprofiel, voor de routeplanner (afmetingen) en de kostentracker. Niet om plekken op te filteren: lengte, hoogte
 * en gewicht zijn bij te weinig plekken bekend (besluit Patrick, 3 december 2026).
 */
export interface Vehicle {
  name?: string;
  lengthM?: number;
  heightM?: number;
  widthM?: number;
  weightKg?: number;
  fuel?: Fuel;
  /** Liter (of kWh) per 100 km, voor de kosten in Mijn reis */
  consumption?: number;
}

const RANGES: Record<keyof Omit<Vehicle, "name" | "fuel">, [number, number]> = {
  lengthM: [3, 20],
  heightM: [1.5, 4.5],
  widthM: [1.5, 3],
  weightKg: [500, 12000],
  consumption: [3, 40],
};

/** Alleen geldige, afgeronde waarden; de rest valt weg (we bewaren niets wat niet klopt) */
export function cleanVehicle(v: unknown): Vehicle {
  const src = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const out: Vehicle = {};
  const name = typeof src.name === "string" ? src.name.trim().slice(0, 40) : "";
  if (name) out.name = name;
  for (const [k, [min, max]] of Object.entries(RANGES) as [keyof typeof RANGES, [number, number]][]) {
    const n = Number(String(src[k] ?? "").replace(",", "."));
    if (src[k] !== undefined && src[k] !== "" && Number.isFinite(n) && n >= min && n <= max) out[k] = k === "weightKg" ? Math.round(n) : Math.round(n * 100) / 100;
  }
  if (["diesel", "benzine", "lpg", "elektrisch"].includes(src.fuel as string)) out.fuel = src.fuel as Fuel;
  return out;
}

export const hasVehicle = (v: Vehicle) => Object.keys(v).length > 0;

/** "3,1 m hoog, 3.500 kg, 7,4 m lang" */
export function vehicleText(v: Vehicle): string {
  const nf = new Intl.NumberFormat("nl-NL", { maximumFractionDigits: 2 });
  return [
    v.heightM && `${nf.format(v.heightM)} m hoog`,
    v.weightKg && `${nf.format(v.weightKg)} kg`,
    v.lengthM && `${nf.format(v.lengthM)} m lang`,
    v.widthM && `${nf.format(v.widthM)} m breed`,
  ]
    .filter(Boolean)
    .join(", ");
}
