"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useHydrated } from "@/lib/use-media";
import { CONSENT_VERSION, readConsent, useConsent, useWelcomeSeen, writeConsent } from "@/lib/store";
import { EARLY_BANNER_ATTR } from "@/lib/cookie-keuze";
import { supabase } from "@/lib/supabase-browser";

const OPEN_EVENT = "vrijstaan:cookie-instellingen";

function save(analytics: boolean) {
  const prev = readConsent();
  const consent = {
    id: prev?.id ?? crypto.randomUUID(),
    analytics,
    version: CONSENT_VERSION,
    at: new Date().toISOString(),
  };
  writeConsent(consent);
  // Bewijs van toestemming (AVG art. 7): alleen een willekeurig id en de keuze
  void supabase()
    .then((sb) =>
      sb.rpc("log_consent", { p_consent_id: consent.id, p_analytics: analytics, p_marketing: false, p_version: CONSENT_VERSION })
    )
    .then(() => undefined, () => undefined);
}

export function CookieBanner() {
  const consent = useConsent();
  const mounted = useHydrated();
  const [forced, setForced] = useState(false);
  const [details, setDetails] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    const open = () => {
      setAnalytics(readConsent()?.analytics ?? false);
      setDetails(true);
      setForced(true);
    };
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  const welcomeSeen = useWelcomeSeen();
  const needed = !consent || consent.version !== CONSENT_VERSION;
  // Nieuwe bezoeker op de startpagina: eerst de welkomstuitleg, daarna pas de cookievraag. Niet twee lagen over elkaar
  // (zie components/onboarding.tsx; dezelfde voorwaarde: geen eerdere cookiekeuze en uitleg nog niet gezien).
  // window pas na hydratatie (mounted); usePathname zou de prerender blokkeren
  const waitForWelcome = mounted && window.location.pathname === "/" && !consent && !welcomeSeen;
  // Beheer telt geen bezoek en heeft geen cookievraag nodig (beheerdashboard, 26 november 2026)
  const inAdmin = mounted && window.location.pathname.startsWith("/admin");
  const visible = mounted && !(waitForWelcome || (inAdmin && !forced) || (!needed && !forced));
  // Vóór de hydratatie staat de balk al in de HTML, zodat hij met de eerste weergave verft in plaats van seconden later
  // (op zoeken was hij voor een nieuwe bezoeker de LCP: 3,3 s in het lab, taak 8). Het script uit lib/cookie-keuze.ts
  // verbergt hem dan al voor wie gekozen heeft; daarna beslist deze component. Zelfde opbouw, dus React hergebruikt
  // het element en er komt geen tweede verf bij.
  const early = !mounted;

  // Hoogte van de balk als CSS-variabele (--cookie-banner-h), zodat zwevende panelen (het kaartpaneel) erboven blijven
  // in plaats van eronder te verdwijnen (kaartronde 30 november 2026)
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    const el = box.current;
    if (!visible || !el) {
      root.style.removeProperty("--cookie-banner-h");
      return;
    }
    const set = () => root.style.setProperty("--cookie-banner-h", `${Math.round(el.getBoundingClientRect().height)}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--cookie-banner-h");
    };
  }, [visible]);

  if (!visible && !early) return null;

  const close = (a: boolean) => {
    save(a);
    setForced(false);
    setDetails(false);
  };

  // Eén smalle rij boven de navigatiebalk (redesign 30 oktober 2026): de resultaten blijven zichtbaar. Met "Zelf instellen"
  // klapt de uitleg open.
  return (
    <div
      ref={box}
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-titel"
      {...(early ? { [EARLY_BANNER_ATTR]: "" } : {})}
      // Een balk over de volle breedte met een haarlijn, direct boven de navigatie; geen zwevend kaartje (besluit eigenaar
      // 30 oktober 2026)
      className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-50 max-h-[70vh] overflow-y-auto border-t border-line bg-surface lg:bottom-0"
    >
      <div className={`mx-auto max-w-3xl ${details ? "p-4" : "py-1.5 pr-1.5 pl-4"}`}>
        {details ? (
          <>
            <h2 id="cookie-titel" className="font-display text-lg font-semibold">
              Cookies en statistieken
            </h2>
            <p className="mt-1.5 text-ink-2">
              We slaan alleen op wat nodig is om de site te laten werken. Geef je toestemming, dan tellen we ook hoe de site
              wordt gebruikt. <Link href="/cookies" className="font-semibold text-forest underline">Meer weten</Link>
            </p>
            <div className="mt-4 space-y-3 rounded-lg border border-line p-4">
              <label className="flex items-start gap-3">
                <input type="checkbox" checked disabled className="mt-1 h-5 w-5 accent-[var(--forest)]" />
                <span>
                  <span className="font-semibold">Noodzakelijk</span>
                  <span className="block text-sm text-muted">Je bewaarde reis, je cookiekeuze en inloggen voor beheerders. Altijd aan.</span>
                </span>
              </label>
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="mt-1 h-5 w-5 accent-[var(--forest)]"
                />
                <span>
                  <span className="font-semibold">Statistieken</span>
                  <span className="block text-sm text-muted">
                    We tellen welke pagina&apos;s en zoekopdrachten veel worden gebruikt. Dat staat in onze eigen database in de EU,
                    zonder IP-adres.
                  </span>
                </span>
              </label>
            </div>
            <button type="button" onClick={() => close(analytics)} className="mt-4 min-h-12 w-full rounded-md bg-forest px-5 font-semibold text-on-forest">
              Keuze opslaan
            </button>
          </>
        ) : (
          <>
            {/* Vraag links, twee even zware knoppen rechts (richtlijn Autoriteit Persoonsgegevens), ook op de telefoon op
                één rij: de balk is zo ongeveer 70 px hoog in plaats van 120 (design-audit 26 november 2026). "Nee" valt
                nooit weg: de knoppen krimpen niet (review november, R27). */}
            <div className="flex items-center gap-2">
              <p id="cookie-titel" className="min-w-0 flex-1 text-sm leading-snug text-ink-2">
                Mogen we bezoek tellen, zonder cookies van derden?{" "}
                <button
                  type="button"
                  onClick={() => setDetails(true)}
                  className="relative font-semibold text-forest underline after:absolute after:-inset-x-1 after:-inset-y-3 after:content-['']"
                >
                  Zelf instellen
                </button>
              </p>
              <button
                type="button"
                onClick={() => close(true)}
                aria-label="Ja, tel mijn bezoek"
                className="min-h-11 w-16 shrink-0 rounded-md border border-forest bg-surface font-semibold text-forest hover:bg-forest-tint"
              >
                Ja
              </button>
              <button
                type="button"
                onClick={() => close(false)}
                aria-label="Nee, alleen wat nodig is"
                className="min-h-11 w-16 shrink-0 rounded-md border border-forest bg-surface font-semibold text-forest hover:bg-forest-tint"
              >
                Nee
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function CookieSettingsLink({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      className={`inline-block py-2.5 text-left text-ink-2 hover:text-forest hover:underline ${className}`}
    >
      Cookie-instellingen
    </button>
  );
}
