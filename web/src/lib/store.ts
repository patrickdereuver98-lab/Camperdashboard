"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { PlaceSummary, Town } from "./types";
import { decodePlaceIndex, EARLY_PLACES, type PlaceRef } from "./place-index";
import { slugsKey, takeEarlyTripPlaces } from "./places-by-slug";
import { cleanVehicle, type Vehicle } from "./vehicle";
import { cleanExpenses, type Expense } from "./expenses";
import { cleanRouteEnds, cleanRoutePrefs, DEFAULT_ROUTE_PREFS, EMPTY_ENDS, type RouteEnds, type RoutePrefs } from "./route-prefs";
import { createLocalStore, onStorageFailure, storageFailed, type StoreOptions } from "./local-store";
import { CONSENT_KEY, CONSENT_VERSION, WELCOME_KEY } from "./cookie-keuze";
import { addPoint, newPointSlug, removeNote, saveNote, type Stop, type TripNote, type TripPoint } from "./trip-merge";
import {
  createList,
  decodeLists,
  deleteList,
  EMPTY_LISTS,
  newListId,
  removeEverywhere,
  renameList,
  toggleInList,
  type ListError,
  type SavedLists,
} from "./saved-lists";
import { addRecent, decodeRecentPlaces, decodeRecentSearches, type RecentPlace, type RecentSearch } from "./recent";
import {
  activeTrip,
  addTrip,
  clampNights,
  decodeTripPlaces,
  decodeTrips,
  deleteTrip,
  emptyTripList,
  encodeTrips,
  encodeTripPlaces,
  renameTrip,
  restoreTrip,
  selectTrip,
  setTripStops,
  type RemovedTrip,
  type Trip,
  type TripList,
  type TripPlacesCopy,
} from "./trip-storage";

// ── Kleine localStorage-store met abonnement (kern in local-store.ts) ───────

function createStore<T>(key: string, fallback: T, validate: (v: unknown) => v is T, codec?: StoreOptions<T>) {
  const store = createLocalStore<T>(key, fallback, {
    decode: codec?.decode ?? ((v) => (validate(v) ? v : undefined)),
    encode: codec?.encode,
  });
  const use = () => useSyncExternalStore(store.subscribe, store.read, () => fallback);
  return { read: store.read, write: store.write, use };
}

/** Of opslaan op dit toestel is mislukt (dan staat alles alleen in het geheugen, tot je de pagina sluit) */
export const useStorageFailed = () => useSyncExternalStore(onStorageFailure, storageFailed, () => false);

// ── Mijn reis ───────────────────────────────────────────────────────────────

export type TripStop = Stop;
export type { Trip, TripList, TripNote, TripPoint };

const EMPTY_TRIPS: TripList = emptyTripList();
// Met versieveld (trip-storage.ts): oude opslag wordt bij het lezen omgezet naar versie 4 (meerdere reizen)
const tripsStore = createStore<TripList>("vrijstaan:reis", EMPTY_TRIPS, (v): v is TripList => decodeTrips(v) !== undefined, {
  decode: decodeTrips,
  encode: encodeTrips,
});

const writeTrips = (next: TripList) => tripsStore.write(next);
const findTrip = (list: TripList, id: string) => list.trips.find((t) => t.id === id);

/** Stops van één reis (voor de synchronisatie); leeg als die reis er niet (meer) is */
export const readTripStops = (id: string): TripStop[] => findTrip(tripsStore.read(), id)?.stops ?? [];
/** Stops van één reis vervangen; bestaat die reis niet (meer), dan gebeurt er niets */
export function writeTripStops(id: string, stops: TripStop[]) {
  const list = tripsStore.read();
  if (findTrip(list, id)) writeTrips(setTripStops(list, id, stops));
}

/** De reis die nu open staat (buiten React, bijvoorbeeld na een await) */
export const writeTrip = (next: TripStop[]) => writeTripStops(activeTrip(tripsStore.read()).id, next);

/**
 * De reis die met je account meegaat (`user_trips`): de eerste in de lijst. Andere reizen staan alleen op dit toestel
 * (besluit 19 november 2026).
 */
