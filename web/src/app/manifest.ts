import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "VrijStaan: camperplaatsen in Nederland",
    short_name: "VrijStaan",
    description: "Vind een camperplaats in Nederland met echte prijzen, voorzieningen en rijtijden, zonder gokwerk.",
    start_url: "/?bron=app",
    scope: "/",
    display: "standalone",
    background_color: "#f5f0e6",
    // Gelijk aan de lichte kleur van de header (themeColor in layout.tsx), zodat de app-balk niet groen afsteekt
    theme_color: "#fffcf6",
    lang: "nl",
    dir: "ltr",
    categories: ["travel", "navigation", "lifestyle"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // Delen vanuit Google Maps of WhatsApp naar VrijStaan opent Zoeken rond dat punt (Android en computer; niet op iOS)
    share_target: { action: "/delen", method: "GET", params: { title: "title", text: "text", url: "url" } },
    shortcuts: [
      { name: "Zoeken op de kaart", short_name: "Zoeken", url: "/zoeken" },
      { name: "Plekken dichtbij", short_name: "Dichtbij", url: "/dichtbij" },
      { name: "Bewaard", url: "/bewaard" },
      { name: "Route", url: "/mijn-reis" },
    ],
  };
}
