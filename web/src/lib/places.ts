import { cacheLife, cacheTag } from "next/cache";
import snapshot from "@/data/snapshot.json";
import { OFFLINE_BUILD, SUPABASE_ANON_KEY, SUPABASE_URL } from "./env";
import { distanceKm } from "./geo";
import { departureKind, inDepartureGroup, isOpenOn, type DepartureFacts } from "./search";
import { PRERENDER_LIMIT, rankForPrerender } from "./prerender";
import { inBbox, type Bbox } from "./bbox";
import { nearestIds } from "./nearby-rings";
import { cleanDescription } from "./description";
import { rankPhotos } from "./photos";
import { fetchAllPages } from "./paging";
import { fetchWithRetry, SNAPSHOT_LIFE, SupabaseError, withFallbackRow, withFallbackSource, type Sourced } from "./fallback";
import { isFromPriceNote } from "./price-check";
import { isFresh, type GoogleRating } from "./google-rating";
import { assessGoogle } from "./google-quality";
import type { Photo, Place, PlaceSummary, Review, Town } from "./types";

// ── Supabase REST ───────────────────────────────────────────────────────────

const PLACE_COLUMNS =
  "id,slug,name,kind,lat,lng,street,postcode,town,province,description,description_source,price_eur,price_note," +
  "tourist_tax_included,power,water,dump_station,toilet,shower,wifi,dogs,capacity,max_length_m,surface,open_all_year," +
  "season,reservation,max_stay_nights,website,image_url,image_credit,photos,rating_avg,rating_count," +
  "completeness,verified_at,updated_at,departure,checkout_until,checkin_from,access_hours,access_24h,times_note,price_extras," +
  "departure_check,departure_checked_at,departure_checked_by,checkin_until,reservation_rule,max_height_m,max_weight_t,payment";

/** Kolommen voor kaarten, zoeken en de kaart: geen foto-lijsten of beschrijvingen */
const SUMMARY_COLUMNS =
  "id,slug,name,kind,lat,lng,town,province,price_eur,price_note,tourist_tax_included,power,water,dump_station,toilet," +
  "shower,wifi,dogs,capacity,max_length_m,open_all_year,season,image_url,image_credit,rating_avg,rating_count," +
  "completeness,departure,checkout_until,price_extras,departure_check,checkin_from,checkin_until,access_24h,access_hours";

/**
 * Telefoon en e-mail van één plek (R75). Die kolommen zijn niet meer leesbaar voor anon; deze functie geeft ze per plek
 * en alleen voor gepubliceerde plekken. Bij een storing valt getPlace terug op de snapshot, zoals voor de rest.
 */
async function fetchContact(slug: string): Promise<{ phone?: string; email?: string }> {
  const res = await fetchWithRetry(`${SUPABASE_URL}/rest/v1/rpc/place_contact`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_slug: slug }),
  });
  if (!res.ok) throw new SupabaseError(res.status, await res.text());
  const [row] = (await res.json()) as { phone: string | null; email: string | null }[];
  return { ...(row?.phone ? { phone: row.phone } : {}), ...(row?.email ? { email: row.email } : {}) };
}

/**
 * PostgREST-verzoek met de site-sleutel. Zonder eigen `limit` in het pad: alle rijen in pagina's van 1.000 (`all`), of
 * alleen de eerste pagina. `parallel`: zoveel pagina's tegelijk (zie lib/paging.ts); alleen voor lijsten waarvan je
 * weet dat ze meer dan 1.000 rijen hebben, anders kost het lege verzoeken.
 */
async function rest<T>(path: string, { all = true, parallel = 1 } = {}): Promise<T[]> {
  const sep = path.includes("?") ? "&" : "?";
  // Een eigen limit in het pad: één verzoek, geen paginering
  const own = /[?&]limit=/.test(path);
  const page = async (offset: number) => {
    const res = await fetchWithRetry(`${SUPABASE_URL}/rest/v1/${path}${own ? "" : `${sep}limit=1000&offset=${offset}`}`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    });
    if (!res.ok) throw new SupabaseError(res.status, await res.text());
    return (await res.json()) as T[];
  };
  if (own || !all) return page(0);
  return fetchAllPages(page, 1000, parallel);
}

const camel = (s: string) => s.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());

