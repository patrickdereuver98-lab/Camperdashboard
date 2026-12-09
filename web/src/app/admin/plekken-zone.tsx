"use client";

import Link from "next/link";
import { Icon } from "@/components/icons";
import {
  PLEKKEN_TEGELS,
  TREND_DAGEN,
  dagNaam,
  gemetenDagen,
  nieuwReeks,
  plekkenReeks,
  trendZin,
  type PlekkenZone as Zone,
  type TrendPunt,
} from "@/lib/plekken-trend";
import { ErrorNote, db, useQuery } from "./ui";

/**
 * A3 deel 2 (sprintplan 8 december 2026): de Plekken-zone van de beheer-startpagina. Zes getallen met een trend van 14
 * dagen uit `private.plekken_dagstand` (migratie 20261209040000), nieuw vandaag en deze week uit `created_at`. Een dag
 * zonder meting is een gat in de lijn, nooit een doorgetrokken of verzonnen punt.
 *
 * `admin_plekken_zone()` rekent de dubbelen bij elke aanroep opnieuw uit: één aanroep per paginalading, niet pollen.
 * Lukt de aanroep niet, dan toont de zone de kerncijfers uit `admin_dashboard()` (`terugval`) met de foutmelding.
 */

const nf = new Intl.NumberFormat("nl-NL");
const pct = (n: number, d: number) => (d ? ((100 * n) / d).toFixed(1).replace(".", ",") : "0");

const TOON = { goed: "text-forest", slecht: "text-alert", gelijk: "text-ink-2", geen: "text-muted" } as const;

