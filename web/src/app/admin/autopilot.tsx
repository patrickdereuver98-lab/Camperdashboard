"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { type AutopilotData, type AutopilotRun, type RunStand, autopilotSummary, duur, prUrl, runStand } from "@/lib/autopilot";
import { Dot, Panel, ago } from "./dashboard-parts";
import { ErrorNote, db, useQuery } from "./ui";

/**
 * A10: wat de bouwers, de bewaker en de planner nu doen (verzoek Patrick, 8 december 2026). Eigen aanroep
 * public.admin_autopilot(), elke minuut opnieuw zolang het tabblad zichtbaar is, zodat een nieuwe run binnen een
 * minuut verschijnt zonder het hele dashboard te herladen.
 */

const STAND: Record<RunStand, { label: string; tone: "ok" | "warn" | "bad" | "busy"; text: string }> = {
  bezig: { label: "Bezig", tone: "busy", text: "text-lake" },
  stil: { label: "Geen melding", tone: "warn", text: "text-ember" },
  klaar: { label: "Klaar", tone: "ok", text: "text-forest" },
  vastgelopen: { label: "Vastgelopen", tone: "bad", text: "text-alert" },
};

const ROL: Record<string, string> = {
  bouwer: "Bouwer",
  bewaker: "Bewaker",
  planner: "Planner",
  kwaliteit: "Kwaliteitscontrole",
  briefing: "Briefing",
  orchestrator: "Orchestrator",
};

const STAP: Record<string, string> = { start: "Start", mijlpaal: "Stap", klaar: "Klaar", vastgelopen: "Vastgelopen" };

const ZICHTBAAR = 8;
const VERVERS_MS = 60_000;

export function AutopilotZone() {
  const { data, error, reload } = useQuery(() => db().rpc("admin_autopilot"), []);
  const [alles, setAlles] = useState(false);

  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") reload();
    }, VERVERS_MS);
    const zichtbaar = () => document.visibilityState === "visible" && reload();
    document.addEventListener("visibilitychange", zichtbaar);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", zichtbaar);
    };
  }, [reload]);

  const d = data as AutopilotData | null;
  const now = d ? new Date(d.generated_at).getTime() : 0;
  const s = d ? autopilotSummary(d.runs, now) : null;
  const runs = d ? (alles ? d.runs : d.runs.slice(0, ZICHTBAAR)) : [];

  return (
    <Panel
      title="Wat doen de bouwers"
      action={
        s && (
          <span className="text-sm text-muted" role="status">
            {s.bezig} bezig, vandaag {s.klaarVandaag} klaar
            {s.vastVandaag ? `, ${s.vastVandaag} vastgelopen` : ""}
            {s.stil ? `, ${s.stil} zonder melding` : ""}
          </span>
        )
      }
    >
      {error && (
        <div className="px-4 py-3">
          <ErrorNote message={/admin_autopilot/.test(error) ? "Het logboek van de autopilot staat nog niet live in de database (migratie 20261208200000)." : error} />
        </div>
      )}
      {d && !d.runs.length && (
        <p className="px-4 py-8 text-muted">
          Nog geen meldingen in de laatste 7 dagen. Elke run meldt start, stappen en uitkomst met <code className="font-mono">web/scripts/autopilot-log.mjs</code>.
        </p>
      )}
      {runs.length > 0 && (
        <ul className="divide-y divide-line">
          {runs.map((r) => (
            <RunRij key={r.run} r={r} now={now} />
          ))}
        </ul>
      )}
      {d && d.runs.length > ZICHTBAAR && (
        <div className="border-t border-line px-4 py-1">
          <button onClick={() => setAlles((a) => !a)} className="min-h-11 text-sm font-semibold text-forest underline" aria-expanded={alles}>
            {alles ? "Minder tonen" : `Alle ${d.runs.length} runs van deze week tonen`}
          </button>
        </div>
      )}
    </Panel>
  );
}

function RunRij({ r, now }: { r: AutopilotRun; now: number }) {
  const stand = runStand(r, now);
  const m = STAND[stand];
  const wanneer =
    stand === "bezig"
      ? `sinds ${duur(r.started_at, now)}`
      : stand === "stil"
        ? `laatste melding ${ago(r.last_at, now)}`
        : `${ago(r.last_at, now)}, duurde ${duur(r.started_at, new Date(r.last_at).getTime())}`;
  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Dot tone={m.tone} />
        <span className={`text-sm font-semibold ${m.text}`}>{m.label}</span>
        <span className="rounded-sm bg-sunken px-1.5 text-sm text-ink-2">{ROL[r.rol] ?? r.rol}</span>
        <span className="ml-auto text-sm text-muted">{wanneer}</span>
      </div>
      <p className="mt-1 font-semibold">{r.taak ?? "Taak nog niet gemeld"}</p>
      {r.last_bericht && <p className="mt-0.5 text-sm text-ink-2">{r.last_bericht}</p>}
      <div className="mt-1 flex flex-wrap items-center gap-x-4 text-sm">
        {r.branch && <span className="min-w-0 truncate font-mono text-muted">{r.branch}</span>}
        {r.pr && (
          <a href={prUrl(r.pr)} target="_blank" rel="noopener noreferrer" className="-my-3 inline-flex items-center gap-1 py-3 font-semibold text-forest underline">
            PR #{r.pr} <Icon name="external" size={14} />
          </a>
        )}
      </div>
      {r.stappen.length > 1 && (
        <details className="mt-1 text-sm">
          <summary className="-my-2 cursor-pointer py-2 font-semibold text-ink-2">Stappen ({r.stappen.length})</summary>
          <ol className="mt-1 space-y-1 border-l border-line pl-3">
            {r.stappen.map((st, n) => (
              <li key={n} className="flex gap-2">
                <span className="w-12 shrink-0 tabular-nums text-muted">
                  {new Date(st.at).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })}
                </span>
                <span className="min-w-0">
                  <span className="font-semibold">{STAP[st.stap] ?? st.stap}</span>
                  {st.bericht ? `: ${st.bericht}` : ""}
                </span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </li>
  );
}
