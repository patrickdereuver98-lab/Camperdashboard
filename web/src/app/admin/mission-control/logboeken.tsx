"use client";

import { useState } from "react";
import { Badge, Empty, ErrorNote, Loading, db, secondary, useQuery, when } from "../ui";
import { table, td, th, wrap } from "./tabel";

// Mission Control, tabblad Logboeken: admin_logs (API-checks, cron, synchronisaties, scrapers, deploys).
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

export function SystemLogs() {
  const [kind, setKind] = useState("");
  const [onlyFailed, setOnlyFailed] = useState(false);
  const { data, error, loading, reload } = useQuery(() => {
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
      {loading && !rows.length ? (
        <Loading />
      ) : !rows.length ? (
        <Empty title="Geen regels">{kind || onlyFailed ? "Niets gevonden met dit filter." : "De API-checks draaien elke 10 minuten."}</Empty>
      ) : (
        <div className={wrap} role="region" aria-label="Logregels" tabIndex={0}>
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
