/**
 * A8 (beheerdashboard, 9 december 2026): het beheer haalt `public.admin_dashboard()` één keer per paginawissel op, in de
 * shell. De startpagina, de menutellers en de tellers op de tabbladen (Reviews, Inzendingen) lezen uit dat ene antwoord.
 * Deze module bevat het deel zonder React, zodat het met `node --test` te toetsen is.
 */

/**
 * Aantallen per wachtrij (`triage`, `support`, `reviews`, ...) uit het antwoord van `admin_dashboard()`. Een antwoord
 * zonder bruikbare wachtrijen geeft een leeg object: dan blijft een teller weg, er komt geen verzonnen 0 te staan.
 */
export function wachtrijTellers(data: unknown): Record<string, number> {
  const queues = (data as { queues?: unknown } | null)?.queues;
  if (!Array.isArray(queues)) return {};
  const uit: Record<string, number> = {};
  for (const q of queues) {
    const { key, count } = (q ?? {}) as { key?: unknown; count?: unknown };
    if (typeof key === "string" && typeof count === "number" && Number.isFinite(count)) uit[key] = count;
  }
  return uit;
}
