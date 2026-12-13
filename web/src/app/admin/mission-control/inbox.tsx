"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Chip } from "@/components/chip";
import { errorMessage } from "@/lib/supabase-browser";
import { groupUpdates } from "@/lib/update-triage";
import { Badge, Empty, ErrorNote, Loading, danger, db, primary, secondary, useQueueCounts, useQuery, when } from "../ui";
import { BulkAfwijzen } from "./bulk-afwijzen";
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
  places: { name: string; slug: string; status?: string } | null;
};

const FIELD_LABEL: Record<string, string> = { verified_at: "bevestigt gegevens" };
const SOURCE_TONE: Record<string, "green" | "yellow" | "neutral" | "road"> = { eigenaar: "green", "mail (onbevestigd)": "yellow", "ai-lezer": "road", "google-review": "road", "google-api": "road" };

type Advies = { advies: string; reden: string; bewijs: string | null };
const ADVIES_TOON: Record<string, "red" | "green" | "yellow"> = { afwijzen: "red", "goedkeuren na blik": "green", nakijken: "yellow" };
const ADVIES_KEUZE = ["afwijzen", "goedkeuren na blik", "nakijken"];
const WEEK = 7 * 864e5;
// Plekstatus: een voorstel voor een concept of verborgen plek verandert niets wat een bezoeker ziet (backlog 90)
const PLEK_STATUS = [
  { key: "published", label: "gepubliceerd" },
  { key: "draft", label: "concept" },
  { key: "hidden", label: "verborgen" },
] as const;

function scoreTone(s: number | null) {
  return s === null ? "neutral" : s >= 70 ? "green" : s >= 40 ? "yellow" : "red";
}

export function TriageInbox() {
  const [plekStatus, setPlekStatus] = useState<string | null>(null);
  const { data, error, loading, reload } = useQuery(
    () => {
      // Met een gekozen plekstatus filtert de database (inner join), zodat het filter over alle open voorstellen gaat en niet alleen over de eerste 200
      const select =
        "id, field_changed, old_value, new_value, source, submission_id, owner_reply_id, reading_id, quote, source_url, ai_score, ai_advice, created_at, " +
        (plekStatus ? "places!inner(name, slug, status)" : "places(name, slug, status)");
      const q = db().from("updates_queue").select(select).eq("status", "pending");
      return (plekStatus ? q.eq("places.status", plekStatus) : q).order("created_at").limit(200);
    },
    [plekStatus],
  );
  // Aantal open voorstellen per plekstatus, onafhankelijk van het gekozen filter
  const { data: tellers } = useQuery(
    async () => {
      const counts = await Promise.all(
        PLEK_STATUS.map((s) =>
          db().from("updates_queue").select("id, places!inner(status)", { count: "exact", head: true }).eq("status", "pending").eq("places.status", s.key),
        ),
      );
      return { data: counts.map((c) => c.count), error: counts.find((c) => c.error)?.error ?? null };
    },
    [],
  );
  const updates = (data ?? []) as unknown as Update[];
  const { reload: reloadCounts } = useQueueCounts();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [adviezen, setAdviezen] = useState<Record<string, Advies> | null>(null);
  const [adviesFout, setAdviesFout] = useState<string | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const [oud, setOud] = useState(false);
  const [nu, setNu] = useState(() => Date.now());

  // Het advies is een volgorde, geen besluit (R61): de route leest alleen en de knoppen werken zoals altijd
  const laadAdvies = useCallback(async () => {
    setAdviesFout(null);
    setNu(Date.now());
    try {
      const token = (await db().auth.getSession()).data.session?.access_token;
      const res = await fetch("/api/admin/triage-advies", { headers: { Authorization: `Bearer ${token ?? ""}` }, cache: "no-store" });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? `Fout ${res.status}`);
      setAdviezen(((await res.json()) as { advies: Record<string, Advies> }).advies);
    } catch (e) {
      setAdviesFout(errorMessage(e));
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- laden bij het openen van het tabblad
    void laadAdvies();
  }, [laadAdvies]);

  const alle = groupUpdates(updates);
  const adviesVan = (r: (typeof alle)[number]) => adviezen?.[r.id];
  const rows = alle.filter(
    (r) => (!filter || adviesVan(r)?.advies === filter) && (!oud || nu - Date.parse(r.created_at) > WEEK),
  );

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
          {rows.length === alle.length ? `${alle.length} open.` : `${rows.length} van ${alle.length} open.`} Accepteer zet de waarde in de plek met het merkteken van beheer; het AI-advies is alleen een hulpmiddel.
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
        <button className={secondary} onClick={() => { reload(); void laadAdvies(); }}>Vernieuwen</button>
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter op advies en leeftijd">
        <Chip pressed={filter === null} onClick={() => setFilter(null)}>Alle</Chip>
        {ADVIES_KEUZE.map((a) => (
          <Chip key={a} pressed={filter === a} onClick={() => setFilter(filter === a ? null : a)}>
            {a}{adviezen ? ` (${alle.filter((r) => adviesVan(r)?.advies === a).length})` : ""}
          </Chip>
        ))}
        <Chip pressed={oud} onClick={() => setOud(!oud)}>Ouder dan 7 dagen</Chip>
        <p className="text-sm text-ink-2">Het advies is een volgorde, geen besluit. Jij beslist.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter op plekstatus">
        <Chip pressed={plekStatus === null} onClick={() => setPlekStatus(null)}>Alle plekken</Chip>
        {PLEK_STATUS.map((s, i) => (
          <Chip key={s.key} pressed={plekStatus === s.key} onClick={() => setPlekStatus(plekStatus === s.key ? null : s.key)}>
            {s.label}{typeof tellers?.[i] === "number" ? ` (${tellers[i]})` : ""}
          </Chip>
        ))}
      </div>
      <BulkAfwijzen
        rows={rows}
        adviesVan={adviesVan}
        bezig={busy !== null}
        onBezig={(b) => setBusy(b ? "bulk" : null)}
        onKlaar={() => { reload(); reloadCounts(); }}
      />
      <ErrorNote message={error ?? err ?? adviesFout} />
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
                <th className={th}>AI</th><th className={th}>Advies</th><th className={th}>Triage</th><th className={th}>Binnen</th><th className={th}><span className="sr-only">Acties</span></th>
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
                  <td className={`${td} max-w-xs`}>
                    {adviesVan(r) ? (
                      <>
                        <Badge tone={ADVIES_TOON[adviesVan(r)!.advies] ?? "neutral"}>{adviesVan(r)!.advies}</Badge>
                        <p className="mt-1 text-xs text-ink-2">{adviesVan(r)!.reden}</p>
                        {adviesVan(r)!.bewijs && adviesVan(r)!.bewijs !== r.quote && <p className="mt-1 text-xs text-ink-2">&ldquo;{adviesVan(r)!.bewijs}&rdquo;</p>}
                      </>
                    ) : (
                      <span className="text-muted">{adviezen ? "Geen advies" : "Laden"}</span>
                    )}
                  </td>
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
