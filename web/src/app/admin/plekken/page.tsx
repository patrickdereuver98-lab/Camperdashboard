"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/icons";
import { KIND_LABEL, PROVINCES } from "@/lib/types";
import { plekkenFilter, type BekendFilter, type PlekkenFilter } from "@/lib/admin-plekken-filter";
import { Badge, Empty, ErrorNote, Loading, PageTitle, Segmented, db, input, secondary, useQuery } from "../ui";
import { SUSPICIOUS_PREFILTER, suspiciousRows, type PriceRow } from "./price-review";
import { Editor } from "./editor";
import { Meter, PriceList } from "./onderdelen";
import type { ReviewRow, Row } from "./types";

const PAGE = 40;
const STATUS_LABEL: Record<Row["status"], string> = { published: "Online", draft: "Concept", hidden: "Verborgen" };
// useSearchParams vraagt een Suspense-grens (cacheComponents): de lijst wordt in de browser met de filters uit de link
// opgebouwd
export default function PlacesAdminPage() {
  return (
    <Suspense>
      <MetFilterUitLink />
    </Suspense>
  );
}

// A3 deel 2: de tegels op de beheer-startpagina openen deze lijst met een filter in de link. Een andere link (menu,
// terug en vooruit) begint opnieuw met de filters uit die link.
function MetFilterUitLink() {
  const params = useSearchParams();
  return <PlacesAdmin key={params.toString()} start={plekkenFilter(params)} />;
}

