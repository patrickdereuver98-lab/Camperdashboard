"use client";

import { Badge } from "../ui";
import { eur } from "@/lib/format";
import type { SuspiciousRow } from "./price-review";

// Kleine tekenstukken van de plekkenlijst: de lijst met verdachte prijzen en de ronde meter voor de volledigheid.

export function PriceList({ rows, onOpen }: { rows: SuspiciousRow[]; onOpen: (id: string) => void }) {
  return (
    <ul className="divide-y divide-line">
      {rows.map((r) => (
        <li key={r.id}>
          <button onClick={() => onOpen(r.id)} className="flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left hover:bg-sunken">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{r.name}</span>
              <span className="block truncate text-sm text-muted">{r.town ?? "plaats onbekend"}: {r.reason}</span>
            </span>
            <Badge tone={r.checked ? "green" : "yellow"}>{eur(r.price_eur)}</Badge>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Meter({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  // Groen vanaf de standaard-publicatiedrempel (0,45; instelbaar in Beheer, Instellingen)
  const color = value >= 0.45 ? "text-forest" : "text-muted";
  return (
    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sunken font-display text-sm font-semibold tabular-nums ${color}`} title={`${pct}% compleet`}>
      {pct}
    </span>
  );
}