function toCamel<T>(row: Record<string, unknown>): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) if (v !== null) out[camel(k)] = typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v) && /(eur|avg|_m|_t)$/.test(k) ? Number(v) : v;
  return out as T;
}

export interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  position: number;
}

type Snapshot = { places: Place[]; towns: Town[]; faq: FaqItem[]; reviews: (Review & { placeId: string })[] };
const SNAP = snapshot as unknown as Snapshot;

/** Live, of bij een storing (5xx, 408, 425, 429, geen verbinding) de snapshot; zie lib/fallback.ts */
function withFallback<T>(live: () => Promise<T>, offline: () => T): Promise<Sourced<T>> {
  return withFallbackSource(live, offline, OFFLINE_BUILD);
}

/**
 * "plekken": eigen cacheprofiel voor plekgegevens (next.config.ts, R36). Vijf minuten vers, daarna op de achtergrond
 * verversen; wijzigingen in beheer zijn er meteen via revalidateTag (/api/admin/revalidate, CACHE_TAGS hieronder).
 */
type Profile = "plekken" | "minutes" | "hours" | "days";

/** Tags die beheer na een wijziging ververst (api/admin/revalidate) */
export const CACHE_TAGS = ["places", "reviews", "faq", "settings"] as const;

/**
 * Cacheduur: de gewone voor live gegevens, een korte voor de snapshot bij een storing (DATA-11), zodat oude prijzen
 * en vertrektijden niet uren of dagen in de cache blijven. De offline build gebruikt de snapshot bewust: gewone duur.
 * Precies één cacheLife-aanroep per keer, binnen de "use cache"-functie die dit aanroept.
 */
function setLife(r: Sourced<unknown>, normal: Profile) {
  if (r.fromSnapshot && !OFFLINE_BUILD) cacheLife({ ...SNAPSHOT_LIFE });
  else if (normal === "hours") cacheLife("hours");
  else if (normal === "days") cacheLife("days");
  else if (normal === "plekken") cacheLife("plekken");
  else cacheLife("minutes");
}

// ── Plekken ─────────────────────────────────────────────────────────────────


/**
 * Foto's die we mogen tonen: Wikimedia Commons (met naamsvermelding), uploads in onze eigen opslag (bezoekers en
 * eigenaren, met licentie via de voorwaarden) en foto's waarvoor de eigenaar toestemming gaf. Foto's van de website
 * van de plek staan standaard aan (besluit eigenaar, met bronvermelding en verwijdering op verzoek); uit te zetten in beheer.
 */
function photoAllowed(url: string, permission: boolean | undefined, websitePhotos: boolean) {
  if (websitePhotos || permission) return true;
  return /^https:\/\/(commons|upload)\.wikimedia\.org\//.test(url) || url.startsWith(`${SUPABASE_URL}/storage/`);
}

/** Bronvermelding voor een foto zonder credit: "website camping-x.nl" */
function sourceCredit(url: string): string | undefined {
  if (/^https:\/\/(commons|upload)\.wikimedia\.org\//.test(url) || url.startsWith(`${SUPABASE_URL}/storage/`)) return undefined;
  try {
    return `website ${new URL(url).hostname.replace(/^www\./, "")}`;
  } catch {
    return undefined;
  }
}

/** Sommige sites geven foto-URL's met HTML-entiteiten (https&#x3A;&#x2F;…) */
const decodeEntities = (s: string) =>
  s.replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d: string) => String.fromCharCode(Number(d))).replace(/&amp;/g, "&");

/**
 * Foto-adres opschonen: HTML-entiteiten en dubbel geplakte adressen ("https://site.nl/https://cdn…/foto.jpg",
 * ontstaan doordat de site zelf een volledig adres als relatief pad gebruikt).
 */
function cleanUrl(u: string): string {
  const s = decodeEntities(u);
  const last = s.lastIndexOf("http");
  return last > 0 && /^https?:\/\//.test(s.slice(last)) ? s.slice(last) : s;
}

/** Bestandsnamen die geen foto van de plek zijn: logo's, knoppen, iconen, keurmerken */
const NOT_A_PHOTO = /(logo|icon|favicon|\/fav\.|button|knop|reserv|placeholder|sprite|badge|keurmerk|payment|ideal|zoover|acsi|anwb-|flag)[^/]*$/i;

