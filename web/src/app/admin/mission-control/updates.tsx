"use client";

import { Badge, Empty, ErrorNote, Loading, db, secondary, useQuery, when } from "../ui";
import { table, td, th, wrap } from "./tabel";

// Mission Control, tabblad Updates: de dependency-radar uit dependency_updates (Dependabot).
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

export function SystemUpdates() {
  const { data, error, loading, reload } = useQuery(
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
      {loading && !rows.length ? (
        <Loading />
      ) : !rows.length ? (
        <Empty title="Geen updates">Nog geen updates gemeld. Ze verschijnen zodra Dependabot een PR opent.</Empty>
      ) : (
        <div className={wrap} role="region" aria-label="Updates van pakketten" tabIndex={0}>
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
