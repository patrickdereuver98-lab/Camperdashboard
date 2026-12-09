/**
 * Een paar plekken ophalen in plaats van de hele lijst (`/api/places?slugs=a,b,c`). Bewaard en Mijn reis hebben alleen
 * hun eigen plekken nodig; de hele lijst is ±300 kB en hield op 4G de route ±2,5 s op (lab-meting 9 december 2026).
 */

/** Zoveel plekken geeft `/api/places?slugs=` hoogstens terug; meer vragen kan niet in één keer */
export const MAX_SLUGS = 200;

const SLUG = /^[a-z0-9-]{1,120}$/;

/** Geldige sleutels uit een aanvraag, zonder dubbele, hoogstens MAX_SLUGS (de API-route gebruikt dit) */
export function parseSlugs(param: string): Set<string> {
  return new Set(param.split(",").filter((s) => SLUG.test(s)).slice(0, MAX_SLUGS));
}

/**
 * De sleutels voor één aanvraag: gesorteerd en zonder dubbele, zodat dezelfde set plekken hetzelfde adres krijgt
 * (één cache in de service worker en de CDN). `null` als het er meer zijn dan de API in één keer geeft: dan is de hele
 * lijst nodig. Een lege lijst geeft "" (niets op te halen).
 */
export function slugsKey(slugs: Iterable<string>): string | null {
  const unique = [...new Set([...slugs].filter((s) => SLUG.test(s)))].sort();
  return unique.length > MAX_SLUGS ? null : unique.join(",");
}

/** Plek op `window` voor het verzoek dat de HTML van Mijn reis al startte ({ key, res }), zie TRIP_PLACES_SCRIPT */
export const EARLY_TRIP_PLACES = "__vrijstaanReisPlekken";

/**
 * Klein script in de HTML van Mijn reis: leest je reizen uit de opslag (elke versie: een lijst, `{ stops }` of
 * `{ trips }`) en een gedeelde reis uit `?r=`, maakt dezelfde sleutel als `slugsKey` en haalt die plekken al op terwijl
 * de code nog laadt. Zo staat de lijst er direct na de hydratatie in plaats van een rondgang later (taak 7).
 * `usePlacesBySlug` neemt het verzoek alleen over als de sleutel precies gelijk is; anders vraagt hij zelf. Geen
 * reis of meer dan MAX_SLUGS plekken: niets doen. Eigen punten (`point`) hebben geen plek op de server.
 */
export const TRIP_PLACES_SCRIPT =
  `try{var s=[],a=function(l){if(Array.isArray(l))for(var i=0;i<l.length;i++){var x=l[i];if(x&&typeof x.slug=="string"&&!x.point)s.push(x.slug)}},` +
  `v=JSON.parse(localStorage.getItem("vrijstaan:reis")||"null");` +
  `if(Array.isArray(v))a(v);else if(v&&Array.isArray(v.trips)){for(var j=0;j<v.trips.length;j++)a(v.trips[j]&&v.trips[j].stops)}else if(v)a(v.stops);` +
  `var r=new URLSearchParams(location.search).get("r");if(r)r.split(",").forEach(function(p){s.push(p.split(".")[0])});` +
  `var u={};s=s.filter(function(x){return /^[a-z0-9-]{1,120}$/.test(x)&&!u[x]&&(u[x]=1)}).sort();` +
  `if(s.length&&s.length<=${MAX_SLUGS}){var k=s.join(",");window.${EARLY_TRIP_PLACES}={key:k,res:fetch("/api/places?slugs="+encodeURIComponent(k))};` +
  `window.${EARLY_TRIP_PLACES}.res.catch(function(){})}}catch(e){}`;

/** Het verzoek uit TRIP_PLACES_SCRIPT, één keer te gebruiken en alleen voor precies deze sleutel */
export function takeEarlyTripPlaces(key: string): Promise<Response> | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as Record<string, { key: string; res: Promise<Response> } | undefined>;
  const early = w[EARLY_TRIP_PLACES];
  // Pas verbruiken bij precies deze sleutel: een tussenstand bij het renderen gooit het verzoek niet weg
  if (early?.key !== key) return undefined;
  w[EARLY_TRIP_PLACES] = undefined;
  return early.res;
}