function normalize(p: Place, websitePhotos = false): Place {
  const image = p.imageUrl ? cleanUrl(p.imageUrl) : undefined;
  const allowed = (ph: Photo) => /^https:\/\//.test(ph.url) && !NOT_A_PHOTO.test(ph.url) && photoAllowed(ph.url, ph.permission, websitePhotos);
  // Hoofdfoto en galerij samen sorteren: een echte foto van de plek vooraan, keurmerken en miniaturen eruit
  const candidates: Photo[] = (p.photos ?? []).map((ph) => ({ ...ph, url: cleanUrl(ph.url) }));
  if (image && !candidates.some((ph) => ph.url === image)) candidates.unshift({ url: image, credit: p.imageCredit });
  const photos = rankPhotos(candidates.filter(allowed)).map((ph) => ({ ...ph, credit: ph.credit?.replace(/^www\./, "") ?? sourceCredit(ph.url) }));
  // Kaarten en zoeken halen geen fotolijst op: dan alleen de hoofdfoto, als die de toets doorstaat
  const cover = photos[0];
  return {
    ...p,
    description: cleanDescription(p.description),
    // Alleen gewone weblinks: OSM en websites zijn door iedereen te bewerken (geen javascript:- of data:-links)
    website: p.website && /^https?:\/\//i.test(p.website) ? p.website : undefined,
    photos,
    imageUrl: cover?.url,
    imageCredit: cover?.credit,
    // "vanaf € x": de laagste genoemde prijs, er zijn duurdere tarieven
    // Alleen de vaste notitie van de scraper ("vanaf € 5,00 per nacht; hoogste …"), geen vrije tekst ("Vanaf 2 nachten")
    priceFrom: p.priceEur !== undefined && p.priceEur > 0 && isFromPriceNote(p.priceNote) ? true : undefined,
  };
}

const SUMMARY_KEYS: (keyof PlaceSummary)[] = [
  "id", "slug", "name", "kind", "lat", "lng", "town", "province", "priceEur", "power", "water", "dumpStation",
  "toilet", "shower", "wifi", "dogs", "capacity", "maxLengthM", "openAllYear", "season", "imageUrl", "ratingAvg",
  "ratingCount", "completeness", "priceFrom", "touristTaxIncluded", "departure", "checkoutUntil", "departureCheck", "priceExtras", "imageCredit",
  "checkinFrom", "checkinUntil", "access24h", "accessHours",
];

export function toSummary(p: Place): PlaceSummary {
  const out: Record<string, unknown> = {};
  for (const k of SUMMARY_KEYS) if (p[k] !== undefined) out[k] = p[k];
  return out as PlaceSummary;
}

/**
 * Alle plekken als lichte samenvatting, met de bron (live of snapshot). Haalt alleen de kolommen voor kaarten op,
 * zodat pagina's die dit gebruiken (start, zoeken, provincies) geen megabytes aan foto-lijsten en teksten in hun
 * cache meenemen.
 */
export async function getSummariesSourced(): Promise<Sourced<PlaceSummary[]>> {
  "use cache";
  cacheTag("places");
  const { website_photos } = await getSettings();
  const r = await withFallback(
    async () =>
      // ±2.500 gepubliceerde plekken: drie pagina's tegelijk (op Vercel elke dynamische zoekpagina opnieuw, taak 8)
      (await rest<Record<string, unknown>>(`places?select=${SUMMARY_COLUMNS}&status=eq.published&order=slug`, { parallel: 3 })).map((r) =>
        toSummary(normalize(toCamel<Place>(r), website_photos)),
      ),
    () => SNAP.places.map((p) => toSummary(normalize(p, website_photos))),
  );
  setLife(r, "plekken");
  return r;
}

/** Alle plekken als lichte samenvatting (zie getSummariesSourced) */
export async function getSummaries(): Promise<PlaceSummary[]> {
  return (await getSummariesSourced()).value;
}

