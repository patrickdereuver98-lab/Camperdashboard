import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { preconnect } from "react-dom";
import "./globals.css";
import { Header, Runtime, SaveToast, TabBar } from "@/components/chrome";
import { TripSync } from "@/components/deferred";
import { CookieBanner } from "@/components/cookie-banner";
import { SITE_URL } from "@/lib/env";
import { OPEN_GRAPH } from "@/lib/meta";
import { THEME_SCRIPT } from "@/lib/theme";
import { COOKIE_BANNER_SCRIPT, EARLY_BANNER_ATTR } from "@/lib/cookie-keuze";

// Eén lettertype voor koppen, tekst en cijfers (zie docs/stijlgids.md §4)
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "VrijStaan: camperplaatsen in Nederland", template: "%s | VrijStaan" },
  description:
    "Camperplaatsen in Nederland met vertrektijd, prijs en voorzieningen. Zoek op plaats of kijk wat er bij jou in de buurt is.",
  applicationName: "VrijStaan",
  appleWebApp: { capable: true, title: "VrijStaan", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  openGraph: OPEN_GRAPH,
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fffcf6" },
    { media: "(prefers-color-scheme: dark)", color: "#18201b" },
  ],
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // Foto's gaan via de beeldproxy wsrv.nl (verkleind, WebP): de verbinding alvast openen scheelt een rondgang vóór het
  // grootste beeld van zoeken en de plekpagina (LCP, audit 1 november 2026). Zonder crossOrigin: <img> laadt zonder CORS.
  preconnect("https://wsrv.nl");
  return (
    // suppressHydrationWarning: het themascript zet data-theme op <html> vóór React hydrateert
    <html lang="nl" className={`${geist.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Licht of donker vóór de eerste weergave (systeem of de zon/maan-knop), zie lib/theme.ts */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* Cookiebalk uit de HTML meteen weg voor wie al koos (zie lib/cookie-keuze.ts); zonder JavaScript telt de site
            niets, dus dan geen vraag */}
        <script dangerouslySetInnerHTML={{ __html: COOKIE_BANNER_SCRIPT }} />
        <noscript>
          <style>{`[${EARLY_BANNER_ATTR}]{display:none}`}</style>
        </noscript>
      </head>
      <body className="flex min-h-full flex-col">
        <Header />
        {/* Vroeg in de tabvolgorde: wie met het toetsenbord werkt, komt de cookievraag direct na de kop tegen (R31) */}
        <CookieBanner />
        <div id="inhoud" className="flex flex-1 flex-col">
          {children}
        </div>
        <TabBar />
        <SaveToast />
        <Runtime />
        <TripSync />
      </body>
    </html>
  );
}
