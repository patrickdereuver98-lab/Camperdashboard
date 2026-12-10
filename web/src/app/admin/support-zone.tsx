"use client";

import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { MELDING_LIMIET, MELDING_PREFIX, MELDING_WERKDAGEN, OPEN_TICKET, SUPPORT_SOORTEN, meldingStand, type MeldingTicket } from "@/lib/admin-termijn";
import { Panel, ago } from "./dashboard-parts";
import { db, useQuery } from "./ui";

/**
 * A4 (sprintplan 8 december 2026, backlog taak 18): de Support-zone van de beheer-startpagina. Per soort het aantal en de
 * oudste, uit de wachtrijen van `admin_dashboard()` (geen extra aanroep). Alleen voor meldingen via Meld inhoud bestaat
 * een termijn ("uiterlijk binnen 5 werkdagen", /melden en voorwaarden §7); daarvoor één kleine vraag aan `tickets`
 * (hoogstens MELDING_LIMIET open meldingen, met de berichten om te zien of er al geantwoord is). Regels in src/lib/admin-termijn.ts.
 * De andere soorten krijgen geen "te laat" tot er een termijn is vastgelegd (P17).
 */

type Queue = { key: string; count: number; oldest: string | null };
type Incoming = { kind: string; at: string; title: string | null; detail: string | null; source: string | null };

const nf = new Intl.NumberFormat("nl-NL");
const SOORT = Object.fromEntries(SUPPORT_SOORTEN.map((s) => [s.key, s]));

export function SupportZone({ queues, incoming, now }: { queues: Queue[]; incoming: Incoming[]; now: number }) {
  const meldingen = useQuery(
    () =>
      db()
        .from("tickets")
        .select("created_at, subject, status, ticket_messages(author, internal)")
        .in("status", [...OPEN_TICKET])
        .like("subject", `${MELDING_PREFIX}%`)
        .order("created_at", { ascending: true })
        .limit(MELDING_LIMIET),
    // Opnieuw ophalen bij Vernieuwen (nieuwe generated_at), anders oude antwoorden tegen een nieuwe tijd (code-review A4)
    [now],
  );
  const rijenMeldingen = meldingen.data as unknown as MeldingTicket[] | null;
  const stand = rijenMeldingen ? meldingStand(rijenMeldingen, now) : null;
  const afgekapt = (rijenMeldingen?.length ?? 0) >= MELDING_LIMIET;

  const perKey = new Map(queues.map((q) => [q.key, q]));
  const rijen = SUPPORT_SOORTEN.map((s) => ({ ...s, q: perKey.get(s.key) ?? null }));
  const totaal = rijen.reduce((a, r) => a + (r.q?.count ?? 0), 0);
  const binnen = incoming.filter((i) => SOORT[i.kind]).slice(0, 5);

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <Panel title="Per soort" className="lg:col-span-7" action={<span className="text-sm text-muted">{nf.format(totaal)} open</span>}>
        <ul className="divide-y divide-line">
          {rijen.map((r) => {
            const n = r.q?.count ?? null;
            const teLaat = r.key === "support" && stand ? stand.teLaat : 0;
            return (
              <li key={r.key}>
                <Link href={r.href} className="flex min-h-14 items-center gap-3 px-4 py-2.5 hover:bg-sunken/60">
                  <span className={`hidden h-9 w-9 shrink-0 place-items-center rounded-md sm:grid ${n ? "bg-forest-tint text-forest" : "bg-sunken text-muted"}`}>
                    <Icon name={r.icon as IconName} size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 font-semibold">
                      {r.label}
                      {teLaat > 0 && (
                        <span className="rounded-sm bg-alert-tint px-1.5 text-sm text-alert">
                          {nf.format(teLaat)} te laat
                        </span>
                      )}
                    </span>
                    <span className="block text-sm text-muted">
                      {n === null ? "Geen telling in het dashboard" : n ? `Oudste ${ago(r.q!.oldest, now)}` : r.hint}
                    </span>
                    {r.key === "support" && <MeldingRegel stand={stand} fout={meldingen.error} now={now} afgekapt={afgekapt} />}
                  </span>
                  <span className={`shrink-0 font-display text-h3 font-semibold tabular-nums ${n ? "" : "text-muted"}`}>{n === null ? "–" : nf.format(n)}</span>
                  <Icon name="chevronRight" size={18} className="shrink-0 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel title="Laatst binnen" className="lg:col-span-5">
        {binnen.length ? (
          <ul className="divide-y divide-line">
            {binnen.map((i, n) => {
              const s = SOORT[i.kind];
              return (
                <li key={n}>
                  <Link href={s.href} className="flex items-start gap-3 px-4 py-2.5 hover:bg-sunken/60">
                    <Icon name={s.icon as IconName} size={18} className="mt-0.5 shrink-0 text-forest" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{i.title ?? "Zonder titel"}</span>
                      <span className="block truncate text-sm text-muted">{[s.label, i.detail, i.source].filter(Boolean).join(" · ")}</span>
                    </span>
                    <span className="shrink-0 text-sm text-muted">{ago(i.at, now)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="flex items-center gap-2 px-4 py-8 text-muted">
            <Icon name="check" size={18} className="text-forest" /> Niets open binnengekomen.
          </p>
        )}
      </Panel>
    </div>
  );
}

/** Stand van de meldingen via Meld inhoud onder de regel Vragen en meldingen. Zonder gegevens geen termijn, wel de reden. */
function MeldingRegel({ stand, fout, now, afgekapt }: { stand: ReturnType<typeof meldingStand> | null; fout: string | null; now: number; afgekapt: boolean }) {
  if (fout) return <span className="block text-sm text-muted">Termijn van meldingen niet op te halen</span>;
  if (!stand) return null;
  if (!stand.open) return <span className="block text-sm text-muted">Geen open meldingen via Meld inhoud</span>;
  const zin = stand.onbeantwoord
    ? `${nf.format(stand.onbeantwoord)} ${stand.onbeantwoord === 1 ? "melding" : "meldingen"} zonder antwoord, oudste ${ago(stand.oudsteOnbeantwoord, now)}`
    : `${nf.format(stand.open)} ${stand.open === 1 ? "melding" : "meldingen"}, alle beantwoord`;
  return (
    <span className={`block text-sm ${stand.teLaat ? "text-alert" : "text-ink-2"}`}>
      {zin} · antwoord binnen {MELDING_WERKDAGEN} werkdagen
      {afgekapt && ` · alleen de oudste ${MELDING_LIMIET} geteld`}
    </span>
  );
}