/** Nieuwe slug van een plek die is samengevoegd met een andere; undefined als er niets is samengevoegd */
export async function getRedirect(slug: string): Promise<string | undefined> {
  "use cache";
  cacheLife("minutes");
  cacheTag("places", `plek-${slug}`);
  if (OFFLINE_BUILD || !/^[a-z0-9-]{1,120}$/.test(slug)) return undefined;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/place_redirect`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_slug: slug }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return undefined;
    const target = (await res.json()) as string | null;
    return target && target !== slug ? target : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Aantal bezoekers met een account dat de huidige vertrekregel van de plek heeft doorgegeven (RPC `departure_visitors`).
 * Bij een storing of offline 0: dan staat er geen regel, nooit een gok.
 */
export async function getDepartureVisitors(placeId: string): Promise<number> {
  "use cache";
  cacheLife("minutes");
  cacheTag("places", `bezoekers-${placeId}`);
  if (OFFLINE_BUILD) return 0;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/departure_visitors`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_place_id: placeId }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return 0;
    const n = (await res.json()) as number | null;
    return typeof n === "number" && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

/**
 * Plekken binnen een (op het raster afgeronde) bounding box, via PostGIS (`places_in_bbox`, GIST-index).
 * Gecachet per bbox: bezoekers die hetzelfde gebied bekijken delen één database-aanvraag.
 */
export async function getSummariesInBbox(bbox: Bbox): Promise<PlaceSummary[]> {
  "use cache";
  cacheTag("places");
  const [w, s, e, n] = bbox;
  const { website_photos } = await getSettings();
  const r = await withFallback(
    async () =>
      (
        await rest<Record<string, unknown>>(
          `rpc/places_in_bbox?min_lng=${w}&min_lat=${s}&max_lng=${e}&max_lat=${n}&select=${SUMMARY_COLUMNS}`,
        )
      ).map((r) => toSummary(normalize(toCamel<Place>(r), website_photos))),
    () => SNAP.places.filter((p) => inBbox(p, bbox)).map((p) => toSummary(normalize(p, website_photos))),
  );
  setLife(r, "plekken");
  return r.value;
}

/**
 * Eén plek. Bewust een eigen query en geen filter op de hele lijst: elke plekpagina bewaart de cache die hij
 * leest, en met 1.300 pagina's maal de hele dataset liep de build vast ("Invalid string length").
 */
export async function getPlace(slug: string): Promise<Place | undefined> {
  "use cache";
  cacheTag("places", `plek-${slug}`);
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) {
    cacheLife("minutes");
    return undefined;
  }
  const { website_photos } = await getSettings();
  // Bij een storing en een plek die niet in de snapshot staat: een fout, geen 404 (backlog 81, lib/fallback.ts)
  const r = await withFallbackRow(
    async () => {
      const [row] = await rest<Record<string, unknown>>(
        `places?select=${PLACE_COLUMNS}&status=eq.published&slug=eq.${encodeURIComponent(slug)}`,
        { all: false },
      );
      return row ? normalize({ ...toCamel<Place>(row), ...(await fetchContact(slug)) }, website_photos) : undefined;
    },
    () => {
      const p = SNAP.places.find((x) => x.slug === slug);
      return p ? normalize(p, website_photos) : undefined;
    },
    `plek ${slug}`,
    OFFLINE_BUILD,
  );
  setLife(r, "plekken");
  return r.value;
}

export async function getTopPlaceSlugs(limit = PRERENDER_LIMIT): Promise<string[]> {
  return rankForPrerender(await getSummaries(), limit).map((p) => p.slug);
}

/**
 * Plekken in de buurt (binnen ±55 km). Eerst alleen id en ligging in een klein vak, alleen bij te weinig plekken het
 * grote vak; daarna alleen de gekozen plekken volledig (lib/nearby-rings.ts). Vroeger kwamen hier gemiddeld 506 volledige
 * rijen binnen (±99 kB) voor zes kaarten: driekwart van het Supabase-dataverkeer (backlog 98).
 */
