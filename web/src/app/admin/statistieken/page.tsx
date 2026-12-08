"use client";

import Link from "next/link";
import { useState, type KeyboardEvent } from "react";
import { daySeries } from "@/lib/admin-stats";
import { Card, Empty, ErrorNote, Loading, PageTitle, Segmented, db, secondary, useQuery } from "../ui";

type Stats = {
  days: number;
  // websites en phones komen uit migratie 20261107120000; tot die live staat ontbreken ze (dan "Onbekend")
  totals: { page_views: number; sessions: number; searches: number; place_views: number; outbound: number; websites?: number; phones?: number; routes: number; saves: number };
  per_day: { day: string; page_views: number; sessions: number }[] | null;
  top_pages: { path: string; n: number }[] | null;
  top_searches: { q: string; n: number }[] | null;
  top_places: { slug: string; name: string | null; views: number; routes: number; outbound: number; websites?: number; phones?: number }[] | null;
  consent: { total: number; analytics: number } | null;
};

type Period = "7" | "30" | "90" | "365";

const PERIODS: { value: Period; label: string }[] = [
  { value: "7", label: "7 dagen" },
  { value: "30", label: "30 dagen" },
  { value: "90", label: "90 dagen" },
  { value: "365", label: "365 dagen" },
];

const TILES: { key: keyof Stats["totals"]; label: string }[] = [
  { key: "page_views", label: "Paginaweergaven" },
  { key: "sessions", label: "Bezoeken" },
  { key: "searches", label: "Zoekopdrachten" },
  { key: "place_views", label: "Plekken bekeken" },
  { key: "websites", label: "Naar website" },
  { key: "phones", label: "Gebeld" },
  { key: "routes", label: "Route geopend" },
  { key: "saves", label: "Bewaard" },
];

const nf = (n: number) => (n ?? 0).toLocaleString("nl-NL");
/** Een teller die de database (nog) niet geeft, is onbekend en geen 0 */
const nfMaybe = (n: number | undefined) => (n === undefined ? "Onbekend" : nf(n));

