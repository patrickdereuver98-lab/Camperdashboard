import { bearer } from "@/lib/dependency-log";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/env";
import { rateLimited } from "@/lib/rate-limit";
import { advies } from "@/lib/triage-advies.mjs";

type Voorstel = { id: string; field_changed: string; old_value: unknown; new_value: unknown; quote: string | null };

/**
 * GET /api/admin/triage-advies: per wachtend voorstel een advies (afwijzen, goedkeuren na blik, nakijken) met een kort
 * bewijs uit de bewaarde tekst van de plek. Alleen lezen en nooit een besluit: de beheerder beslist (R61).
 * Net als evaluate-update gaat alles met het sessietoken van de beheerder, dus RLS en `is_admin()` beslissen; de
 * route heeft geen service-role-sleutel. De bewaarde tekst zelf gaat niet naar de browser, alleen het stuk bewijs
 * (zonder e-mailadressen en telefoonnummers).
 */
export async function GET(request: Request) {
  const limited = rateLimited(request, 20);
  if (limited) return limited;
  const token = bearer(request.headers);
  if (!token) return Response.json({ error: "Log in als beheerder" }, { status: 401 });

  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const rest = (path: string, init?: RequestInit) =>
    fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers, cache: "no-store", signal: AbortSignal.timeout(20_000) });

  const teksten = await rest("rpc/admin_triage_teksten", { method: "POST", body: "{}" });
  if (!teksten.ok) return Response.json({ error: "Geen toegang" }, { status: teksten.status === 401 ? 401 : 403 });
  const tekstPerId = new Map(((await teksten.json()) as { update_id: string; tekst: string }[]).map((t) => [t.update_id, t.tekst]));

  const lijst = await rest("updates_queue?status=eq.pending&select=id,field_changed,old_value,new_value,quote&order=created_at&limit=1000");
  if (!lijst.ok) return Response.json({ error: "Voorstellen niet te lezen" }, { status: 502 });
  const voorstellen = (await lijst.json()) as Voorstel[];

  const uit: Record<string, { advies: string; reden: string; bewijs: string | null }> = {};
  for (const v of voorstellen) {
    uit[v.id] = advies({ field: v.field_changed, nieuw: v.new_value, oud: v.old_value, quote: v.quote, tekst: tekstPerId.get(v.id) ?? null });
  }
  return Response.json({ advies: uit }, { headers: { "Cache-Control": "no-store" } });
}
