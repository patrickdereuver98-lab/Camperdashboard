import { cacheLife } from "next/cache";
import { OFFLINE_BUILD, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/env";
import { cleanServicePoints, type ServicePoint } from "@/lib/service-points";

/**
 * Losse loospunten en waterpunten (kaartlaag "Lozen en water", README 157). Verandert zelden: een dag in de cache.
 * Een storing gooit een fout, zodat die niet een dag in de cache blijft staan.
 */
async function load(): Promise<ServicePoint[]> {
  "use cache";
  cacheLife("days");
  if (OFFLINE_BUILD) return [];
  const res = await fetch(`${SUPABASE_URL}/rest/v1/service_points?select=id,type,water,fee,name,opening_hours,lat,lng&limit=5000`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`service_points ${res.status}`);
  return cleanServicePoints(await res.json());
}

export async function GET() {
  try {
    return Response.json(await load(), {
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800" },
    });
  } catch {
    // Geen lege lijst (dat zou "hier is niets" zeggen), maar een fout: de kaart meldt het dan
    return Response.json({ error: "Loospunten konden niet worden geladen" }, { status: 503 });
  }
}
