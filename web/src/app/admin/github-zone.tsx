"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { prUrl } from "@/lib/autopilot";
import { CI_LABEL, GRENS_REGELS, MERGE_LABEL, regels, standLeeftijd, type GithubPull, type GithubStandData } from "@/lib/github-stand";
import { Dot, Panel, ago } from "./dashboard-parts";
import { ErrorNote, db, useQuery } from "./ui";

/**
 * A5 (backlog 28, besluit Patrick 11 december 2026): open PR's, deploys en Dependabot uit GitHub, als momentopname die de
 * bewaker elk uur schrijft (web/scripts/github-stand.mjs). Geen token in de browser of een Edge Function. De leeftijd
 * staat erbij; een oude momentopname is grijs. Wat GitHub niet gaf, blijft leeg met de reden.
 */

const nf = new Intl.NumberFormat("nl-NL");
const VERVERS_MS = 60_000;

export function GithubZone() {
  const { data, error, reload } = useQuery(() => db().rpc("admin_github_stand"), []);
  const [klok, setKlok] = useState(0);

  useEffect(() => {
    const t = setInterval(() => (setKlok(Date.now()), document.visibilityState === "visible" && reload()), VERVERS_MS);
    return () => clearInterval(t);
  }, [reload]);

  const d = data as GithubStandData | null;
  // Lukt het verversen niet, dan blijft de oude data staan: dan telt de klok van de browser, zodat "oud" toch komt
  const now = d ? (error && klok ? klok : new Date(d.generated_at).getTime()) : 0;
  const leeftijd = d?.opgehaald_at ? standLeeftijd(d.opgehaald_at, now) : null;
  const s = d?.stand ?? null;
  const oud = leeftijd?.oud ?? false;

  return (
    <Panel
      title="GitHub"
      action={
        leeftijd && (
          <span className={`text-sm ${oud ? "font-semibold text-muted" : "text-muted"}`}>
            {leeftijd.tekst}
            {oud ? " (oud)" : ""}
          </span>
        )
      }
    >
      {error && (
        <div className="px-4 py-3">
          <ErrorNote message={/admin_github_stand/.test(error) ? "De GitHub-stand staat nog niet live in de database (migratie 20261211140000)." : error} />
        </div>
      )}
      {d && !s && (
        <p className="px-4 py-8 text-muted">
          Nog geen momentopname. De bewaker schrijft hem elk uur met <code className="font-mono">web/scripts/github-stand.mjs</code>.
        </p>
      )}
      {s && (
        <div className={oud ? "text-muted grayscale" : ""} data-oud={oud || undefined}>
          {oud && (
            <p className="border-b border-line px-4 py-2 text-sm">
              Deze stand is ouder dan drie uur: de bewaker heeft hem niet ververst. Kijk op GitHub voor de actuele stand.
            </p>
          )}
          <Kop>Open PR&apos;s{s.pulls ? ` (${s.pulls.length})` : ""}</Kop>
          {s.pulls === null ? (
            <Leeg>Niet opgehaald.</Leeg>
          ) : s.pulls.length ? (
            <ul className="divide-y divide-line">
              {s.pulls.map((p) => (
                <PullRij key={p.nummer} p={p} now={now} oud={oud} />
              ))}
            </ul>
          ) : (
            <Leeg>Geen open PR&apos;s.</Leeg>
          )}

          <Kop>Laatste deploys naar productie</Kop>
          {s.deploys === null ? (
            <Leeg>Niet opgehaald.</Leeg>
          ) : s.deploys.length ? (
            <ul className="divide-y divide-line">
              {s.deploys.map((x) => (
                <li key={x.sha + x.at} className="flex flex-wrap items-center gap-x-3 px-4 py-2 text-sm">
                  <Dot tone={oud ? "off" : x.stand === "success" ? "ok" : x.stand === "failure" || x.stand === "error" ? "bad" : "off"} />
                  <span className="font-mono">{x.sha}</span>
                  <span className="text-ink-2">{x.stand === "success" ? "gelukt" : x.stand ?? "stand onbekend"}</span>
                  <span className="ml-auto text-muted">{ago(x.at, now)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Leeg>Geen deploys gevonden.</Leeg>
          )}

          <Kop>Dependabot</Kop>
          <p className="px-4 py-2 text-sm">
            {s.dependabot?.meldingen
              ? `${nf.format(s.dependabot.meldingen.open)} open meldingen (kritiek ${s.dependabot.meldingen.kritiek}, hoog ${s.dependabot.meldingen.hoog}, middel ${s.dependabot.meldingen.middel}, laag ${s.dependabot.meldingen.laag}).`
              : `Meldingen: ${s.dependabot?.reden ?? "niet opgehaald"}.`}{" "}
            {s.pulls && `Open PR's van Dependabot: ${s.pulls.filter((p) => p.dependabot).length}.`}
          </p>

          {s.fouten.length > 0 && (
            <details className="border-t border-line px-4 py-2 text-sm">
              <summary className="-my-2 cursor-pointer py-2 font-semibold text-ink-2">Niet opgehaald ({s.fouten.length})</summary>
              <ul className="mt-1 space-y-0.5">
                {s.fouten.map((f, n) => (
                  <li key={n}>
                    <span className="font-mono">{f.bron}</span>: {f.reden}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </Panel>
  );
}

function Kop({ children }: { children: React.ReactNode }) {
  return <h4 className="border-b border-line bg-sunken/60 px-4 py-1.5 text-sm font-semibold text-ink-2">{children}</h4>;
}

function Leeg({ children }: { children: React.ReactNode }) {
  return <p className="px-4 py-3 text-sm text-muted">{children}</p>;
}

function PullRij({ p, now, oud }: { p: GithubPull; now: number; oud: boolean }) {
  const ci = p.ci ? CI_LABEL[p.ci] : null;
  const n = regels(p);
  return (
    <li className="px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <Dot tone={oud || !ci ? "off" : ci.tone} />
        <span className="font-semibold">{ci?.label ?? "CI onbekend"}</span>
        <span className="text-ink-2">{p.mergeable ? (MERGE_LABEL[p.mergeable] ?? p.mergeable) : "merge-stand onbekend"}</span>
        {p.concept && <span className="rounded-sm bg-sunken px-1.5 text-ink-2">concept</span>}
        <span className="ml-auto text-muted">{ago(p.aangemaakt, now)}</span>
      </div>
      <p className="mt-1 font-semibold">
        <a href={prUrl(p.nummer)} target="_blank" rel="noopener noreferrer" className="-my-2 inline-flex items-baseline gap-1 py-2 text-forest underline">
          #{p.nummer}
          <Icon name="external" size={14} />
        </a>{" "}
        {p.titel}
      </p>
      <div className="mt-0.5 flex flex-wrap gap-x-4 text-sm text-muted">
        {n === null ? (
          <span>regels onbekend</span>
        ) : (
          <span className={n > GRENS_REGELS && !oud ? "font-semibold text-ember" : ""}>
            +{nf.format(p.toegevoegd ?? 0)} −{nf.format(p.verwijderd ?? 0)} ({nf.format(n)} regels{n > GRENS_REGELS ? `, boven ${GRENS_REGELS}` : ""})
          </span>
        )}
        {p.basis && <span>naar {p.basis}</span>}
        {p.branch && <span className="min-w-0 truncate font-mono">{p.branch}</span>}
      </div>
    </li>
  );
}