export const accountTripId = (list: TripList = tripsStore.read()) => list.trips[0].id;
export const readAccountTrip = () => readTripStops(accountTripId());
export const writeAccountTrip = (next: TripStop[]) => writeTripStops(accountTripId(), next);
export const useAccountTrip = () => tripsStore.use().trips[0].stops;

/** Alle reizen op dit toestel: lijst, open reis, aanmaken, hernoemen, wisselen, verwijderen en terugzetten */
export function useTrips() {
  const list = tripsStore.use();
  return {
    list: list.trips,
    active: activeTrip(list),
    /** Nieuwe reis maken en openen; geeft de sleutel terug (undefined als er al MAX_TRIPS zijn) */
    create: (name: string, stops: TripStop[] = []) => {
      const next = addTrip(tripsStore.read(), name, stops);
      if (!next) return undefined;
      writeTrips(next);
      return next.active;
    },
    rename: (id: string, name: string) => writeTrips(renameTrip(tripsStore.read(), id, name)),
    select: (id: string) => writeTrips(selectTrip(tripsStore.read(), id)),
    /** Reis verwijderen; de laatste reis blijft altijd bestaan (die wordt leeggemaakt) */
    remove: (id: string): RemovedTrip | undefined => {
      const r = deleteTrip(tripsStore.read(), id);
      if (!r) return undefined;
      writeTrips(r.list);
      return r.removed;
    },
    /** Verwijderde reis terugzetten op dezelfde plaats ("Ongedaan maken") */
    restore: (r: RemovedTrip) => writeTrips(restoreTrip(tripsStore.read(), r)),
  };
}

export function useTrip() {
  const list = tripsStore.use();
  const stops = activeTrip(list).stops;
  const set = writeTrip;
  return {
    stops,
    has: (slug: string) => stops.some((s) => s.slug === slug),
    toggle: (slug: string) =>
      set(stops.some((s) => s.slug === slug) ? stops.filter((s) => s.slug !== slug) : [...stops, { slug, nights: clampNights(1) }]),
    remove: (slug: string) => set(stops.filter((s) => s.slug !== slug)),
    setNights: (slug: string, nights: number) =>
      set(stops.map((s) => (s.slug === slug ? { ...s, nights: clampNights(nights) } : s))),
    /** Notitie bewaren (nieuw of aangepast); lege tekst haalt hem weg */
    saveNote: (slug: string, note: TripNote) => set(saveNote(stops, slug, note)),
    removeNote: (slug: string, id: string) => set(removeNote(stops, slug, id)),
    /** Plek op een bepaalde plaats in de reis zetten (of daarheen verplaatsen als hij er al in staat) */
    insertAt: (slug: string, at: number, nights = 1) => {
      const rest = stops.filter((s) => s.slug !== slug);
      const existing = stops.find((s) => s.slug === slug);
      const i = Math.max(0, Math.min(rest.length, at));
      set([...rest.slice(0, i), existing ?? { slug, nights: clampNights(nights) }, ...rest.slice(i)]);
    },
    /** Eigen punt toevoegen (achteraan, of op plaats `at`); geeft de sleutel van de nieuwe stop terug */
    addPoint: (point: TripPoint, at = stops.length, nights = 0) => {
      const slug = newPointSlug();
      set(addPoint(stops, point, slug, at, nights));
      return slug;
    },
    reverse: () => set([...stops].reverse()),
    move: (from: number, to: number) => {
      if (to < 0 || to >= stops.length) return;
      const next = [...stops];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      set(next);
    },
    replace: writeTrip,
    clear: () => set([]),
  };
}

// ── Bewaard ─────────────────────────────────────────────────────────────────
// Bewaren ("vind ik leuk") staat los van de route (Mijn reis): besluit Patrick, 1 december 2026. Het hartje bewaart,
// "Aan route toevoegen" zet een plek in de route. Alleen op dit toestel. Nieuwste eerst.
// null = nog nooit geschreven: dan zijn de plekken uit je reizen je bewaarde plekken (wie vóór de splitsing iets met het
// hartje bewaarde, raakt niets kwijt). De eerste wijziging schrijft de lijst vast.

