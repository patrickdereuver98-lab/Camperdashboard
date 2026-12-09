"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/icons";
import { Sheet } from "@/components/sheet";
import { eur } from "@/lib/format";
import { FIELD_LABEL, SOURCE_LABEL, formatHistoryValue, revertableIds, type HistoryRow } from "@/lib/place-history";
import { KIND_LABEL, PROVINCES } from "@/lib/types";
import { plekkenFilter, type BekendFilter, type PlekkenFilter } from "@/lib/admin-plekken-filter";
import { errorMessage, type Database } from "@/lib/supabase-browser";
import { Badge, Empty, ErrorNote, Loading, PageTitle, Segmented, db, input, primary, secondary, textarea, useQuery, when } from "../ui";
import { revalidatePlaces, SUSPICIOUS_PREFILTER, suspiciousRows, type PriceRow, type SuspiciousRow } from "./price-review";

type Row = {
  id: string;
  slug: string;
  name: string;
  town: string | null;
  province: string | null;
  kind: string;
  completeness: number;
  status: "draft" | "published" | "hidden";
  status_locked: boolean;
  website: string | null;
  departure: string | null;
  updated_at: string;
};

type Full = Row & Record<string, unknown>;
type ReviewRow = { place_id: string; reden: string; name: string; town: string | null };

const PAGE = 40;
const STATUS_LABEL = { published: "Online", draft: "Concept", hidden: "Verborgen" } as const;
const BOOLS = [
  ["power", "Stroom"],
  ["water", "Drinkwater"],
  ["dump_station", "Afvalwater lozen"],
  ["toilet", "Toilet"],
  ["shower", "Douche"],
  ["wifi", "Wifi"],
  ["dogs", "Honden toegestaan"],
  ["open_all_year", "Hele jaar open"],
  ["reservation", "Reserveren mogelijk"],
  ["tourist_tax_included", "Toeristenbelasting inbegrepen"],
] as const;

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

