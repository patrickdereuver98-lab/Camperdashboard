"use client";

// Tab Kosten van Mijn reis, in een eigen bestand: trip-app.tsx laadt hem pas als je de tab opent of na het laden van de
// pagina (taak 7 deel 3). De berekening zelf (tripCosts, brandstof, totaal) blijft in trip-app.tsx, want de regel
// onder de naam van de reis en de tab Uitgaven gebruiken dezelfde getallen.
import Link from "next/link";
import { Icon } from "@/components/icons";
import { eur, extraLabel, formatDuration, pluralize } from "@/lib/format";
import { formatKm } from "@/lib/geo";
import type { TripSettings } from "@/lib/store";
import type { TripCosts } from "@/lib/trip-extras";
import { minutesText, type TripPlan } from "@/lib/trip-plan";
import { assumedText, fromPriceNote, surchargeNote } from "./trip-notes";

export function KostenTab({
  route,
  routeLoading,
  tooFewPoints,
  plan,
  costs,
  stops,
  ownNights,
  fuel,
  total,
  settings,
  onSettings,
  notice,
  wantsVehicle,
  vehicleDims,
  avoids,
}: {
  route: { distanceM: number; durationS: number; vehicleApplied?: boolean; avoidApplied?: boolean } | null;
  routeLoading: boolean;
  /** Minder dan twee punten: nog geen route mogelijk */
  tooFewPoints: boolean;
  plan: Pick<TripPlan, "driveDays" | "longestDayMin" | "overLimitCount" | "arrivalIssues"> | null;
  costs: TripCosts;
  /** Stops in de volgorde van `costs` (index) */
  stops: { slug: string; name: string }[];
  /** Eigen punten waar je overnacht: daarvan weten we de kosten niet */
  ownNights: number;
  fuel: number | null;
  total: number;
  settings: TripSettings;
  onSettings: (s: TripSettings) => void;
  /** Waarom de route hemelsbreed is, of null */
  notice: string | null;
  wantsVehicle: boolean;
  vehicleDims: string;
  /** Je wilt iets vermijden (tol, veer, snelweg) */
  avoids: boolean;
}) {
  const { stay, tax, unknownPriceStops } = costs;
  // Een vanaf-prijs is het laagste tarief: dan is ook het totaal een vanaf-bedrag
  const fromPrice = (costs.fromPriceStops ?? 0) > 0;
  const fromNote = fromPriceNote(costs.fromPriceStops);
  const assumed = costs.assumed ?? [];
  return (
    <>
      <div className="rounded-lg border border-line bg-surface p-4 sm:p-5">
        <h2 className="font-display text-h2 font-semibold">Overzicht</h2>
        <dl className="mt-3 space-y-2">
          <div className="flex justify-between">
            <dt className="text-ink-2">Rijden</dt>
            <dd className="text-right font-semibold">
              {route ? `${formatKm(route.distanceM / 1000)}, ${formatDuration(route.durationS)}` : routeLoading ? "Berekenen…" : tooFewPoints ? "Nog geen route: kies een beginpunt of een tweede stop" : "Niet beschikbaar"}
              {plan && plan.driveDays > 0 && (
                <span className="block text-sm font-normal text-ink-2" data-testid="drive-days">
                  {pluralize(plan.driveDays, "rijdag", "rijdagen")}, langste {minutesText(plan.longestDayMin)}
                  {plan.overLimitCount > 0 && <span className="block text-muted">{pluralize(plan.overLimitCount, "etappe", "etappes")} langer dan je per dag wilt</span>}
                  {plan.arrivalIssues > 0 && <span className="block text-muted">{pluralize(plan.arrivalIssues, "aankomst", "aankomsten")} buiten de aankomsttijden</span>}
                </span>
              )}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="shrink-0 text-ink-2">Overnachtingen{fromPrice ? " (vanaf)" : ""}</dt>
            <dd className="text-right font-semibold">
              {eur(stay, true)}
              {!!costs.perPerson && (
                <span className="block text-sm font-normal text-muted" data-testid="per-person">
                  waarvan {eur(costs.perPerson, true)} toeslag per persoon
                </span>
              )}
              {unknownPriceStops > 0 && (
                <span className="block text-sm font-normal text-muted">
                  + {unknownPriceStops} {unknownPriceStops === 1 ? "plek" : "plekken"} zonder bekende prijs
                </span>
              )}
              {ownNights > 0 && (
                <span className="block text-sm font-normal text-muted" data-testid="own-nights">
                  {ownNights === 1 ? "1 eigen punt telt niet mee" : `${ownNights} eigen punten tellen niet mee`}
                </span>
              )}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-2">Brandstof*</dt>
            <dd className={fuel === null ? "text-muted" : "font-semibold"}>{fuel === null ? "Onbekend" : eur(fuel, true)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-2">Toeristenbelasting*</dt>
            <dd className="font-semibold">{eur(tax, true)}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-2">
            <dt className="font-display text-lg font-semibold">{fuel === null ? "Totaal, zonder brandstof*" : "Totaal met jouw schatting*"}</dt>
            {/* Eerlijk totaal: ontbreken er prijzen, dan staat dat in het bedrag zelf ("€ 84 + 2 onbekend"), zodat
                het nooit volledig lijkt (UX-audit, implementatieplan) */}
            <dd className="text-right font-display text-2xl font-semibold" data-testid="trip-total">
              {fromPrice && <span className="block text-sm font-normal tracking-normal text-muted">vanaf</span>}
              {eur(total, true)}
              {unknownPriceStops > 0 && <span className="text-lg text-muted"> + {unknownPriceStops} onbekend</span>}
              {costs.listed.length > 0 && <span className="block text-sm font-normal tracking-normal text-muted">+ toeslagen, niet meegeteld</span>}
            </dd>
          </div>
        </dl>
        <p className="mt-2 text-sm text-muted">
          * Berekend met jouw uitgangspunten hieronder. Noemt een plek zelf een bedrag voor de toeristenbelasting, dan
          rekenen we met dat bedrag en niet met jouw schatting. Gratis plekken en plekken waar de belasting al in de prijs
          zit tellen niet mee. Toeslagen per persoon tellen mee voor {pluralize(Math.max(1, Math.round(settings.persons)), "persoon", "personen")}.
        </p>
        {(assumed.length > 0 || fromNote) && (
          <div className="mt-3 rounded-lg bg-sunken p-3 text-sm" data-testid="assumptions">
            <p className="font-semibold">Zo hebben we gerekend</p>
            {fromNote && <p className="mt-0.5 text-ink-2">{fromNote}</p>}
            {assumed.length > 0 && (
              <ul className="mt-2 space-y-1.5">
                {assumed.map(({ index, extras }) => (
                  <li key={stops[index].slug}>
                    <span className="font-semibold">{stops[index].name}:</span>{" "}
                    <span className="text-ink-2">{extras.map(assumedText).join("; ")}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {costs.listed.length > 0 && (
          <div className="mt-3 rounded-lg bg-sunken p-3 text-sm" data-testid="surcharges">
            <p className="font-semibold">+ toeslagen, niet meegeteld</p>
            <p className="mt-0.5 text-ink-2">{surchargeNote(costs.listed.flatMap((l) => l.extras))}</p>
            <ul className="mt-2 space-y-1.5">
              {costs.listed.map(({ index, extras }) => (
                <li key={stops[index].slug}>
                  <span className="font-semibold">{stops[index].name}:</span>{" "}
                  <span className="text-ink-2">{extras.map((x) => `${x.label.toLowerCase()} ${extraLabel(x)}`).join(", ")}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {notice && (
          <p className="mt-2 text-sm text-alert" data-testid="route-notice">
            {notice}
          </p>
        )}
        {route && wantsVehicle && route.vehicleApplied === false && (
          <p className="mt-2 text-sm text-muted" data-testid="vehicle-not-applied">
            De routeplanner rekent nu zonder je camper ({vehicleDims}). Let zelf op lage bruggen en gewichtsgrenzen.
          </p>
        )}
        {route && avoids && route.avoidApplied === false && (
          <p className="mt-2 text-sm text-muted">Wat je wilt vermijden kon de routeplanner nu niet meenemen.</p>
        )}

        <details className="mt-4 rounded-lg bg-sunken p-4">
          <summary className="-my-2.5 cursor-pointer py-2.5 font-semibold">Uitgangspunten aanpassen</summary>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {(
              [
                ["litersPer100", "Verbruik (l/100 km)", 0.5],
                ["fuelPrice", "Brandstof (€/l)", 0.01],
                ["persons", "Personen", 1],
                ["touristTax", "Toeristenbelasting p.p.", 0.1],
              ] as const
            ).map(([k, label, step]) => (
              <label key={k} className="block">
                <span className="mb-1 block text-sm font-semibold">{label}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  step={step}
                  min={0}
                  value={settings[k]}
                  onChange={(e) => onSettings({ ...settings, [k]: Number(e.target.value) || 0 })}
                  className="h-11 w-full rounded-lg border border-field bg-surface px-3"
                />
              </label>
            ))}
          </div>
        </details>

      </div>
      <Link href="/mijn-reis/statistieken" className="inline-flex h-11 items-center gap-2 font-semibold text-forest underline underline-offset-2">
        <Icon name="chart" size={18} /> Statistieken van je reis
      </Link>
    </>
  );
}
