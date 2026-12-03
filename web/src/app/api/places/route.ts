import { bboxKey, parseBbox, snapBbox } from "@/lib/bbox";
import { getSummaries, getSummariesInBbox } from "@/lib/places";
import { forBrowser } from "@/lib/place-index";

const CACHE = { "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=86400" };

/**
 * Lichte dataset voor zoeken, kaart en reisplanner in de browser (zonder fotocredits: die toont alleen de server).
 * `?bbox=west,zuid,oost,noord` geeft alleen de plekken in dat gebied (PostGIS); de bbox wordt op een raster
 * afgerond, en een afwijkende aanvraag doorgestuurd naar die afgeronde URL zodat de CDN-cache gedeeld wordt.
 * `?slugs=a,b,c` geeft alleen die plekken (Bewaard: een paar plekken in plaats van de hele lijst van ±260 kB).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const slugParam = url.searchParams.get("slugs");
  if (slugParam !== null) {
    const wanted = new Set(slugParam.split(",").filter((s) => /^[a-z0-9-]{1,120}$/.test(s)).slice(0, 200));
    if (!wanted.size) return Response.json([], { headers: CACHE });
    return Response.json((await getSummaries()).filter((p) => wanted.has(p.slug)).map(forBrowser), { headers: CACHE });
  }
  const raw = url.searchParams.get("bbox");
  if (raw === null) return Response.json((await getSummaries()).map(forBrowser), { headers: CACHE });

  const bbox = parseBbox(raw);
  if (!bbox) return Response.json({ error: "bbox moet west,zuid,oost,noord zijn" }, { status: 400 });
  const snapped = snapBbox(bbox);
  // Helemaal buiten Nederland: na het begrenzen blijft er geen gebied over, dus ook geen plekken (geen doorsturen naar
  // een ongeldige bbox)
  if (snapped[0] >= snapped[2] || snapped[1] >= snapped[3]) return Response.json([], { headers: CACHE });
  if (bboxKey(snapped) !== raw) {
    url.searchParams.set("bbox", bboxKey(snapped));
    return Response.redirect(url, 308);
  }
  return Response.json((await getSummariesInBbox(snapped)).map(forBrowser), { headers: CACHE });
}