const savedStore = createStore<string[] | null>("vrijstaan:bewaarde-plekken", null, (v): v is string[] | null =>
  v === null || (Array.isArray(v) && v.every((s) => typeof s === "string" && s.length <= 120)),
);

/** Plekken uit alle reizen op dit toestel, zonder eigen punten en zonder dubbelen */
export function savedFromTrips(list: TripList): string[] {
  const out: string[] = [];
  for (const t of list.trips) for (const s of t.stops) if (!s.point && !out.includes(s.slug)) out.push(s.slug);
  return out;
}

const currentSaved = () => savedStore.read() ?? savedFromTrips(tripsStore.read());
const saveSlug = (slug: string) => {
  const now = currentSaved();
  if (!now.includes(slug)) savedStore.write([slug, ...now].slice(0, 500));
};
const unsaveSlug = (slug: string) => {
  savedStore.write(currentSaved().filter((s) => s !== slug));
  listsStore.write(removeEverywhere(listsStore.read(), slug));
};

export function useSaved() {
  const stored = savedStore.use();
  const trips = tripsStore.use();
  const slugs = stored ?? savedFromTrips(trips);
  return {
    slugs,
    has: (slug: string) => slugs.includes(slug),
    save: saveSlug,
    toggle: (slug: string) => (currentSaved().includes(slug) ? unsaveSlug(slug) : saveSlug(slug)),
    /** Niet meer bewaren: ook uit elke eigen lijst */
    remove: unsaveSlug,
  };
}

// ── Eigen lijsten binnen Bewaard (besluit Patrick, 3 december 2026) ──────

const listsStore = createStore<SavedLists>("vrijstaan:bewaard-lijsten", EMPTY_LISTS, (v): v is SavedLists => decodeLists(v) !== undefined, {
  decode: decodeLists,
});

export function useSavedLists() {
  const all = listsStore.use();
  return {
    lists: all.lists,
    /** Nieuwe lijst; met `slug` komt die plek er meteen in (en is dan ook bewaard) */
    create: (name: string, slug?: string): { id: string } | { error: ListError } => {
      const r = createList(listsStore.read(), name, newListId(), slug);
      if ("error" in r) return r;
      listsStore.write(r.next);
      if (slug) saveSlug(slug);
      return { id: r.id };
    },
    rename: (id: string, name: string): { error: ListError } | null => {
      const r = renameList(listsStore.read(), id, name);
      if ("error" in r) return r;
      listsStore.write(r);
      return null;
    },
    remove: (id: string) => listsStore.write(deleteList(listsStore.read(), id)),
    /** Plek in of uit een lijst; erin zetten bewaart hem ook */
    toggle: (id: string, slug: string) => {
      const next = toggleInList(listsStore.read(), id, slug);
      listsStore.write(next);
      if (next.lists.some((l) => l.id === id && l.slugs.includes(slug))) saveSlug(slug);
    },
    has: (id: string, slug: string) => all.lists.some((l) => l.id === id && l.slugs.includes(slug)),
  };
}

// ── Mijn camper (voertuigkluis) ───────────────────────────────────────────

const EMPTY_VEHICLE: Vehicle = {};
const vehicleStore = createStore<Vehicle>("vrijstaan:camper", EMPTY_VEHICLE, (v): v is Vehicle => typeof v === "object" && v !== null && !Array.isArray(v));
export const useVehicle = () => [vehicleStore.use(), (v: Vehicle) => vehicleStore.write(cleanVehicle(v))] as const;
export const readVehicle = () => vehicleStore.read();
export const writeVehicle = (v: Vehicle) => vehicleStore.write(cleanVehicle(v));

// ── Samen plannen (gedeelde reis) ─────────────────────────────────────────

