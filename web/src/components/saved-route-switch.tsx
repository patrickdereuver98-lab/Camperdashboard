"use client";

import Link from "next/link";
import { useSaved, useTrip } from "@/lib/store";
import { useHydrated } from "@/lib/use-media";

/**
 * Schakelaar bovenaan de tab Bewaard: je bewaarde plekken of je route (Mijn reis). Twee lijsten met elk een eigen doel
 * (besluit Patrick, 1 december 2026): bewaren is "vind ik leuk", de route is de volgorde waarin je rijdt.
 */
export function SavedRouteSwitch({ current, className = "" }: { current: "bewaard" | "route"; className?: string }) {
  const saved = useSaved().slugs.length;
  const stops = useTrip().stops.length;
  // Aantallen staan in de browser: pas na hydratatie tonen, anders verschilt de HTML
  const hydrated = useHydrated();
  const items = [
    { key: "bewaard", href: "/bewaard", label: "Bewaard", count: saved },
    { key: "route", href: "/mijn-reis", label: "Route", count: stops },
  ] as const;
  return (
    <nav aria-label="Bewaard of route" className={`grid max-w-md grid-cols-2 gap-1 rounded-lg border border-line bg-surface p-1 ${className}`}>
      {items.map((it) => {
        const active = it.key === current;
        return (
          <Link
            key={it.key}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`flex h-11 items-center justify-center gap-2 rounded-md font-semibold transition-colors ${
              // Rustig actief (getint): de gevulde bosgroene knop is voor de hoofdactie op het scherm, zoals Route openen
              active ? "bg-forest-tint text-forest" : "text-ink-2 hover:bg-sunken hover:text-ink"
            }`}
          >
            {it.label}
            {hydrated && it.count > 0 && <span className={`tabular-nums ${active ? "" : "text-muted"}`}>{it.count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