export default function Statistieken() {
  const [period, setPeriod] = useState<Period>("30");
  const days = Number(period);
  const { data, error, loading, reload } = useQuery(() => db().rpc("admin_stats", { p_days: days }), [days]);
  const s = data as Stats | null;
  const t = s?.totals;
  const hasData = !!t && Object.values(t).some((v) => Number(v) > 0);
  const consent = s?.consent;
  const consentPct = consent?.total ? Math.round((consent.analytics / consent.total) * 100) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageTitle title="Statistieken" intro="Alleen bezoekers die analytische cookies accepteerden worden geteld.">
        <button onClick={reload} className={secondary}>Vernieuwen</button>
      </PageTitle>
      <div className="space-y-1 text-sm text-muted">
        <p>Alleen bezoekers die statistieken toestonden. Geen IP-adressen, geen cookies; gegevens worden na 13 maanden verwijderd.</p>
        {consent && (
          <p>
            {consentPct === null
              ? "Nog geen bezoekers die een keuze maakten."
              : `${nf(consent.analytics)} van ${nf(consent.total)} bezoekers die een keuze maakten, stonden statistieken toe (${consentPct}%).`}
          </p>
        )}
      </div>
      <Segmented label="Periode" value={period} onChange={setPeriod} options={PERIODS} />
      <ErrorNote message={error} />
      {!s ? (
        <Loading>Cijfers laden…</Loading>
      ) : !hasData ? (
        <Empty>Nog geen statistieken. Die verschijnen zodra bezoekers statistieken toestaan.</Empty>
      ) : (
        <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {TILES.map((tile) => (
              <div key={tile.key} className="rounded-xl bg-surface p-4 outline-1 outline-line outline">
                <p className="text-sm font-semibold text-muted">{tile.label}</p>
                <p className="mt-1 font-display text-2xl font-semibold tabular-nums sm:text-3xl">{nfMaybe(t![tile.key])}</p>
              </div>
            ))}
          </div>

          <Card>
            <h2 className="font-display text-h3 font-semibold">Bezoek per dag</h2>
            <DayChart rows={s.per_day ?? []} days={s.days || days} />
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <h2 className="font-display text-h3 font-semibold">Populairste pagina&apos;s</h2>
              <Ranked rows={(s.top_pages ?? []).map((p) => ({ key: p.path, label: p.path, n: p.n }))} unit="Weergaven" />
            </Card>
            <Card>
              <h2 className="font-display text-h3 font-semibold">Meest gezochte plaatsen</h2>
              <Ranked rows={(s.top_searches ?? []).map((q) => ({ key: q.q, label: q.q, n: q.n }))} unit="Keer" />
            </Card>
          </div>

          <Card>
            <h2 className="font-display text-h3 font-semibold">Populairste plekken</h2>
            {(s.top_places ?? []).length === 0 ? (
              <p className="mt-3 text-muted">Nog geen plekken bekeken in deze periode.</p>
            ) : (
              <div className="-mx-4 mt-3 overflow-x-auto px-4">
                <table className="w-full text-sm">
                  <thead className="text-left text-muted">
                    <tr>
                      <th className="py-1 pr-3 font-semibold">Plek</th>
                      <th className="px-2 text-right font-semibold">Bekeken</th>
                      <th className="px-2 text-right font-semibold">Routes</th>
                      <th className="px-2 text-right font-semibold">Website</th>
                      <th className="pl-2 text-right font-semibold">Gebeld</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {(s.top_places ?? []).map((p) => (
                      <tr key={p.slug} className="border-t border-line">
                        <td className="max-w-[12rem] py-1.5 pr-3 sm:max-w-none">
                          <Link href={`/plek/${p.slug}`} className="block truncate font-semibold text-forest hover:underline">
                            {p.name || p.slug}
                          </Link>
                        </td>
                        <td className="px-2 text-right">{nf(p.views)}</td>
                        <td className="px-2 text-right">{nf(p.routes)}</td>
                        <td className="px-2 text-right">{nfMaybe(p.websites)}</td>
                        <td className="pl-2 text-right">{nfMaybe(p.phones)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

function Ranked({ rows, unit }: { rows: { key: string; label: string; n: number }[]; unit: string }) {
  if (rows.length === 0) return <p className="mt-3 text-muted">Nog niets in deze periode.</p>;
  return (
    <table className="mt-3 w-full table-fixed text-sm">
      <thead className="text-left text-muted">
        <tr>
          <th className="py-1 font-semibold">Wat</th>
          <th className="w-24 text-right font-semibold">{unit}</th>
        </tr>
      </thead>
      <tbody className="tabular-nums">
        {rows.map((r) => (
          <tr key={r.key} className="border-t border-line">
            <td className="truncate py-1.5 pr-3" title={r.label}>{r.label}</td>
            <td className="text-right">{nf(r.n)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** YYYY-MM-DD van vandaag in Nederlandse tijd */
function today() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
}

function label(day: string, withYear: boolean) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("nl-NL", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "2-digit" } : {}),
  });
}

/** Staafdiagram van paginaweergaven per dag, met bezoeken als dunne lijn; ontbrekende dagen tellen als 0 */
function DayChart({ rows, days }: { rows: NonNullable<Stats["per_day"]>; days: number }) {
  const series = daySeries(rows, days, today());
  const max = Math.max(1, ...series.map((d) => Math.max(d.views, d.sessions)));
  const [hover, setHover] = useState<number | null>(null);
  const H = 100;
  const n = series.length;
  const gap = n > 60 ? 0 : 0.2;
  const line = series.map((d, i) => `${i + 0.5},${H - (d.sessions / max) * H}`).join(" ");
  const ticks = Array.from(new Set([0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1]));
  const withYear = days > 90;
  const active = hover !== null ? series[hover] : undefined;
  const move = (e: KeyboardEvent<SVGSVGElement>) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (e.key === "Escape") setHover(null);
    if (!step) return;
    e.preventDefault();
    setHover((h) => Math.min(n - 1, Math.max(0, (h ?? (step > 0 ? -1 : n)) + step)));
  };

  return (
    <figure className="mt-3">
      <p className="text-sm text-muted tabular-nums" aria-live="polite">
        {active
          ? `${label(active.day, true)}: ${nf(active.views)} weergaven, ${nf(active.sessions)} bezoeken`
          : `Hoogste dag ${nf(max)}. Wijs een dag aan, of gebruik de pijltjestoetsen.`}
      </p>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-forest" aria-hidden /> Paginaweergaven</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-lake" aria-hidden /> Bezoeken</span>
      </div>
      <div className="mt-3 grid grid-cols-[auto_1fr] gap-x-2">
        <div className="flex h-44 flex-col justify-between text-right text-sm tabular-nums text-muted sm:h-56">
          <span>{nf(max)}</span>
          <span>{nf(Math.round(max / 2))}</span>
          <span>0</span>
        </div>
        <div className="relative h-44 border-b border-l border-line sm:h-56">
          <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-line" />
          <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-line" />
          <svg
            viewBox={`0 0 ${n} ${H}`}
            preserveAspectRatio="none"
            role="img"
            tabIndex={0}
            aria-label={`Paginaweergaven en bezoeken per dag, laatste ${days} dagen. Pijltjestoetsen lezen een dag voor.`}
            onKeyDown={move}
            onBlur={() => setHover(null)}
            onMouseLeave={() => setHover(null)}
            className="absolute inset-0 h-full w-full rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest"
          >
            {series.map((d, i) => (
              <g key={d.day} onMouseEnter={() => setHover(i)}>
                {/* Raakvlak over de hele hoogte, breder dan de staaf */}
                <rect x={i} y={0} width={1} height={H} fill="transparent" />
                <rect x={i + gap / 2} y={H - (d.views / max) * H} width={1 - gap} height={(d.views / max) * H} className={hover === i ? "fill-forest-deep" : "fill-forest"} />
              </g>
            ))}
            <polyline
              points={line}
              fill="none"
              className="stroke-lake"
              strokeWidth={2}
              strokeOpacity={0.8}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
        <div />
        <div className="relative mt-1 h-5 text-sm text-muted">
          {ticks.map((i) => (
            <span
              key={i}
              className="absolute top-0 whitespace-nowrap"
              style={{
                left: `${((i + 0.5) / n) * 100}%`,
                transform: i === 0 ? "translateX(0)" : i === n - 1 ? "translateX(-100%)" : "translateX(-50%)",
              }}
            >
              {label(series[i].day, withYear)}
            </span>
          ))}
        </div>
      </div>
      <details className="mt-3 text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-forest">Als tabel</summary>
        <div className="max-h-72 overflow-auto">
          <table className="w-full">
            <thead className="sticky top-0 bg-surface">
              <tr>
                <th className="text-left font-semibold text-muted">Dag</th>
                <th className="text-right font-semibold text-muted">Weergaven</th>
                <th className="text-right font-semibold text-muted">Bezoeken</th>
              </tr>
            </thead>
            <tbody>
              {[...series].reverse().map((d) => (
                <tr key={d.day} className="border-t border-line">
                  <td className="py-1">{label(d.day, true)}</td>
                  <td className="text-right tabular-nums">{nf(d.views)}</td>
                  <td className="text-right tabular-nums">{nf(d.sessions)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