/** `trip`: de reis op dit toestel die je samen plant (sleutel uit Mijn reis); zonder (van vóór versie 4) de eerste */
export type SharedLink = { id: string; name: string; code: string; trip?: string };
const sharedStore = createStore<SharedLink | null>("vrijstaan:samen", null, (v): v is SharedLink | null =>
  v === null || (typeof v === "object" && typeof (v as SharedLink).id === "string" && typeof (v as SharedLink).code === "string"),
);
export const useSharedLink = () => [sharedStore.use(), sharedStore.write] as const;
/** De reis op dit toestel die bij de gedeelde reis hoort: de gekozen reis, of (oude koppeling) de eerste */
export const linkedTripId = (link: SharedLink | null, list: TripList = tripsStore.read()): string | undefined => {
  if (!link) return undefined;
  const id = link.trip ?? accountTripId(list);
  return findTrip(list, id) ? id : undefined;
};
/** Stops van de gekoppelde reis, voor React */
export function useLinkedTrip(link: SharedLink | null) {
  const list = tripsStore.use();
  const id = linkedTripId(link, list);
  return { id, trip: id ? findTrip(list, id) : undefined };
}

// ── Uitgaven onderweg ──────────────────────────────────────────────────────

const EMPTY_EXPENSES: Expense[] = [];
const expenseStore = createStore<Expense[]>("vrijstaan:uitgaven", EMPTY_EXPENSES, (v): v is Expense[] => Array.isArray(v));
export const readExpenses = () => expenseStore.read();
export const writeExpenses = (next: Expense[]) => expenseStore.write(cleanExpenses(next));
export function useExpenses() {
  const list = expenseStore.use();
  const set = (next: Expense[]) => expenseStore.write(cleanExpenses(next));
  return {
    list,
    replace: set,
    add: (e: Expense) => set([e, ...list.filter((x) => x.id !== e.id)].sort((a, b) => b.date.localeCompare(a.date))),
    remove: (id: string) => set(list.filter((x) => x.id !== id)),
  };
}

// ── Reisinstellingen (verbruik, brandstofprijs) ────────────────────────────

export interface TripSettings {
  litersPer100: number;
  fuelPrice: number;
  persons: number;
  touristTax: number;
}

const DEFAULT_SETTINGS: TripSettings = { litersPer100: 11, fuelPrice: 1.85, persons: 2, touristTax: 1.5 };
const settingsStore = createStore<TripSettings>("vrijstaan:reisinstellingen", DEFAULT_SETTINGS, (v): v is TripSettings =>
  typeof v === "object" && v !== null && "litersPer100" in v,
);
export const useTripSettings = () => [settingsStore.use(), settingsStore.write] as const;

/** Vertrekdatum van de reis ("2026-11-06"); leeg = geen datums. Los van de instellingen, zodat oude opslag blijft werken */
const tripDateStore = createStore<string | null>("vrijstaan:reisdatum", null, (v): v is string | null => v === null || typeof v === "string");
export const useTripDate = () => [tripDateStore.use(), tripDateStore.write] as const;

/** Routevoorkeuren: vertrektijd, rijtijd per dag, pauzes, camper meenemen, vermijden (zie route-prefs.ts) */
const routePrefsStore = createStore<RoutePrefs>("vrijstaan:routevoorkeuren", DEFAULT_ROUTE_PREFS, (v): v is RoutePrefs => typeof v === "object" && v !== null, {
  decode: cleanRoutePrefs,
});
export const useRoutePrefs = () => [routePrefsStore.use(), (p: RoutePrefs) => routePrefsStore.write(cleanRoutePrefs(p))] as const;

/**
 * Begin- en eindpunt van de reis. Alleen op dit toestel (niet in je account en niet in een gedeelde link): het kan
 * je huisadres zijn. Naar onze server gaat het alleen afgerond op ±1 km.
 */
const routeEndsStore = createStore<RouteEnds>("vrijstaan:reispunten", EMPTY_ENDS, (v): v is RouteEnds => typeof v === "object" && v !== null, {
  decode: cleanRouteEnds,
});
export const useRouteEnds = () => [routeEndsStore.use(), (e: RouteEnds) => routeEndsStore.write(cleanRouteEnds(e))] as const;

// ── Cookie-toestemming ──────────────────────────────────────────────────────

export interface Consent {
  id: string;
  analytics: boolean;
  version: string;
  at: string;
}

export { CONSENT_VERSION };
const consentStore = createStore<Consent | null>(CONSENT_KEY, null, (v): v is Consent | null =>
  v === null || (typeof v === "object" && typeof (v as Consent).id === "string"),
);
export const useConsent = () => consentStore.use();
export const readConsent = () => consentStore.read();
export const writeConsent = (c: Consent) => consentStore.write(c);

