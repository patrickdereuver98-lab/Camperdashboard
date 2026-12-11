"use client";

import Link from "next/link";
import { useState } from "react";
import { errorMessage } from "@/lib/supabase-browser";
import { groupUpdates } from "@/lib/update-triage";
import { Badge, Empty, ErrorNote, Loading, danger, db, primary, secondary, useQueueCounts, useQuery, when } from "../ui";
import { show, table, td, th, wrap } from "./tabel";

// Mission Control, tabblad Triage Inbox: open voorstellen uit updates_queue met AI-advies, accepteren of afwijzen.
type Update = {
  id: string;
  field_changed: string;
  old_value: unknown;
  new_value: unknown;
  source: string;
  submission_id: string | null;
  owner_reply_id: string | null;
  reading_id: string | null;
  quote: string | null;
  source_url: string | null;
  ai_score: number | null;
  ai_advice: string | null;
  created_at: string;
  places: { name: string; slug: string } | null;
};

const FIELD_LABEL: Record<string, string> = { verified_at: "bevestigt gegevens" };
const SOURCE_TONE: Record<string, "green" | "yellow" | "neutral" | "road"> = { eigenaar: "green", "mail (onbevestigd)": "yellow", "ai-lezer": "road", "google-review": "road", "google-api": "road" };

function scoreTone(s: number | null) {
  return s === null ? "neutral" : s >= 70 ? "green" : s >= 40 ? "yellow" : "red";
}

export function TriageInbox() {
  const { data, error, loading, reload } = useQuery(
    () =>
      db()
        .from("updates_queue")
        .select("id, field_changed, old_value, new_value, source, submission_id, owner_reply_id, reading_id, quote, source_url, ai_score, ai_advice, created_at, places(name, slug)")
        .eq("status", "pending")
        .order("created_at")
        .limit(200),
    [],
  );
  const updates = (data ?? []) as unknown as Update[];
  const rows = groupUpdates(updates);
  const { reload: reloadCounts } = useQueueCounts();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function evaluate(id: string) {
    const token = (await db().auth.getSession()).data.session?.access_token;
    const res = await fetch("/api/admin/evaluate-update", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token ?? ""}` },
      body: JSON.stringify({ id }),
    });
    if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? `Fout ${res.status}`);
  }

  async function run(id: string, action: () => PromiseLike<{ error: unknown }> | Promise<void>) {
    setBusy(id);
    setErr(null);
    try {
      const out = await action();
      if (out && out.error) setErr(errorMessage(out.error));
    } catch (e) {
      setErr(errorMessage(e));
    }
    setBusy(null);
    reload();
    reloadCounts();
  }

  async function evaluateAll() {
    setBusy("alle");
    setErr(null);
    for (const r of updates.filter((r) => r.ai_score === null)) {
      try {
        await evaluate(r.id);
      } catch (e) {
        setErr(errorMessage(e));
        break;
      }
    }
    setBusy(null);
    reload();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-sm text-ink-2">
          {rows.length} open. Accepteer zet de waarde in de plek met het merkteken van beheer; het AI-advies is alleen een hulpmiddel.
          Bron &quot;mail (onbevestigd)&quot; komt van een ander adres dan dat van de plek: controleer het eerst bij de eigenaar.
          Bron &quot;ai-lezer&quot; is een tweede lezing van de website: het citaat staat letterlijk op de bronpagina, maar kijk
          of het over campers gaat. Bron &quot;google-review&quot; komt uit reviews van Google: minstens twee verschillende
          reviews zeggen hetzelfde, maar het is een bezoeker en geen eigenaar. Controleer het bij twijfel op de website.
          Bron &quot;google-api&quot; komt uit de velden van Google Maps (website, telefoon, honden, toilet): wij wisten het niet,
          of bij honden zegt Google iets anders. Het is geen eigenaar: controleer het bij twijfel op de website van de plek.
        </p>
        <button className={secondary} onClick={evaluateAll} disabled={busy !== null || !updates.some((r) => r.ai_score === null)}>
          {busy === "alle" ? "Bezig…" : "AI-check voor alles zonder score"}
        </button>
        <button className={secondary} onClick={reload}>Vernieuwen</button>
      </div>
      <ErrorNote message={error ?? err} />
      {loading && !rows.length ? (
        <Loading />
      ) : !rows.length ? (
        <Empty title="Niets te beoordelen">Er staan geen voorstellen open.</Empty>
      ) : (
        <div className={wrap}>
          <table className={table}>
            <thead className="border-b border-line">
              <tr>
                <th className={th}>Plek</th><th className={th}>Bron</th><th className={th}>Veld</th><th className={th}>Oud</th><th className={th}>Nieuw</th>
                <th className={th}>AI</th><th className={th}>Advies</th><th className={th}>Binnen</th><th className={th}><span className="sr-only">Acties</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-line last:border-0">
                  <td className={td}>
                    {r.places ? <Link href={`/plek/${r.places.slug}`} target="_blank" className="font-semibold text-forest underline">{r.places.name}</Link> : "?"}
                  </td>
                  <td className={td}><Badge tone={SOURCE_TONE[r.source] ?? "neutral"}>{r.source}</Badge></td>
                  <td className={`${td} font-mono`}>{r.fields.map((f) => FIELD_LABEL[f.field_changed] ?? f.field_changed).join(" + ")}</td>
                  <td className={`${td} text-muted`}>{r.fields.map((f) => show(f.old_value)).join(", ")}</td>
                  <td className={`${td} max-w-sm`}>
                    <span className="font-semibold">{r.fields.map((f) => show(f.new_value)).join(", ")}</span>
                    <Evidence rows={r.fields} />
                  </td>
                  <td className={td}><Badge tone={scoreTone(r.ai_score)}>{r.ai_score ?? "–"}</Badge></td>
                  <td className={`${td} max-w-xs text-ink-2`}>{r.ai_advice ?? ""}</td>
                  <td className={`${td} whitespace-nowrap text-muted`}>{when(r.created_at)}</td>
                  <td className={`${td} whitespace-nowrap`}>
                    <div className="flex gap-1.5">
                      <button className={`${secondary} h-9 px-3`} disabled={busy !== null} onClick={() => run(r.id, () => evaluate(r.id))}>AI</button>
                      <button className={`${primary} h-9 px-3`} disabled={busy !== null} onClick={() => run(r.id, () => db().rpc("admin_apply_update", { p_id: r.id }))}>Accepteer</button>
                      <button className={`${danger} h-9 px-3`} disabled={busy !== null} onClick={() => run(r.id, () => db().rpc("admin_reject_update", { p_id: r.id }))}>Wijs af</button>
                    </div>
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

/** Citaat en bronpagina bij een voorstel van de AI-lezer (één keer per citaat) */
function Evidence({ rows }: { rows: Update[] }) {
  const seen = new Set<string>();
  const items = rows.filter((f) => f.quote && !seen.has(f.quote) && seen.add(f.quote));
  if (!items.length) return null;
  return (
    <>
      {items.map((f) => (
        <p key={f.id} className="mt-1 text-xs text-ink-2">
          &ldquo;{f.quote}&rdquo;{" "}
          {f.source_url && /^https?:\/\//.test(f.source_url) && (
            <a href={f.source_url} target="_blank" rel="noopener noreferrer" className="text-forest underline">
              bron
            </a>
          )}
        </p>
      ))}
    </>
  );
}
