"use client";

// Tab Kaart van Mijn reis, in een eigen bestand: trip-app.tsx laadt hem pas als je de tab opent of na het laden van de
// pagina (taak 7 deel 3). Zo zitten de kaartcomponent en de CSS van maplibre-gl (±11 kB gz, blokkeert het tekenen) niet
// meer in wat Mijn reis nodig heeft voor de eerste weergave.
import type { ComponentProps } from "react";
import { PlaceMap } from "@/components/place-map";
import { Sign } from "@/components/sign";
import type { RoutePrefs } from "@/lib/route-prefs";
import type { GmapsPart } from "@/lib/trip-export";
import type { Vehicle } from "@/lib/vehicle";
import { ExportPanel } from "./export-panel";
import { RoutePrefsPanel } from "./route-prefs-panel";

type MapProps = ComponentProps<typeof PlaceMap>;

export function KaartTab({
  places,
  pins,
  route,
  vehicleApplied,
  vehicleDims,
  user,
  fitKey,
  prefs,
  onPrefs,
  vehicle,
  gmapsParts,
  onGpx,
  onIcs,
  canIcs,
}: {
  places: MapProps["places"];
  pins: MapProps["pins"];
  /** Lijn over de weg (lng/lat) */
  route: [number, number][] | null;
  /** De routeplanner rekende met de afmetingen van je camper */
  vehicleApplied: boolean;
  vehicleDims: string;
  user: MapProps["user"];
  fitKey: string;
  prefs: RoutePrefs;
  onPrefs: (p: RoutePrefs) => void;
  vehicle: Vehicle;
  gmapsParts: GmapsPart[];
  onGpx: () => void;
  onIcs: () => void;
  canIcs: boolean;
}) {
  return (
    <>
      <div className="space-y-2">
        <PlaceMap
          places={places}
          pins={pins}
          route={route}
          user={user}
          cluster={false}
          // Pas laden als de kaart bijna in beeld is: de tegels (±1,8 MB) verdrongen op trage 4G de rest (R65, 26 november)
          whenVisible
          fitKey={fitKey}
          className="h-[60svh] min-h-80 rounded-lg border border-line"
        />
        <p className="flex items-center gap-2 text-sm text-muted">
          <Sign name="camper" size={22} />
          {vehicleApplied ? `Route over de weg via OpenRouteService, met je camper (${vehicleDims}).` : "Route over de weg via OpenRouteService of OSRM."}
        </p>
      </div>
      <div className="max-w-3xl rounded-lg border border-line bg-surface p-4 sm:p-5">
        <RoutePrefsPanel prefs={prefs} onChange={onPrefs} vehicle={vehicle} />

        <ExportPanel parts={gmapsParts} onGpx={onGpx} onIcs={onIcs} canIcs={canIcs} />
      </div>
    </>
  );
}