export function PlekkenZone({ vertrekDoel, zonderVertrektijd, terugval }: { vertrekDoel: number; zonderVertrektijd: number; terugval: React.ReactNode }) {
  const { data, error, loading } = useQuery(() => db().rpc("admin_plekken_zone"), []);
  const z = data as Zone | null;

  if (!z) {
    return (
      <>
        <ErrorNote message={error && /admin_plekken_zone/.test(error) ? "De trend van de plekken is nog niet live in de database (migratie 20261209040000)." : error} />
        {loading ? <p className="px-1 text-sm text-muted">Plekkencijfers laden…</p> : terugval}
      </>
    );
  }

  const gepubliceerd = z.nu.gepubliceerd;
  const sub: Partial<Record<keyof Zone["nu"], string>> = {
    met_vertrekregel: `${pct(z.nu.met_vertrekregel, gepubliceerd)}% van gepubliceerd, doel ${Math.round(vertrekDoel * 100)}%; ${nf.format(zonderVertrektijd)} zonder vertrektijd`,
    zonder_prijs: `${pct(z.nu.zonder_prijs, gepubliceerd)}% van gepubliceerd`,
  };
  const nieuw = nieuwReeks(z);

  return (
    <div className="space-y-3">
      <ul className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 xl:grid-cols-3" aria-label="Plekken in getallen">
        {PLEKKEN_TEGELS.map((t) => {
          const reeks = plekkenReeks(z, t.veld);
          const zin = trendZin(reeks, t.goed, z.eerste_meting);
          return (
            <li key={t.veld} className="bg-surface">
              <Link href={t.href} className="flex h-full min-h-28 items-start gap-3 px-4 py-3.5 hover:bg-sunken/60">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-muted">{t.label}</span>
                  <span className="mt-0.5 block font-display text-h1 leading-none font-semibold tabular-nums">{nf.format(z.nu[t.veld])}</span>
                  <span className="mt-1 block text-sm text-ink-2">{sub[t.veld] ?? t.uitleg}</span>
                  <span className={`mt-1 block text-sm font-semibold ${TOON[zin.toon]}`}>{zin.tekst}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-2">
                  <Icon name="chevronRight" size={18} className="text-muted" />
                  <Lijn reeks={reeks} />
                  <span className="sr-only">
                    Trend over {TREND_DAGEN} dagen: {gemetenDagen(reeks)} van {TREND_DAGEN} dagen gemeten.
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <section aria-labelledby="plekken-nieuw" className="flex flex-col gap-3 rounded-lg border border-line bg-surface px-4 py-3.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 id="plekken-nieuw" className="text-sm font-semibold text-muted">
            Nieuw toegevoegd
          </h3>
          <p className="mt-0.5 font-display text-h2 leading-tight font-semibold tabular-nums">
            {nf.format(z.nieuw_vandaag)} vandaag, {nf.format(z.nieuw_week)} deze week
          </p>
          <p className="mt-1 text-sm text-ink-2">Deze week is de laatste 7 dagen met vandaag erbij. De staafjes tonen 14 dagen, naar de dag van toevoegen, alleen plekken die er nu nog zijn</p>
        </div>
        <Staven reeks={nieuw} />
      </section>
    </div>
  );
}

const B = 112;
const H = 32;

/**
 * Lijn van 14 dagen. Alleen opeenvolgende gemeten dagen worden verbonden; een losse meting is een stip, vandaag een
 * grotere stip. De stippellijn onderaan laat zien hoe lang de periode is, ook als er bijna niets gemeten is.
 */
function Lijn({ reeks }: { reeks: TrendPunt[] }) {
  const bekend = reeks.flatMap((p) => (p.waarde === null ? [] : [p.waarde]));
  const min = Math.min(...bekend);
  const max = Math.max(...bekend);
  const x = (i: number) => 3 + (i * (B - 6)) / (reeks.length - 1);
  const y = (v: number) => (max === min ? H / 2 : H - 4 - ((v - min) * (H - 8)) / (max - min));

  const stukken: { i: number; v: number }[][] = [];
  reeks.forEach((p, i) => {
    if (p.waarde === null) return;
    const vorige = stukken[stukken.length - 1];
    if (vorige && vorige[vorige.length - 1].i === i - 1) vorige.push({ i, v: p.waarde });
    else stukken.push([{ i, v: p.waarde }]);
  });
  const laatste = reeks.length - 1;

  return (
    <svg width={B} height={H} viewBox={`0 0 ${B} ${H}`} aria-hidden="true" className="overflow-visible">
      <line x1={3} x2={B - 3} y1={H - 1} y2={H - 1} className="stroke-line" strokeWidth={1} strokeDasharray="2 3" />
      {stukken.map((s, n) =>
        s.length > 1 ? (
          <polyline key={n} points={s.map((p) => `${x(p.i)},${y(p.v)}`).join(" ")} fill="none" className="stroke-forest" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        ) : (
          s[0].i !== laatste && <circle key={n} cx={x(s[0].i)} cy={y(s[0].v)} r={2} className="fill-forest" />
        ),
      )}
      {reeks[laatste].waarde !== null && <circle cx={x(laatste)} cy={y(reeks[laatste].waarde)} r={3} className="fill-forest" />}
    </svg>
  );
}

/** Staafjes per dag voor nieuwe plekken. Een dag zonder nieuwe plek is echt 0 (uit created_at), geen gat. */
function Staven({ reeks }: { reeks: TrendPunt[] }) {
  const max = Math.max(1, ...reeks.map((p) => p.waarde ?? 0));
  const breed = 8;
  const tussen = 4;
  const w = reeks.length * (breed + tussen) - tussen;
  const totaal = reeks.reduce((a, p) => a + (p.waarde ?? 0), 0);
  return (
    <figure className="shrink-0">
      <svg width={w} height={40} viewBox={`0 0 ${w} 40`} aria-hidden="true">
        {reeks.map((p, i) => {
          const h = p.waarde ? Math.max(2, (p.waarde / max) * 38) : 1;
          return <rect key={p.dag} x={i * (breed + tussen)} y={40 - h} width={breed} height={h} rx={1} className={p.waarde ? "fill-forest" : "fill-line"} />;
        })}
      </svg>
      <figcaption className="mt-1 text-sm text-muted">
        {nf.format(totaal)} in {TREND_DAGEN} dagen, sinds {dagNaam(reeks[0].dag)}
      </figcaption>
    </figure>
  );
}
