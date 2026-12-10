/**
 * Het pad zoals de bezoeker het ziet. Vercel ververst de prerender van de start op de achtergrond onder de naam
 * `/index`; `usePathname()` geeft dan op de server `/index` en in de browser `/`. Zo miste de server het actieve tabje
 * "Start" en de browser niet: React-fout #418 (hydratie) bij elk bezoek aan de start op productie (backlog 50,
 * 10 december 2026). Lokaal (`next start`) komt `/index` niet voor, daarom zag geen lokale meting het.
 */
export function sitePath(pathname: string | null | undefined): string {
  if (!pathname) return "";
  return pathname === "/index" || pathname === "/index/" ? "/" : pathname;
}
