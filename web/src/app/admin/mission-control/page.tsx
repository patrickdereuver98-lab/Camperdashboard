"use client";

import { useState } from "react";
import { Badge, Empty, ErrorNote, PageTitle, Segmented, db, secondary, useQuery, when } from "../ui";
import { TriageInbox } from "./inbox";
import { Candidates } from "./kandidaten";
import { table, td, th, wrap } from "./tabel";

type Tab = "inbox" | "kandidaten" | "logs" | "updates";

/**
 * Mission Control: Triage Inbox (updates van gebruikers en de AI-lezer met AI-advies), Kandidaten (mogelijke nieuwe
 * plekken uit officiële bekendmakingen), Logboeken (API's, cron, scrapers) en de update-radar (Dependabot). Marketing staat apart op /admin/marketing. Alleen voor rol admin: de database (RLS, has_admin_role) geeft anderen lege lijsten.
 */
export default function MissionControl() {
  const [tab, setTab] = useState<Tab>("inbox");
  const role = useQuery(() => db().rpc("has_admin_role"), []);
  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <PageTitle title="Mission Control" />
      {role.data === false && (
        <ErrorNote message="Alleen accounts met de rol admin zien Mission Control. Je rol is support of gebruiker." />
      )}
      <Segmented
        label="Onderdeel"
        value={tab}
        onChange={setTab}
        options={[
          { value: "inbox", label: "Triage Inbox" },
          { value: "kandidaten", label: "Kandidaten" },
          { value: "logs", label: "Logboeken" },
          { value: "updates", label: "Updates" },
        ]}
      />
      {tab === "inbox" && <TriageInbox />}
      {tab === "kandidaten" && <Candidates />}
      {tab === "logs" && <SystemLogs />}
      {tab === "updates" && <SystemUpdates />}
    </div>
  );
}

// ── Logboeken ────────────────────────────────────────────────────────────────────────────────────────────────────────
type Log = {
  id: number;
  ts: string;
  kind: string;
  source: string;
  status: "ok" | "failed" | "warn" | "pending";
  message: string | null;
  http_status: number | null;
  duration_ms: number | null;
};

const STATUS_TONE = { ok: "green", failed: "red", warn: "yellow", pending: "neutral" } as const;
const STATUS_LABEL = { ok: "OK", failed: "Mislukt", warn: "Let op", pending: "Bezig" } as const;