// ── Dataset voor zoeken (één keer per sessie) ──────────────────────────────

/**
 * Header die de service worker (public/sw.js) meegeeft als een antwoord uit zijn cache komt: het moment waarop het
 * van de server kwam. Ontbreekt hij, dan is het antwoord vers.
 */
export const CACHED_AT_HEADER = "x-vrijstaan-opgeslagen";

type Loaded<T> = { data: T; cachedAt: string | null };

let placesPromise: Promise<Loaded<PlaceSummary[]>> | null = null;
let townsPromise: Promise<Loaded<Town[]>> | null = null;
let indexPromise: Promise<Loaded<PlaceRef[]>> | null = null;

const clear = { places: () => (placesPromise = null), towns: () => (townsPromise = null), index: () => (indexPromise = null) };

function once<T>(
  url: string,
  slot: keyof typeof clear,
  decode: (raw: unknown) => T = (raw) => raw as T,
  started?: Promise<Response>,
): Promise<Loaded<T>> {
  const p = (started ?? fetch(url)).then(async (r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const stamp = r.headers.get(CACHED_AT_HEADER);
    const cachedAt = stamp && !Number.isNaN(Date.parse(stamp)) ? new Date(stamp).toISOString() : null;
    return { data: decode(await r.json()), cachedAt };
  });
  p.catch(() => clear[slot]());
  return p;
}

type LoaderState<T> = {
  data: T | null;
  error: boolean;
  /** Kwam de dataset uit de cache van de service worker: wanneer hij van de server kwam (ISO); anders null */
  cachedAt: string | null;
};

/** `enabled` false: (nog) niets ophalen; de pagina vraagt de lijst pas als hij nodig is (R33) */
function useLoader<T>(get: () => Promise<Loaded<T>>, enabled = true) {
  const [state, setState] = useState<LoaderState<T>>({ data: null, error: false, cachedAt: null });
  // Na "Ververs" opnieuw ophalen; de oude lijst blijft staan tot de nieuwe er is
  const version = useSyncExternalStore(subscribeData, () => dataVersion, () => 0);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    get().then(
      ({ data, cachedAt }) => alive && setState({ data, error: false, cachedAt }),
      () => alive && setState({ data: null, error: true, cachedAt: null }),
    );
    return () => {
      alive = false;
    };
  }, [get, enabled, version]);
  return state;
}

/**
 * Het verzoek dat de HTML van zoeken al startte (EARLY_PLACES, zie zoeken/search.tsx), één keer te gebruiken.
 * Mislukt het, dan vraagt de volgende aanroep de lijst gewoon opnieuw.
 */
function takeEarlyPlaces(): Promise<Response> | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as Record<string, Promise<Response> | undefined>;
  const started = w[EARLY_PLACES];
  w[EARLY_PLACES] = undefined;
  return started;
}

// "Ververs" (Zoeken, Dichtbij): de volgende keer de plekkenlijst vers van de server, langs de cache van de service worker
let reloadPlaces = false;
let dataVersion = 0;
const dataListeners = new Set<() => void>();
export function refreshPlaces() {
  placesPromise = null;
  indexPromise = null;
  reloadPlaces = true;
  dataVersion++;
  dataListeners.forEach((l) => l());
}
const subscribeData = (l: () => void) => {
  dataListeners.add(l);
  return () => dataListeners.delete(l);
};

const getPlaces = () => {
  if (placesPromise) return placesPromise;
  const started = reloadPlaces ? fetch("/api/places", { cache: "reload" }) : takeEarlyPlaces();
  reloadPlaces = false;
  return (placesPromise = once<PlaceSummary[]>("/api/places", "places", undefined, started));
};
const getTowns = () => (townsPromise ??= once<Town[]>("/api/towns", "towns"));
// Is de hele lijst al onderweg of binnen (zoeken), dan daaruit; anders de lichte index
const fetchIndex = () => (indexPromise ??= once<PlaceRef[]>("/api/places/suggest", "index", decodePlaceIndex));
const getIndex = () =>
  placesPromise ? placesPromise.then((r): Loaded<PlaceRef[]> => ({ data: r.data, cachedAt: r.cachedAt }), fetchIndex) : fetchIndex();

