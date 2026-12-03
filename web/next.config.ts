import type { NextConfig } from "next";

// Scripts alleen van ons eigen domein. 'unsafe-inline' is nodig voor de inline scripts van Next.js zelf (nonces
// zouden elke pagina dynamisch maken). Foto's komen van honderden campingsites en wsrv.nl, dus img-src blijft https:.
// De kaart haalt stijl, tegels en lettertypen bij OpenFreeMap en draait in een blob-worker.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  // Filmpjes uit de privé marketing-bucket (beheer, tijdelijke links)
  "media-src 'self' blob: https://*.supabase.co",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://tiles.openfreemap.org",
  "worker-src 'self' blob:",
  "child-src 'self' blob:",
  "manifest-src 'self'",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Plekgegevens (lib/places.ts): vijf minuten vers, dan op de achtergrond verversen (TRD: versheid ≤ enkele minuten),
  // zonder bezoek hooguit een dag bewaard. Beheer ververst meteen na een wijziging met revalidateTag
  // (api/admin/revalidate, R36). Was "minutes": elke minuut opnieuw ophalen, na een uur weg.
  cacheLife: {
    plekken: { stale: 300, revalidate: 300, expire: 86400 },
  },
  partialPrefetching: true,
  experimental: {
    // Navigaties die mislukken door een wegvallende verbinding worden opnieuw geprobeerd
    useOffline: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Zonder vertrektijd is opgegaan in Uitslapers (besluit Patrick, 1 december 2026, README 152); oude links en de
  // provinciepagina's blijven werken. De zoekopdracht (bijv. ?provincie=) gaat vanzelf mee.
  async redirects() {
    return [
      { source: "/zonder-vertrektijd", destination: "/uitslapers", permanent: true },
      { source: "/zonder-vertrektijd/:provincie", destination: "/uitslapers/:provincie", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
