"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { GROEI_TEGELS, groeiLeeg, groeiWaarde, groeiZin, type Groei } from "@/lib/admin-stats";
import { Panel, ZoneLink } from "./dashboard-parts";
import { ErrorNote, Segmented, db, useQuery } from "./ui";

/**
 * A7 (admin-redesign, backlog 26): de Groei-zone van de beheer-startpagina. Vijf getallen over de laatste 7 of 30 dagen
 * met de periode daarvoor ernaast, uit `public.admin_groei(p_days)` (migratie 20261210030000). Die leest alleen
 * `public.events` (bezoekers die statistieken toestonden) en `public.consent_log`; de bron per getal staat in
 * `GROEI_TEGELS` (src/lib/admin-stats.ts). Geen nieuwe tracking, geen derden. Een vorige periode die niet helemaal
 * gemeten is, krijgt geen vergelijking (nooit een verzonnen 0). Search Console volgt pas met het domein (P1).
 */

type Periode = "7" | "30";
const PERIODES: { value: Periode; label: string }[] = [
  { value: "7", label: "7 dagen" },
  { value: "30", label: "30 dagen" },
];

const nf = new Intl.NumberFormat("nl-NL");
const TOON = { goed: "text-forest", slecht: "text-alert", gelijk: "text-ink-2", geen: "text-muted" } as const;

export function GroeiZone() {
  const [periode, setPeriode] = useState<Periode>("7");
  const dagen = Number(periode);
  const { data, error, loading } = useQuery(() => db().rpc("admin_groei", { p_days: dagen }), [dagen]);
  const g = data as Groei | null;
  const t = g?.toestemming;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Segmented label="Periode voor de groeicijfers" value={periode} onChange={setPeriode} options={PERIODES} />
        <p className="text-sm text-muted">
          Alleen bezoekers die statistieken toestonden.
          {t && t.keuzes > 0 && ` Cookiebalk in deze periode: ${nf.format(t.statistieken)} van ${nf.format(t.keuzes)} ${t.keuzes === 1 ? "keuze" : "keuzes"} met statistieken aan.`}
        </p>
      </div>

      <ErrorNote message={error && /admin_groei/.test(error) ? "De groeicijfers zijn nog niet live in de database (migratie 20261210030000)." : error} />

      {!g ? (
        loading && <p className="px-1 text-sm text-muted">Groeicijfers laden…</p>
      ) : groeiLeeg(g) ? (
        <div className="rounded-lg border border-line bg-surface px-4 py-6">
          <p className="font-semibold">Nog geen bezoek gemeten</p>
          <p className="mt-1 text-sm text-ink-2">
            In de laatste {nf.format(g.dagen * 2)} dagen is niets geteld. Alleen bezoekers die in de cookiebalk statistieken
            toestaan, tellen mee.
          </p>
        </div>
      ) : (
        <ul
          className={`grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line transition-opacity sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 ${loading ? "opacity-60" : ""}`}
          aria-label={`Groei over de laatste ${nf.format(g.dagen)} dagen`}
          aria-busy={loading}
        >
          {GROEI_TEGELS.map((tegel) => {
            const zin = groeiZin(g, tegel.veld);
            return (
              <li key={tegel.veld} className="bg-surface">
                <Link href="/admin/statistieken" className="flex h-full min-h-28 items-start gap-3 px-4 py-3.5 hover:bg-sunken/60">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-muted">{tegel.label}</span>
                    <span className="mt-0.5 block font-display text-h1 leading-none font-semibold tabular-nums">{nf.format(groeiWaarde(g.nu, tegel.veld))}</span>
                    <span className="mt-1 block text-sm text-ink-2">{tegel.uitleg}</span>
                    <span className={`mt-1 block text-sm font-semibold ${TOON[zin.toon]}`}>{zin.tekst}</span>
                  </span>
                  <Icon name="chevronRight" size={18} className="shrink-0 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <Panel title="Meer over bezoek en vindbaarheid">
        <p className="px-4 pt-3 text-sm text-ink-2">Search Console volgt zodra het domein er is.</p>
        <ul className="mt-2 divide-y divide-line border-t border-line">
          <ZoneLink href="/admin/statistieken" label="Statistieken" hint="Bezoek, pagina's en zoekopdrachten per dag" />
          <ZoneLink href="/admin/marketing" label="Marketing" hint="Bronnen, content en campagnes" />
        </ul>
      </Panel>
    </div>
  );
}