/** De hele plekkenlijst (±1,3 MB, ±200 KB gecomprimeerd); alleen waar kaart, filters of reis hem echt nodig hebben */
export const usePlaces = (enabled = true) => useLoader(getPlaces, enabled);

const NO_PLACES: PlaceSummary[] = [];

type BySlugState = {
  /** Alles wat dit bezoek al binnenkwam, per sleutel; groeit alleen (weghalen en Ongedaan maken vragen niets opnieuw) */
  bySlug: Map<string, PlaceSummary>;
  /** Sleutels die al met succes gevraagd zijn (ook als de plek niet meer bestaat) */
  asked: Set<string>;
  cachedAt: string | null;
  /** De aanvraag (sleutel) die het laatst mislukte */
  failed: string | null;
};

/**
 * Alleen deze plekken (`/api/places?slugs=`, sleutel uit `slugsKey`), niet de hele lijst. `key` "" geeft meteen een
 * lege lijst, `null` haalt niets op (te veel voor één aanvraag: gebruik dan `usePlaces`). Er wordt alleen gevraagd wat
 * nog niet binnen is; wat binnen is blijft staan, dus een weggehaalde stop terugzetten toont hem meteen. Via de service
 * worker, dus met `cachedAt` en zonder bereik de bewaarde versie. Startte de HTML van Mijn reis het verzoek al
 * (TRIP_PLACES_SCRIPT), dan dat.
 */
export function usePlacesBySlug(key: string | null): LoaderState<PlaceSummary[]> {
  const [state, setState] = useState<BySlugState>({ bySlug: new Map(), asked: new Set(), cachedAt: null, failed: null });
  const missing = key ? slugsKey(key.split(",").filter((s) => !state.asked.has(s))) : "";
  useEffect(() => {
    if (!missing) return;
    let alive = true;
    (takeEarlyTripPlaces(missing) ?? fetch(`/api/places?slugs=${encodeURIComponent(missing)}`))
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const stamp = r.headers.get(CACHED_AT_HEADER);
        const cachedAt = stamp && !Number.isNaN(Date.parse(stamp)) ? new Date(stamp).toISOString() : null;
        return { data: (await r.json()) as PlaceSummary[], cachedAt };
      })
      .then(
        ({ data, cachedAt }) =>
          alive &&
          setState((s) => ({
            bySlug: new Map([...s.bySlug, ...data.map((p) => [p.slug, p] as const)]),
            asked: new Set([...s.asked, ...missing.split(",")]),
            // De oudste datum telt: kwam een deel uit de bewaarde versie, dan is de lijst zo oud
            cachedAt: [s.cachedAt, cachedAt].filter((d): d is string => !!d).sort()[0] ?? null,
            failed: null,
          })),
        () => alive && setState((s) => ({ ...s, failed: missing })),
      );
    return () => {
      alive = false;
    };
  }, [missing]);
  const list = useMemo(() => [...state.bySlug.values()], [state.bySlug]);
  if (key === "") return { data: NO_PLACES, error: false, cachedAt: null };
  if (key === null) return { data: null, error: false, cachedAt: null };
  // Nog niets binnen: laden (of de fout, dan de kopie op dit toestel)
  return { data: state.asked.size ? list : null, error: !!missing && state.failed === missing, cachedAt: state.cachedAt };
}
export const useTowns = (enabled = true) => useLoader(getTowns, enabled);
/** Naam, plaats en ligging van alle plekken, voor suggesties in het zoekvak (lib/place-index.ts) */
export const usePlaceIndex = (enabled = true) => useLoader(getIndex, enabled);

// ── Reisplekken lokaal bewaren, zodat Mijn reis ook zonder bereik werkt ──────

const TRIP_PLACES = "vrijstaan:reis-plekken";
// Past de kopie niet in de opslag, dan in elk geval voor dit bezoek
let tripPlacesMemory: TripPlacesCopy | null = null;

