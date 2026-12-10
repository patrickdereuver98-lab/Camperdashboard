/**
 * Welke fouten in `app_logs` horen (T3, backlog 37). De meldingen van 9 en 10 december ("Expected the resume to
 * render", "Failed to load chunk server/chunks/ssr/...") kwamen niet van productie maar van lab-metingen op een
 * lokale server met live data: die schreef in dezelfde `app_logs` als de echte site (docs/advies-server-fouten-2026-12.md).
 * Daarom meldt alleen een uitrol op Vercel een serverfout, met de omgeving erbij, en meldt de browser niets vanaf
 * een lokaal adres.
 */

export type Omgeving = "production" | "preview";

/** De omgeving van een serverfout, of null als hij niet gemeld hoort te worden (lokaal, CI, offline build). */
export function serverOmgeving(env: { VERCEL_ENV?: string; VRIJSTAAN_OFFLINE?: string }): Omgeving | null {
  if (env.VRIJSTAAN_OFFLINE === "1") return null;
  return env.VERCEL_ENV === "production" || env.VERCEL_ENV === "preview" ? env.VERCEL_ENV : null;
}

/** Een lokaal adres (`next dev`, `next start`, e2e, lab-meting): fouten uit de browser blijven daar in de console. */
export function isLokaleHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return h === "localhost" || h.endsWith(".localhost") || h === "::1" || h === "0.0.0.0" || /^127\./.test(h);
}
