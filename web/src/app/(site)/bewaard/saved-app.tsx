"use client";

import Link from "next/link";
import { BrandMark, Icon } from "@/components/icons";
import { ListSkeleton, PlaceCard, RESULT_LIST, RouteButton } from "@/components/place-ui";
import { SavedRouteSwitch } from "@/components/saved-route-switch";
import { useEffect, useId, useState } from "react";
import { Chip } from "@/components/chip";
import { Sheet } from "@/components/sheet";
import { useSaved, useSavedLists } from "@/lib/store";
import { MAX_LIST_NAME, type ListError } from "@/lib/saved-lists";
import type { PlaceSummary } from "@/lib/types";
import { useHydrated } from "@/lib/use-media";

/**
 * Bewaard: de plekken waar je een hartje bij zette ("vind ik leuk"), nieuwste eerst. Per plek kun je hem in je route
 * zetten. Los van de route (Mijn reis): besluit Patrick, 1 december 2026. Met eigen lijsten als chips bovenaan
 * (besluit Patrick, 3 december 2026); een lijst kies je, hernoem je of haal je weg. De plekken blijven dan bewaard.
 */
export function SavedApp() {
  const hydrated = useHydrated();
  const { slugs } = useSaved();
  const { lists } = useSavedLists();
  const [picked, setPicked] = useState<string | null>(null);
  const [managing, setManaging] = useState(false);
  const list = lists.find((l) => l.id === picked);
  // Alleen plekken die ook bewaard zijn (een lijst is een deel van Bewaard)
  const visible = list ? list.slugs.filter((s) => slugs.includes(s)) : slugs;
  const { places, error } = useSavedPlaces(hydrated ? slugs : []);
  const bySlug = new Map((places ?? []).map((p) => [p.slug, p]));
  const shown = visible.map((s) => bySlug.get(s)).filter((p) => p !== undefined);
  const gone = places ? visible.length - shown.length : 0;

  return (
    <div className="mx-auto max-w-6xl px-3 min-[360px]:px-4 pt-3 pb-16 sm:px-6 sm:pt-5 *:max-w-3xl">
      <SavedRouteSwitch current="bewaard" />
      {/* De schakelaar zegt al "Bewaard"; de kop is er voor schermlezers en de paginastructuur */}
      <h1 className="sr-only">Bewaard</h1>

      {!hydrated ? (
        <div className="mt-4">
          <ListSkeleton rows={3} />
        </div>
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
          {lists.length > 0 && (
            <ul aria-label="Lijsten" className="no-scrollbar -mx-3 mt-4 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              <li className="shrink-0">
                <Chip pressed={!list} onClick={() => setPicked(null)}>
                  Alles ({slugs.length})
                </Chip>
              </li>
              {lists.map((l) => (
                <li key={l.id} className="shrink-0">
                  <Chip pressed={l.id === list?.id} onClick={() => setPicked(l.id === list?.id ? null : l.id)}>
                    {l.name} ({l.slugs.filter((s) => slugs.includes(s)).length})
                  </Chip>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <p className="text-ink-2">
              {visible.length === 1 ? "1 plek" : `${visible.length} plekken`}. Tik op het hartje om een plek in een lijst te zetten of weg te halen.
            </p>
            {list && (
              <button type="button" onClick={() => setManaging(true)} className="flex min-h-11 items-center gap-1.5 font-semibold text-forest">
                <Icon name="edit" size={18} /> Lijst aanpassen
              </button>
            )}
          </div>
          {list && visible.length === 0 && (
            <p className="mt-4 text-ink-2">Deze lijst is nog leeg. Tik bij een plek op het hartje en kies &quot;{list.name}&quot;.</p>
          )}
          {list && (
            <ManageList
              open={managing}
              onClose={() => setManaging(false)}
              id={list.id}
              name={list.name}
              onDeleted={() => {
                setManaging(false);
                setPicked(null);
              }}
            />
          )}
          {error && !places && <p className="mt-4 text-alert">De plekken konden niet worden geladen. Controleer je verbinding en probeer het opnieuw.</p>}
          {!places && !error && (
            <div className="mt-4">
              <ListSkeleton rows={Math.min(Math.max(slugs.length, 2), 6)} />
            </div>
          )}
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

const LIST_ERRORS: Record<ListError, string> = {
  leeg: "Geef de lijst een naam.",
  bestaat: "Je hebt al een lijst met deze naam.",
  vol: "Je hebt het hoogste aantal lijsten bereikt.",
};

/** Een lijst hernoemen of weghalen. Weghalen vraagt eerst bevestiging; de plekken blijven bewaard. */
function ManageList({ open, onClose, id, name, onDeleted }: { open: boolean; onClose: () => void; id: string; name: string; onDeleted: () => void }) {
  const lists = useSavedLists();
  const [error, setError] = useState<ListError | null>(null);
  const [confirming, setConfirming] = useState(false);
  const inputId = useId();
  const errorId = useId();
  const close = () => {
    setError(null);
    setConfirming(false);
    onClose();
  };
  const rename = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = new FormData(e.currentTarget).get("naam");
    const r = lists.rename(id, typeof value === "string" ? value : "");
    if (r) return setError(r.error);
    close();
  };
  return (
    <Sheet open={open} onClose={close} title="Lijst aanpassen">
      <form onSubmit={rename} noValidate>
        <label htmlFor={inputId} className="block font-semibold">
          Naam
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id={inputId}
            name="naam"
            key={name}
            defaultValue={name}
            maxLength={MAX_LIST_NAME}
            autoComplete="off"
            aria-invalid={!!error}
            aria-describedby={error ? errorId : undefined}
            className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-base"
          />
          <button type="submit" className="h-11 shrink-0 rounded-lg bg-forest px-4 font-semibold text-on-forest hover:bg-forest-deep">
            Bewaren
          </button>
        </div>
        {error && (
          <p id={errorId} role="alert" className="mt-2 text-sm text-alert">
            {LIST_ERRORS[error]}
          </p>
        )}
      </form>
      <div className="mt-6 border-t border-line pt-4">
        {confirming ? (
          <div role="alert">
            <p>
              Lijst &quot;{name}&quot; weghalen? De plekken blijven in Bewaard.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  lists.remove(id);
                  setConfirming(false);
                  onDeleted();
                }}
                className="h-11 rounded-lg border border-ink px-4 font-semibold"
              >
                Ja, weghalen
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="h-11 rounded-lg border border-line px-4 font-semibold">
                Nee, laten staan
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="flex min-h-11 items-center gap-2 font-semibold text-ink-2">
            <Icon name="trash" size={18} /> Lijst weghalen
          </button>
        )}
      </div>
    </Sheet>
  );
}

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