/** Kopie van de reisplekken bewaren, met de datum waarop de gegevens van de server kwamen (`savedAt`, ISO) */
export function rememberTripPlaces(places: PlaceSummary[], slugs: string[], savedAt: string = new Date().toISOString()) {
  const copy = encodeTripPlaces(places, slugs, savedAt);
  tripPlacesMemory = { places: copy.places, savedAt };
  try {
    localStorage.setItem(TRIP_PLACES, JSON.stringify(copy));
    tripPlacesMemory = null;
  } catch {
    /* opslag vol of geblokkeerd: dan alleen tijdens dit bezoek */
  }
}

/** De bewaarde kopie met de datum van de gegevens (null bij een kopie van vóór november 2026) */
export function readTripPlacesCopy(): TripPlacesCopy {
  if (tripPlacesMemory) return tripPlacesMemory;
  try {
    return decodeTripPlaces(JSON.parse(localStorage.getItem(TRIP_PLACES) ?? "[]"));
  } catch {
    return { places: [], savedAt: null };
  }
}

// ── Welkom (onboarding) ─────────────────────────────────────────────────────

/** Verhoog de versie alleen als de uitleg echt anders wordt; dan ziet iedereen hem één keer opnieuw */
export const WELCOME_VERSION = "2026-11";
const welcomeStore = createStore<string | null>(WELCOME_KEY, null, (v): v is string | null => v === null || typeof v === "string");
// Ook in het geheugen: werkt de opslag niet (geblokkeerd), dan geldt "gezien" in elk geval voor dit bezoek
let welcomeDone = false;
export const readWelcome = () => (welcomeDone ? WELCOME_VERSION : welcomeStore.read());
export const markWelcomeSeen = () => {
  welcomeDone = true;
  welcomeStore.write(WELCOME_VERSION);
};
/** true zolang de welkomstuitleg nog moet komen of open staat; de cookiebalk wacht daarop */
export function useWelcomeSeen(): boolean {
  return welcomeStore.use() !== null || welcomeDone;
}

// ── Plekpuls (één vraag na een bezoek) ─────────────────────────────────────

export type PulseAnswer = "ja" | "nee" | "weet-niet";
export type PulseRecord = { answer: PulseAnswer; at: string };
const EMPTY_PULSE: Record<string, PulseRecord> = {};
const pulseStore = createStore<Record<string, PulseRecord>>("vrijstaan:plekpuls", EMPTY_PULSE, (v): v is Record<string, PulseRecord> =>
  typeof v === "object" && v !== null && !Array.isArray(v),
);
/** Antwoorden blijven op dit toestel tot de koppeling met de bronnenlaag er is (README 2.0, concept A) */
export function usePulse() {
  const answers = pulseStore.use();
  return {
    answers,
    answer: (key: string, answer: PulseAnswer) => pulseStore.write({ ...answers, [key]: { answer, at: new Date().toISOString() } }),
  };
}

// ── Eerder gezocht en bekeken (alleen op dit toestel, UX-audit Z1) ──────────

const EMPTY_SEARCHES: RecentSearch[] = [];
const EMPTY_VIEWED: RecentPlace[] = [];
const searchesStore = createStore<RecentSearch[]>("vrijstaan:gezocht", EMPTY_SEARCHES, (v): v is RecentSearch[] => decodeRecentSearches(v) !== undefined, {
  decode: decodeRecentSearches,
});
const viewedStore = createStore<RecentPlace[]>("vrijstaan:bekeken", EMPTY_VIEWED, (v): v is RecentPlace[] => decodeRecentPlaces(v) !== undefined, {
  decode: decodeRecentPlaces,
});

export function useRecent() {
  const searches = searchesStore.use();
  const places = viewedStore.use();
  return {
    searches,
    places,
    removeSearch: (href: string) => searchesStore.write(searchesStore.read().filter((s) => s.href !== href)),
    clear: () => {
      searchesStore.write([]);
      viewedStore.write([]);
    },
  };
}

export function rememberSearch(label: string, href: string) {
  if (!label.trim()) return;
  searchesStore.write(addRecent(searchesStore.read(), { label, href, at: new Date().toISOString() }, (a, b) => a.href === b.href || a.label === b.label));
}

export function rememberViewed(p: { slug: string; name: string; town: string }) {
  viewedStore.write(addRecent(viewedStore.read(), { ...p, at: new Date().toISOString() }, (a, b) => a.slug === b.slug));
}