function SystemLogs() {
  const [kind, setKind] = useState("");
  const [onlyFailed, setOnlyFailed] = useState(false);
  const { data, error, reload } = useQuery(() => {
    let q = db().from("admin_logs").select("id, ts, kind, source, status, message, http_status, duration_ms").order("ts", { ascending: false }).limit(300);
    if (kind) q = q.eq("kind", kind);
    if (onlyFailed) q = q.eq("status", "failed");
    return q;
  }, [kind, onlyFailed]);
  const rows = (data ?? []) as Log[];

  // Laatste afgeronde check per API: de stand van nu
  const latest = new Map<string, Log>();
  for (const r of rows) if (r.kind === "api" && r.status !== "pending" && !latest.has(r.source)) latest.set(r.source, r);

  return (
    <div className="space-y-3">
      {latest.size > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Stand van de API's">
          {[...latest.values()].map((r) => (
            <li key={r.source}>
              <Badge tone={STATUS_TONE[r.status]}>
                {r.source} {r.status === "ok" ? `${r.duration_ms ?? "?"} ms` : STATUS_LABEL[r.status]}
              </Badge>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <select className="h-10 rounded-lg border border-field bg-surface px-2 text-sm" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Soort">
          <option value="">Alles</option>
          <option value="api">API-statussen</option>
          <option value="cron">Cron</option>
          <option value="sync">Synchronisaties (OSM, PDOK)</option>
          <option value="scraper">Scrapers</option>
          <option value="deploy">Updates</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={onlyFailed} onChange={(e) => setOnlyFailed(e.target.checked)} /> Alleen mislukt
        </label>
        <button className={`${secondary} ml-auto`} onClick={reload}>Vernieuwen</button>
      </div>
      <ErrorNote message={error} />
      {!rows.length ? (
        <Empty>Geen regels. De API-checks draaien elke 10 minuten.</Empty>
      ) : (
        <div className={wrap}>
          <table className={table}>
            <thead className="border-b border-line">
              <tr>
                <th className={th}>Tijd</th><th className={th}>Soort</th><th className={th}>Bron</th><th className={th}>Status</th>
                <th className={th}>HTTP</th><th className={th}>Duur</th><th className={th}>Bericht</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {rows.map((r) => (
                <tr key={r.id} className={`border-b border-line last:border-0 ${r.status === "failed" ? "bg-alert-tint" : ""}`}>
                  <td className={`${td} whitespace-nowrap text-muted`}>{when(r.ts)}</td>
                  <td className={td}>{r.kind}</td>
                  <td className={`${td} font-mono`}>{r.source}</td>
                  <td className={td}><Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge></td>
                  <td className={td}>{r.http_status ?? ""}</td>
                  <td className={td}>{r.duration_ms !== null ? `${r.duration_ms} ms` : ""}</td>
                  <td className={`${td} break-words text-ink-2`}>{r.message ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Updates (dependency-radar) ───────────────────────────────────────────────────────────────────────────────────────
type Dep = {
  id: string;
  package_name: string;
  version_from: string | null;
  version_to: string | null;
  update_type: string | null;
  category: "kritiek" | "aanbevolen" | "uitstellen";
  ai_advice: string | null;
  ai_model: string | null;
  status: "auto-merged" | "pending_review" | "rejected";
  pr_url: string | null;
  updated_at: string;
};

const CAT_TONE = { kritiek: "red", aanbevolen: "road", uitstellen: "neutral" } as const;
const DEP_STATUS = { "auto-merged": ["Automatisch samengevoegd", "green"], pending_review: ["Klik nodig", "yellow"], rejected: ["Afgewezen", "neutral"] } as const;

function SystemUpdates() {
  const { data, error, reload } = useQuery(
    () => db().from("dependency_updates").select("*").order("updated_at", { ascending: false }).limit(200),
    [],
  );
  const rows = (data ?? []) as Dep[];
  const open = rows.filter((r) => r.status === "pending_review").length;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-sm text-ink-2">
          {open} wacht{open === 1 ? "" : "en"} op een handmatige klik. Kritiek wordt alleen na groene CI automatisch samengevoegd, nooit bij een major-versie.
        </p>
        <button className={secondary} onClick={reload}>Vernieuwen</button>
      </div>
      <ErrorNote message={error} />
      {!rows.length ? (
        <Empty>Nog geen updates gemeld. Ze verschijnen zodra Dependabot een PR opent.</Empty>
      ) : (
        <div className={wrap}>
          <table className={table}>
            <thead className="border-b border-line">
              <tr>
                <th className={th}>Pakket</th><th className={th}>Versie</th><th className={th}>Categorie</th><th className={th}>Status</th>
                <th className={th}>Advies</th><th className={th}>Bijgewerkt</th><th className={th}>PR</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className={`border-b border-line last:border-0 ${r.status === "pending_review" ? "bg-ember-tint" : ""}`}>
                  <td className={`${td} font-mono`}>{r.package_name}</td>
                  <td className={`${td} whitespace-nowrap font-mono`}>
                    {r.version_from ?? "?"} → {r.version_to ?? "?"} {r.update_type && r.update_type !== "onbekend" && <span className="text-muted">({r.update_type})</span>}
                  </td>
                  <td className={td}><Badge tone={CAT_TONE[r.category]}>{r.category}</Badge></td>
                  <td className={td}><Badge tone={DEP_STATUS[r.status][1]}>{DEP_STATUS[r.status][0]}</Badge></td>
                  <td className={`${td} max-w-md text-ink-2`}>
                    {r.ai_advice ?? ""} {r.ai_model && <span className="text-muted">({r.ai_model})</span>}
                  </td>
                  <td className={`${td} whitespace-nowrap text-muted`}>{when(r.updated_at)}</td>
                  <td className={td}>
                    {r.pr_url && (
                      <a href={r.pr_url} target="_blank" rel="noreferrer" className="font-semibold text-forest underline">
                        {r.status === "pending_review" ? "Beoordelen" : "Bekijk"}
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
