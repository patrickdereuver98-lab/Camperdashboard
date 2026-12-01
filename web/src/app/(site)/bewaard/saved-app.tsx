"use client";

import Link from "next/link";
import { BrandMark, Icon } from "@/components/icons";
<<<<<<< HEAD
import { ListSkeleton, PlaceCard, RESULT_LIST, RouteButton } from "@/components/place-ui";
import { SavedRouteSwitch } from "@/components/saved-route-switch";
import { useEffect, useState } from "react";
import { useSaved } from "@/lib/store";
import type { PlaceSummary } from "@/lib/types";
=======
import { PlaceCard, RESULT_LIST, RouteButton } from "@/components/place-ui";
import { SavedRouteSwitch } from "@/components/saved-route-switch";
import { usePlaces, useSaved } from "@/lib/store";
>>>>>>> origin/main
import { useHydrated } from "@/lib/use-media";

/**
 * Bewaard: de plekken waar je een hartje bij zette ("vind ik leuk"), nieuwste eerst. Per plek kun je hem in je route
 * zetten. Los van de route (Mijn reis): besluit Patrick, 1 december 2026.
 */
export function SavedApp() {
  const hydrated = useHydrated();
  const { slugs } = useSaved();
<<<<<<< HEAD
  const { places, error } = useSavedPlaces(hydrated ? slugs : []);
=======
  const { data: places, error } = usePlaces(hydrated && slugs.length > 0);
>>>>>>> origin/main
  const bySlug = new Map((places ?? []).map((p) => [p.slug, p]));
  const shown = slugs.map((s) => bySlug.get(s)).filter((p) => p !== undefined);
  const gone = places ? slugs.length - shown.length : 0;

  return (
    <div className="mx-auto max-w-6xl px-3 min-[360px]:px-4 pt-3 pb-16 sm:px-6 sm:pt-5 *:max-w-3xl">
      <SavedRouteSwitch current="bewaard" />
      {/* De schakelaar zegt al "Bewaard"; de kop is er voor schermlezers en de paginastructuur */}
      <h1 className="sr-only">Bewaard</h1>

      {!hydrated ? (
<<<<<<< HEAD
        <div className="mt-4">
          <ListSkeleton rows={3} />
        </div>
=======
        <p role="status" className="mt-3 text-muted">Laden…</p>
>>>>>>> origin/main
      ) : slugs.length === 0 ? (
        <div className="mt-8 text-center">
          <BrandMark width={128} className="animate-rise mx-auto" />
          <p className="mt-4 font-display text-h2 font-semibold">Nog niets bewaard</p>
          <p className="mx-auto mt-2 max-w-prose text-ink-2">
            Zie je een plek die je leuk vindt, tik dan op het hartje. Hier vind je hem terug. Ga je rijden, zet hem dan in je
            route.
          </p>
          <Link href="/zoeken" className="mt-8 inline-flex h-12 items-center gap-2 rounded-lg bg-forest px-6 font-semibold text-on-forest hover:bg-forest-deep">
            <Icon name="search" size={20} /> Plekken zoeken
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-4 text-ink-2">
            {slugs.length === 1 ? "1 plek" : `${slugs.length} plekken`}. Tik op het hartje om een plek weg te halen.
          </p>
          {error && !places && <p className="mt-4 text-alert">De plekken konden niet worden geladen. Controleer je verbinding en probeer het opnieuw.</p>}
<<<<<<< HEAD
          {!places && !error && (
            <div className="mt-4">
              <ListSkeleton rows={Math.min(Math.max(slugs.length, 2), 6)} />
            </div>
          )}
=======
          {!places && !error && <p role="status" className="mt-4 text-muted">Plekken laden…</p>}
>>>>>>> origin/main
          {places && (
            <ul className={`mt-4 ${RESULT_LIST}`}>
              {shown.map((p, i) => (
                <li key={p.slug} className="pb-1">
                  <PlaceCard place={p} eager={i < 2} />
                  <div className="flex justify-end">
                    <RouteButton slug={p.slug} name={p.name} compact />
                  </div>
                </li>
              ))}
            </ul>
          )}
          {gone > 0 && (
            <p className="mt-4 text-sm text-muted">
              {gone === 1 ? "1 bewaarde plek staat" : `${gone} bewaarde plekken staan`} niet meer in de gids.
            </p>
          )}
        </>
      )}
    </div>
  );
}
<<<<<<< HEAD

/**
 * Alleen de bewaarde plekken ophalen (`/api/places?slugs=`), niet de hele lijst: op een telefoon met 4G scheelde dat
 * ±4 seconden (meting 1 december 2026). Pas opnieuw ophalen als er een plek bij komt die we nog niet hebben; de service
 * worker bewaart het antwoord, zodat Bewaard ook zonder bereik opent.
 */
function useSavedPlaces(slugs: string[]): { places: PlaceSummary[] | null; error: boolean } {
  const [state, setState] = useState<{ places: PlaceSummary[] | null; error: boolean }>({ places: null, error: false });
  const missing = slugs.some((s) => !state.places?.some((p) => p.slug === s));
  const key = missing ? [...slugs].sort().join(",") : "";
  useEffect(() => {
    if (!key) return;
    let alive = true;
    fetch(`/api/places?slugs=${encodeURIComponent(key)}`)
      .then((r) => (r.ok ? (r.json() as Promise<PlaceSummary[]>) : Promise.reject(new Error(String(r.status)))))
      .then(
        (places) => alive && setState({ places, error: false }),
        () => alive && setState((s) => ({ places: s.places, error: true })),
      );
    return () => {
      alive = false;
    };
  }, [key]);
  return state;
}

=======
>>>>>>> origin/main