function PlacesAdmin({ start }: { start: PlekkenFilter }) {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState<"alle" | Row["status"]>(start.status);
  const [province, setProvince] = useState("");
  const [departure, setDeparture] = useState<BekendFilter>(start.vertrek);
  const [price, setPrice] = useState<BekendFilter>(start.prijs);
  const [view, setView] = useState(start.weergave);
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setTerm(q.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const { data, error, loading, reload } = useQuery(() => {
    let query = db()
      .from("places")
      .select("id,slug,name,town,province,kind,completeness,status,status_locked,website,departure,updated_at", { count: "exact" })
      .order("completeness", { ascending: false })
      .order("name")
      .range(page * PAGE, page * PAGE + PAGE - 1);
    if (term) query = query.or(`name.ilike.%${term.replace(/[%,()]/g, " ")}%,town.ilike.%${term.replace(/[%,()]/g, " ")}%`);
    if (status !== "alle") query = query.eq("status", status);
    if (province) query = query.eq("province", province);
    if (departure === "onbekend") query = query.is("departure", null);
    if (departure === "bekend") query = query.not("departure", "is", null);
    if (price === "onbekend") query = query.is("price_eur", null);
    if (price === "bekend") query = query.not("price_eur", "is", null);
    return query.then((r) => ({ data: { rows: r.data as Row[] | null, count: r.count ?? 0 }, error: r.error }));
  }, [term, status, province, departure, price, page]);

  const rows = data?.rows ?? [];
  const count = data?.count ?? 0;

  // Handmatig nakijken (B3, 31 oktober 2026): website ook met de stealth-lezer onleesbaar en nog niet door beheer
  // ingevuld. Deze staan bovenaan; de markering verdwijnt vanzelf zodra beheer een veld vastlegt.
  const review = useQuery(async () => {
    const r = await db().rpc("admin_manual_review");
    if (r.error || !r.data?.length) return { data: [] as ReviewRow[], error: r.error };
    const ids = r.data.map((x: { place_id: string }) => x.place_id);
    const p = await db().from("places").select("id,name,town").in("id", ids);
    const byId = new Map((p.data ?? []).map((x) => [x.id, x]));
    return {
      data: r.data.map((x: { place_id: string; reden: string }) => ({ ...x, name: byId.get(x.place_id)?.name ?? "", town: byId.get(x.place_id)?.town ?? null })),
      error: p.error,
    };
  }, []);

  // Verdachte nachtprijzen (R47): een camping onder € 8, of een vanaf-prijs ver onder het hoogste tarief. Vaak een
  // toeslag of prijs per persoon. Beheer kijkt het na in de bron; verborgen plekken tellen niet mee. Een prijs die beheer
  // heeft vastgezet telt als nagekeken en staat apart (B6).
  const prices = useQuery(async () => {
    const r = await db()
      .from("places")
      .select("id,name,town,kind,price_eur,price_note,beheer:sources->beheer")
      .neq("status", "hidden")
      .gt("price_eur", 0)
      .or(SUSPICIOUS_PREFILTER)
      .limit(1000);
    return { data: suspiciousRows((r.data ?? []) as PriceRow[]), error: r.error };
  }, []);
  const openPrices = (prices.data ?? []).filter((r) => !r.checked);
  const checkedPrices = (prices.data ?? []).filter((r) => r.checked);

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PageTitle title="Plekken" intro="Zoek een plek en pas gegevens aan. Het kernfeit is de vertrektijd: plekken zonder bekende vertrekregel staan hier te filteren." />
      <Segmented
        label="Weergave"
        value={view}
        onChange={setView}
        options={[
          { value: "plekken", label: "Alle plekken" },
          { value: "nakijken", label: "Handmatig nakijken", count: review.data?.length ?? 0 },
          { value: "prijzen", label: "Verdachte prijzen", count: openPrices.length },
        ]}
      />
      {view === "plekken" && (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_14rem_12rem_11rem]">
        <label className="flex h-12 items-center gap-2 rounded-lg border border-field bg-surface px-3 focus-within:border-forest focus-within:ring-2 focus-within:ring-forest">
          <Icon name="search" size={20} className="text-muted" />
          <span className="sr-only">Zoek op naam of plaats</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Zoek op naam of plaats" className="h-full flex-1 bg-transparent focus:outline-none" />
        </label>
        <select value={province} onChange={(e) => (setProvince(e.target.value), setPage(0))} className={input} aria-label="Provincie">
          <option value="">Alle provincies</option>
          {PROVINCES.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select value={departure} onChange={(e) => (setDeparture(e.target.value as typeof departure), setPage(0))} className={input} aria-label="Vertrekregel">
          <option value="alle">Elke vertrekregel</option>
          <option value="onbekend">Vertrekregel onbekend</option>
          <option value="bekend">Vertrekregel bekend</option>
        </select>
        <select value={price} onChange={(e) => (setPrice(e.target.value as BekendFilter), setPage(0))} className={input} aria-label="Nachtprijs">
          <option value="alle">Elke prijs</option>
          <option value="onbekend">Prijs onbekend</option>
          <option value="bekend">Prijs bekend</option>
        </select>
      </div>
      )}
      {view === "plekken" && <Segmented
        label="Status"
        value={status}
        onChange={(v) => (setStatus(v), setPage(0))}
        options={[
          { value: "alle", label: "Alle" },
          { value: "published", label: "Online" },
          { value: "draft", label: "Concept" },
          { value: "hidden", label: "Verborgen" },
        ]}
      />}
      <ErrorNote message={error ?? review.error ?? prices.error} />
      {view === "nakijken" && (review.data?.length ? (
        <section aria-labelledby="nakijken" className="rounded-lg border border-alert/40">
          <h2 id="nakijken" className="border-b border-line px-4 py-2 font-semibold">
            Handmatig nakijken ({review.data.length})
            <span className="block text-sm font-normal text-muted">Website ook met de stealth-lezer onleesbaar. Vul de gegevens zelf in of verberg de plek.</span>
          </h2>
          <ul className="max-h-80 divide-y divide-line overflow-y-auto">
            {review.data.map((r) => (
              <li key={r.place_id}>
                <button onClick={() => setEditing(r.place_id)} className="flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left hover:bg-sunken">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{r.name || "Naam onbekend"}</span>
                    <span className="block truncate text-sm text-muted">{r.town ?? "plaats onbekend"}: {r.reden}</span>
                  </span>
                  <Badge tone="red">Nakijken</Badge>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <Empty title="Niets na te kijken">{review.loading ? "Laden…" : "Geen plekken waarvan de website onleesbaar is."}</Empty>
      ))}
      {view === "prijzen" && (openPrices.length ? (
        <section className="rounded-lg border border-line" data-testid="suspicious-prices" aria-labelledby="prijzen">
          <h2 id="prijzen" className="border-b border-line px-4 py-2 font-semibold">
            Verdachte prijzen ({openPrices.length})
            <span className="block text-sm font-normal text-muted">Vaak een toeslag of prijs per persoon. Kijk de prijs na in de bron.</span>
          </h2>
          <PriceList rows={openPrices} onOpen={setEditing} />
        </section>
      ) : (
        !prices.error && <Empty title="Geen verdachte prijzen">{prices.loading ? "Laden…" : "Alle nachtprijzen lijken te kloppen of zijn nagekeken."}</Empty>
      ))}
      {view === "prijzen" && checkedPrices.length > 0 && (
        <details className="group rounded-lg border border-line" data-testid="checked-prices">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 py-2 font-semibold [&::-webkit-details-marker]:hidden">
            Nagekeken door beheer ({checkedPrices.length})
            <Icon name="chevronDown" size={16} className="transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" />
          </summary>
          <p className="px-4 pb-2 text-sm text-muted">
            Laag, maar zo staat het in de bron (vaak een plaatsprijs met een prijs per persoon erbij). Een nieuwe lezing wordt een voorstel in de Triage Inbox.
          </p>
          <PriceList rows={checkedPrices} onOpen={setEditing} />
        </details>
      )}
      {view === "plekken" && (loading ? <Loading /> : <p className="text-sm text-muted">{count.toLocaleString("nl-NL")} plekken</p>)}
      {view === "plekken" && !loading && rows.length === 0 ? (
        <Empty title="Geen plekken gevonden">Pas de zoekterm of de filters aan.</Empty>
      ) : view === "plekken" && (
        <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface outline-1 outline-line outline">
          {rows.map((r) => (
            <li key={r.id}>
              <button onClick={() => setEditing(r.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-sunken">
                <Meter value={r.completeness} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{r.name}</span>
                  <span className="block truncate text-sm text-muted">
                    {KIND_LABEL[r.kind as keyof typeof KIND_LABEL] ?? r.kind}, {r.town ?? "plaats onbekend"}
                    {r.province ? ` (${r.province})` : ""}
                    {r.departure ? "" : ", vertrekregel onbekend"}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <Badge tone={r.status === "published" ? "green" : r.status === "hidden" ? "red" : "neutral"}>{STATUS_LABEL[r.status]}</Badge>
                  {r.status_locked && <span className="text-sm text-muted">handmatig vast</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {view === "plekken" && <div className="flex items-center justify-between">
        <button className={secondary} disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Vorige</button>
        <span className="text-sm text-muted">Pagina {page + 1} van {Math.max(1, Math.ceil(count / PAGE))}</span>
        <button className={secondary} disabled={(page + 1) * PAGE >= count} onClick={() => setPage((p) => p + 1)}>Volgende</button>
      </div>}
      {editing && <Editor id={editing} onClose={() => setEditing(null)} onSaved={() => (reload(), review.reload(), prices.reload())} />}
    </div>
  );
}