export async function getNearby(place: Pick<Place, "id" | "lat" | "lng">, limit = 6) {
  "use cache";
  cacheTag("places");
  const { website_photos } = await getSettings();
  const r = await withFallback(
    async () => {
      const ids = await nearestIds({ id: place.id, lat: place.lat, lng: place.lng }, limit, async (box) =>
        (await rest<{ id: string; lat: number | string; lng: number | string }>(`places?select=id,lat,lng&status=eq.published&${box}`, { all: false })).map(
          (row) => ({ id: row.id, lat: Number(row.lat), lng: Number(row.lng) }),
        ),
      );
      if (!ids.length) return [];
      return (
        await rest<Record<string, unknown>>(`places?select=${SUMMARY_COLUMNS}&status=eq.published&id=in.(${ids.map((x) => x.id).join(",")})`, {
          all: false,
        })
      ).map((r) => toSummary(normalize(toCamel<Place>(r), website_photos)));
    },
    () => SNAP.places.map((p) => toSummary(normalize(p, website_photos))),
  );
  setLife(r, "plekken");
  return r.value
    .filter((p) => p.id !== place.id)
    .map((p) => ({ place: p, km: distanceKm(place, p) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, limit);
}

/** Voor de sitemap: alleen adres en datum */
/** Slug, controledatum en vertrekregel: de sitemap laat grijze plekken (vertrekregel onbekend) weg (dataplan §7) */
export type SlugEntry = { slug: string; verifiedAt?: string } & DepartureFacts;

export async function getSlugs(): Promise<SlugEntry[]> {
  "use cache";
  cacheTag("places");
  const r = await withFallback(
    async () =>
      (
        await rest<Record<string, unknown>>(
          "places?select=slug,verified_at,departure,checkout_until,departure_check&status=eq.published&order=slug",
        )
      ).map((r) => toCamel<SlugEntry>(r)),
    () =>
      SNAP.places.map((p) => ({
        slug: p.slug,
        verifiedAt: p.verifiedAt,
        departure: p.departure,
        checkoutUntil: p.checkoutUntil,
        departureCheck: p.departureCheck,
      })),
  );
  setLife(r, "hours");
  return r.value;
}

/** Datum van de laatst gecontroleerde plek, voor "Laatste update" bovenaan lijstpagina's */
export async function getLastUpdate(): Promise<string | undefined> {
  "use cache";
  cacheTag("places");
  const r = await withFallback(
    async () =>
      (
        await rest<{ verified_at?: string }>("places?select=verified_at&status=eq.published&verified_at=not.is.null&order=verified_at.desc&limit=1", {
          all: false,
        })
      )[0]?.verified_at,
    () => SNAP.places.reduce<string | undefined>((m, p) => (p.verifiedAt && (!m || p.verifiedAt > m) ? p.verifiedAt : m), undefined),
  );
  setLife(r, "plekken");
  return r.value;
}

export async function getReviews(placeId: string): Promise<Review[]> {
  "use cache";
  cacheTag("reviews", `reviews-${placeId}`);
  const r = await withFallback(
    async () =>
      (
        await rest<Record<string, unknown>>(
          `reviews?select=id,author_name,rating,score_location,score_quiet,score_facilities,score_value,title,body,vehicle,visited_month,created_at&place_id=eq.${placeId}&status=eq.approved&order=created_at.desc`,
        )
      ).map((r) => toCamel<Review>(r)),
    () => SNAP.reviews.filter((r) => r.placeId === placeId),
  );
  setLife(r, "plekken");
  return r.value;
}

/**
 * Google-cijfer uit `place_google` (gevuld door scripts/google-ratings.mjs, README 141). Alleen als de check jonger is dan
 * 30 dagen, Google echt een cijfer gaf en lib/google-quality.ts het betrouwbaar genoeg vindt (kampeerplek, genoeg en recente reviews). Een storing of een ontbrekende tabel geeft gewoon geen cijfer, nooit een foutpagina.
 */
export async function getGoogleRating(placeId: string): Promise<(GoogleRating & { note?: string }) | undefined> {
  "use cache";
  cacheTag("places", `google-${placeId}`);
  cacheLife("hours");
  if (OFFLINE_BUILD) return undefined;
  try {
    const row = (
      await rest<{
        google_place_id?: string; rating?: string | number; rating_count?: number; checked_at?: string;
        primary_type?: string; types?: string[]; reviews_sampled?: number; reviews_recent?: number; newest_review_at?: string;
      }>(
        `place_google?select=google_place_id,rating,rating_count,checked_at,primary_type,types,reviews_sampled,reviews_recent,newest_review_at&place_id=eq.${placeId}`,
        { all: false },
      )
    )[0];
    if (!row?.google_place_id || row.rating == null || !row.rating_count || !isFresh(row.checked_at)) return undefined;
    // Alleen tonen als het cijfer echt over een kampeerplek gaat en niet alleen uit oude reviews bestaat (lib/google-quality.ts)
    const verdict = assessGoogle({
      rating: Number(row.rating), count: row.rating_count, primaryType: row.primary_type, types: row.types,
      reviewsSampled: row.reviews_sampled, reviewsRecent: row.reviews_recent, newestReviewAt: row.newest_review_at,
    });
    if (!verdict.show) return undefined;
    return { rating: Number(row.rating), count: row.rating_count, placeId: row.google_place_id, note: verdict.note };
  } catch (err) {
    console.error("[vrijstaan] Google-cijfer niet gelezen:", (err as Error).message);
    return undefined;
  }
}

export async function getTowns(): Promise<Town[]> {
  "use cache";
  const r = await withFallback(() => rest<Town>("nl_towns?select=name,province,lat,lng&order=name"), () => SNAP.towns);
  setLife(r, "days");
  return r.value;
}

// ── FAQ en statistieken ─────────────────────────────────────────────────────

export async function getFaq(): Promise<FaqItem[]> {
  "use cache";
  cacheTag("faq");
  const r = await withFallback(
    () => rest<FaqItem>("faq?select=id,category,question,answer,position&published=eq.true&order=category,position"),
    () => SNAP.faq,
  );
  setLife(r, "hours");
  return r.value;
}

export async function getStats() {
  "use cache";
  cacheTag("places");
  const [sourced, updatedAt] = await Promise.all([getSummariesSourced(), getLastUpdate()]);
  setLife(sourced, "plekken");
  const places = sourced.value;
  const byProvince: Record<string, number> = {};
  for (const p of places) byProvince[p.province] = (byProvince[p.province] ?? 0) + 1;
  return {
    total: places.length,
    free: places.filter((p) => p.priceEur === 0).length,
    openNow: places.filter((p) => isOpenOn(p) === true).length,
    power: places.filter((p) => p.power).length,
    dump: places.filter((p) => p.dumpStation).length,
    dogs: places.filter((p) => p.dogs).length,
    freeDeparture: places.filter((p) => departureKind(p) === "vrij").length,
    lateCheckout: places.filter((p) => departureKind(p) === "uitslapers").length,
    roomyCheckout: places.filter((p) => departureKind(p) === "ruim").length,
    unknownDeparture: places.filter((p) => departureKind(p) === "onbekend").length,
    otherDeparture: places.filter((p) => inDepartureGroup(p, "overig")).length,
    withPhoto: places.filter((p) => p.imageUrl).length,
    updatedAt,
    byProvince,
    /** De cijfers komen uit de snapshot (storing of offline build): misschien niet actueel */
    fromSnapshot: sourced.fromSnapshot,
  };
}

// ── Instellingen uit de beheeromgeving ─────────────────────────────────────

export type SiteSettings = {
  contact: { email: string; response_days: number };
  announcement: { text: string; enabled: boolean };
  /** Foto's van de websites van plekken tonen (standaard aan, met bronvermelding) */
  website_photos: boolean;
};
const DEFAULT_SETTINGS: SiteSettings = {
  contact: { email: "hallo@vrijstaan.nl", response_days: 2 },
  announcement: { text: "", enabled: false },
  website_photos: true,
};
/**
 * Bij een storing weten we niet of beheer de websitefoto's heeft uitgezet: dan de veilige kant, geen websitefoto's
 * (TS-12). Foto's van Wikimedia, onze eigen opslag en met toestemming blijven staan. De offline build gebruikt de
 * snapshot bewust en houdt de gewone instellingen.
 */
const FALLBACK_SETTINGS: SiteSettings = { ...DEFAULT_SETTINGS, website_photos: false };

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag("settings");
  const r = await withFallback(async () => {
    const rows = await rest<{ key: string; value: unknown }>("site_settings?select=key,value");
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    return { ...DEFAULT_SETTINGS, ...map } as SiteSettings;
  }, () => (OFFLINE_BUILD ? DEFAULT_SETTINGS : FALLBACK_SETTINGS));
  setLife(r, "plekken");
  return r.value;
}
