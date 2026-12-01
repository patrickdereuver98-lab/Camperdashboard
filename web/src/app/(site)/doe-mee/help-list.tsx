"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { departureKind } from "@/lib/search";
import { usePlaces } from "@/lib/store";
import { PROVINCES, type PlaceSummary } from "@/lib/types";
import { Icon } from "@/components/icons";
import { ListSkeleton } from "@/components/place-ui";
import { DepartureForm } from "@/components/departure-form";

const field = "h-12 w-full rounded-lg border border-field bg-surface px-3 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest";
const PAGE = 20;

/** Gepubliceerde plekken waarvan de vertrektijd nog onbekend is, per provincie, met een snel invulformulier */
export function HelpList() {
  const { data: places, error } = usePlaces();
  const [province, setProvince] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [picked, setPicked] = useState<PlaceSummary | null>(null);
  const [sent, setSent] = useState<string[]>([]);

  const list = useMemo(
    () =>
      (places ?? [])
        .filter((p) => departureKind(p) === "onbekend" && (!province || p.province === province))
        .sort((a, b) => a.town.localeCompare(b.town, "nl") || a.name.localeCompare(b.name, "nl")),
    [places, province],
  );

  if (error) return <p className="mt-4 rounded-lg bg-alert-tint p-4 text-alert">De plekken konden niet worden geladen. Ververs de pagina.</p>;

  return (
    <div className="mt-4">
      <label className="block max-w-xs">
        <span className="sr-only">Provincie</span>
        <select
          value={province}
          onChange={(e) => {
            setProvince(e.target.value);
            setShown(PAGE);
          }}
          className={field}
        >
          <option value="">Alle provincies</option>
          {PROVINCES.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </label>

      {!places ? (
        // Ruimte voor de lijst houden, zodat het blok eronder niet wegschuift als de plekken binnenkomen (CLS)
<<<<<<< HEAD
        <div className="mt-4 min-h-[36rem]">
          <ListSkeleton rows={6} />
        </div>
=======
        <p role="status" className="mt-4 min-h-[36rem] text-muted">Plekken laden…</p>
>>>>>>> origin/main
      ) : (
        <>
          <p className="mt-3 text-sm text-muted">{list.length.toLocaleString("nl-NL")} plekken</p>
          <ul className="mt-2 divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
            {list.slice(0, shown).map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  {/* Tikvlak over naam en plaats samen (minstens 44 px hoog, design-audit 26 november 2026) */}
                  {/* Het tikvlak (::after) zit op de link, de afkapping op de tekst erin: line-clamp zet overflow op hidden en
                      knipte anders het vergrote tikvlak weg (ontwerpaudit 1 december 2026) */}
                  <Link href={`/plek/${p.slug}`} className="relative block font-semibold after:absolute after:inset-x-0 after:-top-2.5 after:-bottom-6 after:content-[''] hover:text-forest hover:underline">
                    <span className="line-clamp-2">{p.name}</span>
                  </Link>
                  <span className="block text-sm text-muted">{p.town}</span>
                </div>
                {sent.includes(p.id) ? (
                  <span className="flex h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-forest">
                    <Icon name="check" size={18} /> Bedankt
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPicked(p)}
                    className="h-11 shrink-0 rounded-lg border border-line px-4 font-semibold text-forest transition-colors hover:border-forest"
                  >
                    Ik weet het
                  </button>
                )}
              </li>
            ))}
          </ul>
          {shown < list.length && (
            <button type="button" onClick={() => setShown((n) => n + PAGE)} className="mt-3 h-12 w-full rounded-lg border border-line font-semibold hover:border-forest">
              Meer plekken
            </button>
          )}
        </>
      )}

      <DepartureForm
        place={picked}
        onClose={() => setPicked(null)}
        onSent={(id) => {
          setSent((s) => [...s, id]);
          setPicked(null);
        }}
      />
    </div>
  );
}