function PriceList({ rows, onOpen }: { rows: SuspiciousRow[]; onOpen: (id: string) => void }) {
  return (
    <ul className="divide-y divide-line">
      {rows.map((r) => (
        <li key={r.id}>
          <button onClick={() => onOpen(r.id)} className="flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left hover:bg-sunken">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{r.name}</span>
              <span className="block truncate text-sm text-muted">{r.town ?? "plaats onbekend"}: {r.reason}</span>
            </span>
            <Badge tone={r.checked ? "green" : "yellow"}>{eur(r.price_eur)}</Badge>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Meter({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  // Groen vanaf de standaard-publicatiedrempel (0,45; instelbaar in Beheer, Instellingen)
  const color = value >= 0.45 ? "text-forest" : "text-muted";
  return (
    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sunken font-display text-sm font-semibold tabular-nums ${color}`} title={`${pct}% compleet`}>
      {pct}
    </span>
  );
}

function Editor({ id, onClose, onSaved }: { id: string; onClose: () => void; onSaved: () => void }) {
  const [place, setPlace] = useState<Full | null>(null);
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    // Snel naar een andere plek: het antwoord van de vorige mag de nieuwe niet overschrijven
    let live = true;
    db().from("places_beheer").select("*").eq("id", id).single().then(({ data, error }) => {
      if (!live) return;
      if (error) setErr(errorMessage(error));
      else setPlace(data as Full);
    });
    return () => {
      live = false;
    };
  }, [id, version]);

  const v = (k: string) => (k in draft ? draft[k] : place?.[k]);
  const set = (k: string, value: unknown) => setDraft((d) => ({ ...d, [k]: value }));
  const text = (k: string) => (v(k) as string | number | null) ?? "";
  const num = (s: string) => (s.trim() === "" ? null : Number(s.replace(",", ".")));

  async function save() {
    if (!Object.keys(draft).length) return onClose();
    setBusy(true);
    setErr(null);
    // Handmatig ingevulde velden markeren: de pipeline overschrijft ze dan nooit. De server voegt ze samen met wat er
    // al staat, zodat een scrape die intussen draaide zijn eigen gegevens in `sources` houdt.
    const fields = Object.keys(draft).filter((k) => !["status", "status_locked"].includes(k));
    if (fields.length) {
      const { error } = await db().rpc("admin_mark_beheer", { p_place_id: id, p_fields: fields });
      if (error) {
        setBusy(false);
        return setErr(errorMessage(error));
      }
    }
    // De velden komen uit de editor hieronder, met dezelfde namen als de kolommen
    const { error } = await db().from("places").update(draft as Database["public"]["Tables"]["places"]["Update"]).eq("id", id);
    setBusy(false);
    if (error) return setErr(errorMessage(error));
    // De site laat de nieuwe gegevens meteen zien; lukt dat niet, dan verloopt de cache vanzelf
    void db()
      .auth.getSession()
      .then(({ data }) => revalidatePlaces(data.session?.access_token))
      .catch(() => {});
    onSaved();
    onClose();
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={place?.name ?? "Plek"}
      footer={
        <div className="flex gap-2">
          <button className={`${secondary} flex-1`} onClick={onClose}>Annuleren</button>
          <button className={`${primary} flex-1`} onClick={save} disabled={busy || !place}>{busy ? "Opslaan…" : "Opslaan"}</button>
        </div>
      }
    >
      {!place ? (
        <ErrorNote message={err} />
      ) : (
        <div className="space-y-5 pb-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Badge tone="road">{Math.round(place.completeness * 100)}% compleet</Badge>
            <span className="text-muted">bijgewerkt {when(place.updated_at)}</span>
            <a href={`/plek/${place.slug}`} target="_blank" rel="noreferrer" className="font-semibold text-forest underline">Bekijk op de site</a>
          </div>

          <fieldset className="space-y-3 rounded-xl bg-sunken p-4">
            <legend className="sr-only">Publicatie</legend>
            <label className="flex items-center justify-between gap-3">
              <span className="font-semibold">Status</span>
              <select className={`${input} w-44`} value={String(v("status"))} onChange={(e) => (set("status", e.target.value), set("status_locked", true))}>
                <option value="published">Online</option>
                <option value="draft">Concept</option>
                <option value="hidden">Verborgen</option>
              </select>
            </label>
            <label className="flex items-start gap-3">
              <input type="checkbox" className="mt-1 h-5 w-5 accent-[var(--forest)]" checked={Boolean(v("status_locked"))} onChange={(e) => set("status_locked", e.target.checked)} />
              <span>
                <span className="font-semibold">Status handmatig vastzetten</span>
                <span className="block text-sm text-muted">Uit: de plek gaat automatisch online zodra de data compleet genoeg is.</span>
              </span>
            </label>
          </fieldset>

          <Field label="Naam"><input className={input} value={text("name")} onChange={(e) => set("name", e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Soort">
              <select className={input} value={String(v("kind"))} onChange={(e) => set("kind", e.target.value)}>
                {Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </Field>
            <Field label="Plaats"><input className={input} value={text("town")} onChange={(e) => set("town", e.target.value || null)} /></Field>
          </div>
          <Field label="Beschrijving">
            <textarea className={textarea} rows={4} value={text("description")} onChange={(e) => set("description", e.target.value || null)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Prijs per nacht (€)"><input inputMode="decimal" className={input} value={text("price_eur")} onChange={(e) => set("price_eur", num(e.target.value))} /></Field>
            <Field label="Aantal plekken"><input inputMode="numeric" className={input} value={text("capacity")} onChange={(e) => set("capacity", num(e.target.value))} /></Field>
            <Field label="Max. lengte (m)"><input inputMode="decimal" className={input} value={text("max_length_m")} onChange={(e) => set("max_length_m", num(e.target.value))} /></Field>
            <Field label="Max. nachten"><input inputMode="numeric" className={input} value={text("max_stay_nights")} onChange={(e) => set("max_stay_nights", num(e.target.value))} /></Field>
          </div>
          <Field label="Toelichting prijs"><input className={input} value={text("price_note")} onChange={(e) => set("price_note", e.target.value || null)} /></Field>
          <Field label="Seizoen"><input className={input} placeholder="bijv. 1 april t/m 31 oktober" value={text("season")} onChange={(e) => set("season", e.target.value || null)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Vertrekken">
              <select className={input} value={String(v("departure") ?? "")} onChange={(e) => set("departure", e.target.value || null)}>
                <option value="">Onbekend</option>
                <option value="vrij">Geen vaste vertrektijd</option>
                <option value="per24">Per 24 uur</option>
                <option value="vast">Vaste vertrektijd</option>
              </select>
            </Field>
            <Field label="Vertrek uiterlijk (uu:mm)"><input className={input} placeholder="11:00" value={text("checkout_until")} onChange={(e) => set("checkout_until", e.target.value || null)} /></Field>
            <Field label="Aankomst vanaf (uu:mm)"><input className={input} placeholder="13:00" value={text("checkin_from")} onChange={(e) => set("checkin_from", e.target.value || null)} /></Field>
            <Field label="Slagboom/poort open"><input className={input} placeholder="07:30–23:00" value={text("access_hours")} onChange={(e) => set("access_hours", e.target.value || null)} /></Field>
          </div>
          <Field label="Bron vertrektijden (letterlijke zin)">
            <textarea className={textarea} rows={2} value={text("times_note")} onChange={(e) => set("times_note", e.target.value || null)} />
          </Field>
          <Field label="Ondergrond">
            <select className={input} value={String(v("surface") ?? "")} onChange={(e) => set("surface", e.target.value || null)}>
              <option value="">Onbekend</option>
              <option value="verhard">Verhard</option>
              <option value="grind">Grind</option>
              <option value="gras">Gras</option>
              <option value="gemengd">Gemengd</option>
            </select>
          </Field>

          <div>
            <p className="mb-2 font-semibold">Voorzieningen</p>
            <p className="mb-3 text-sm text-muted">Vul alleen in wat zeker is. Onbekend telt niet mee en wordt niet getoond.</p>
            <ul className="divide-y divide-line rounded-xl bg-surface outline-1 outline-line outline">
              {BOOLS.map(([k, label]) => (
                <li key={k} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span>{label}</span>
                  <TriState value={v(k) as boolean | null} onChange={(x) => set(k, x)} />
                </li>
              ))}
            </ul>
          </div>

          <Field label="Website"><input type="url" className={input} value={text("website")} onChange={(e) => set("website", e.target.value || null)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Telefoon"><input type="tel" className={input} value={text("phone")} onChange={(e) => set("phone", e.target.value || null)} /></Field>
            <Field label="E-mail"><input type="email" className={input} value={text("email")} onChange={(e) => set("email", e.target.value || null)} /></Field>
          </div>
          <Field label="Hoofdfoto (URL)"><input type="url" className={input} value={text("image_url")} onChange={(e) => set("image_url", e.target.value || null)} /></Field>

          <details className="rounded-xl bg-sunken p-4 text-sm">
            <summary className="cursor-pointer font-semibold">Bronnen per veld</summary>
            <pre className="mt-3 overflow-x-auto whitespace-pre-wrap text-sm">{JSON.stringify(place.sources, null, 2)}</pre>
          </details>
          <History
            placeId={id}
            version={version}
            onReverted={(field) => {
              // Het teruggezette veld komt opnieuw van de server; een open wijziging in dat veld vervalt
              setDraft((d) => Object.fromEntries(Object.entries(d).filter(([k]) => k !== field)));
              setVersion((n) => n + 1);
              onSaved();
              void db()
                .auth.getSession()
                .then(({ data }) => revalidatePlaces(data.session?.access_token))
                .catch(() => {});
            }}
          />
          <ErrorNote message={err} />
        </div>
      )}
    </Sheet>
  );
}

/** Tijdlijn per plek: wat veranderde, van wat naar wat, door wie. De nieuwste wijziging per veld kan terug. */
function History({ placeId, version, onReverted }: { placeId: string; version: number; onReverted: (field: string) => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const rows = useQuery(
    () =>
      open
        ? db()
            .from("place_history")
            .select("id,ts,field,old_value,new_value,source,actor_email,revert_of")
            .eq("place_id", placeId)
            .order("id", { ascending: false })
            .limit(100)
        : Promise.resolve({ data: null, error: null }),
    [placeId, open, version],
  );
  const list = (rows.data ?? []) as HistoryRow[];
  const canRevert = revertableIds(list);

  async function revert(r: HistoryRow) {
    const label = FIELD_LABEL[r.field] ?? r.field;
    if (!window.confirm(`${label} terugzetten naar "${formatHistoryValue(r.field, r.old_value)}"?`)) return;
    setBusy(r.id);
    setErr(null);
    const { error } = await db().rpc("admin_revert_place_change", { p_id: r.id });
    setBusy(null);
    if (error) return setErr(errorMessage(error));
    onReverted(r.field);
  }

  return (
    <details className="rounded-xl bg-sunken p-4 text-sm" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer font-semibold">Geschiedenis</summary>
      <div className="mt-3 space-y-3">
        <ErrorNote message={err ?? rows.error} />
        {open && rows.loading && !rows.data && <p className="text-muted">Laden…</p>}
        {rows.data && !list.length && <Empty>Nog geen wijzigingen vastgelegd.</Empty>}
        {list.length > 0 && (
          <ol className="divide-y divide-line rounded-lg border border-line bg-surface">
            {list.map((r) => (
              <li key={r.id} className="space-y-1 px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{FIELD_LABEL[r.field] ?? r.field}</span>
                  <Badge tone={r.source === "beheer" ? "green" : "neutral"}>{SOURCE_LABEL[r.source] ?? r.source}</Badge>
                  {r.revert_of && <Badge tone="neutral">teruggezet</Badge>}
                  <span className="ml-auto text-muted">{when(r.ts)}</span>
                </div>
                <p className="break-words">
                  <span className="text-muted line-through">{formatHistoryValue(r.field, r.old_value)}</span>
                  <span className="text-muted"> wordt </span>
                  <span>{formatHistoryValue(r.field, r.new_value)}</span>
                </p>
                <div className="flex items-center gap-3">
                  {r.actor_email && <span className="text-muted">door {r.actor_email}</span>}
                  {canRevert.has(r.id) && (
                    <button
                      type="button"
                      className={`${secondary} ml-auto h-9 px-3 text-sm`}
                      onClick={() => revert(r)}
                      disabled={busy !== null}
                    >
                      {busy === r.id ? "Terugzetten…" : "Zet terug"}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
        {list.length === 100 && <p className="text-muted">Alleen de laatste 100 wijzigingen.</p>}
      </div>
    </details>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
    </label>
  );
}

function TriState({ value, onChange }: { value: boolean | null; onChange: (v: boolean | null) => void }) {
  const opts: [boolean | null, string][] = [[true, "Ja"], [false, "Nee"], [null, "?"]];
  return (
    <span className="flex overflow-hidden rounded-lg border border-line">
      {opts.map(([o, l]) => (
        <button
          key={l}
          type="button"
          aria-pressed={value === o}
          onClick={() => onChange(o)}
          className="h-9 w-11 text-sm font-semibold aria-pressed:bg-forest aria-pressed:text-on-forest"
        >
          {l}
        </button>
      ))}
    </span>
  );
}
