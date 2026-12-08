"use client";

import Link from "next/link";
import { useState } from "react";
import { departureLong } from "@/lib/format";
import { departureFromSubmission, type DepartureChange } from "@/lib/submissions";
import { facilitiesFromSubmission, facilityLabel, type FacilityChange, type FacilityColumn } from "@/lib/facility-update";
import { errorMessage } from "@/lib/supabase-browser";
import { Badge, Card, Empty, ErrorNote, Loading, PageTitle, Segmented, db, primary, secondary, textarea, useOverview, useQuery, when } from "../ui";

type Submission = {
  id: string;
  kind: "nieuw" | "correctie" | "eigenaar";
  place_id: string | null;
  payload: Record<string, unknown>;
  contact_name: string | null;
  contact_email: string | null;
  status: "nieuw" | "verwerkt" | "afgewezen";
  admin_note: string | null;
  created_at: string;
  places: PlaceNow | null;
};

type PlaceNow = {
  name: string;
  slug: string;
  departure: string | null;
  checkout_until: string | null;
} & Partial<Record<string, string | boolean | null>>;

const FACILITY_COLUMNS = "power, water, dump_station, toilet, shower, wifi, dogs";

const KIND = { nieuw: "Nieuwe plek", correctie: "Correctie", eigenaar: "Eigenaar" } as const;

type Rpc = { rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
/**
 * admin_take_submission en admin_set_submission (migratie 20261106100300) staan nog niet in database.types.ts; weg
 * zodra de types opnieuw gegenereerd zijn. Beide werken in één transactie en handelen de voorstellen van deze inzending
 * in de Triage Inbox mee af.
 */
const rpc = (fn: string, args: Record<string, unknown>) => (db() as unknown as Rpc).rpc(fn, args);

export default function Submissions() {
  const [status, setStatus] = useState<Submission["status"]>("nieuw");
  const { data, error, loading, reload } = useQuery(
    () => db().from("submissions").select(`*, places(name, slug, departure, checkout_until, ${FACILITY_COLUMNS})`).eq("status", status).order("created_at", { ascending: false }).limit(100),
    [status],
  );
  // `kind` en `status` zijn in de database tekst met een CHECK; hier als vaste keuzes
  const rows = (data ?? []) as Submission[];
  const { overview, reload: reloadOverview } = useOverview();

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageTitle
        title="Inzendingen"
        intro="Nieuwe plekken, correcties en eigenaarsclaims van bezoekers. Controleer elke inzending tegen een betrouwbare bron (website van de plek, eigen bezoek) voordat je iets aanpast in Plekken."
      />
      <Segmented
        label="Status"
        value={status}
        onChange={setStatus}
        options={[
          { value: "nieuw", label: "Te behandelen", count: overview?.support.new_submissions },
          { value: "verwerkt", label: "Verwerkt" },
          { value: "afgewezen", label: "Afgewezen" },
        ]}
      />
      <ErrorNote message={error} />
      {loading && rows.length === 0 ? <Loading /> : rows.length === 0 ? <Empty title={status === "nieuw" ? "Niets te behandelen" : "Niets in deze lijst"}>{status === "nieuw" ? "Alle inzendingen zijn beoordeeld." : "Er staan geen inzendingen met deze status."}</Empty> : rows.map((s) => <Item key={s.id} s={s} onChange={() => {
                reload();
                reloadOverview();
              }} />)}
    </div>
  );
}

type Change = { was: string | null; nieuw: string | null };

/** Eigenaarsformulier: per veld de oude en de nieuwe waarde */
function Changes({ changes }: { changes: Record<string, Change> }) {
  return Object.entries(changes).map(([k, c]) => (
    <div key={k} className="contents">
      <dt className="font-semibold text-muted">{k}</dt>
      <dd className="break-words whitespace-pre-line">
        {c.was !== null && <span className="text-muted line-through">{c.was}</span>}
        {c.was !== null && " "}
        {c.nieuw === null ? <em>leeggemaakt</em> : <strong>{c.nieuw}</strong>}
      </dd>
    </div>
  ));
}

function Item({ s, onChange }: { s: Submission; onChange: () => void }) {
  const [note, setNote] = useState(s.admin_note ?? "");
  const [err, setErr] = useState<string | null>(null);
  async function set(status: Submission["status"]) {
    const { error } = await rpc("admin_set_submission", { p_id: s.id, p_status: status, p_note: note || null });
    if (error) setErr(errorMessage(error));
    else onChange();
  }
  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={s.kind === "nieuw" ? "green" : s.kind === "eigenaar" ? "yellow" : "road"}>{KIND[s.kind]}</Badge>
        <span className="text-sm text-muted">{when(s.created_at)}</span>
        {s.places && (
          <Link href={`/plek/${s.places.slug}`} target="_blank" className="text-sm font-semibold text-forest underline">
            {s.places.name}
          </Link>
        )}
      </div>
      <dl className="grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1 text-sm">
        {Object.entries(s.payload).filter(([, v]) => v !== null && v !== "").map(([k, v]) =>
          k === "wijzigingen" && v && typeof v === "object" ? (
            <Changes key={k} changes={v as Record<string, Change>} />
          ) : k === "voorzieningen" && v && typeof v === "object" ? (
            <Changes key={k} changes={facilityText(v as Record<string, FacilityChange>)} />
          ) : (
            <div key={k} className="contents">
              <dt className="font-semibold text-muted">{k}</dt>
              <dd className="break-words whitespace-pre-line">{typeof v === "object" ? JSON.stringify(v) : String(v)}</dd>
            </div>
          ),
        )}
      </dl>
      {(s.contact_name || s.contact_email) && (
        <p className="text-sm">
          Ingestuurd door {s.contact_name ?? "onbekend"}
          {s.contact_email && (
            <>
              {", "}
              <a className="font-semibold text-forest underline" href={`mailto:${s.contact_email}`}>{s.contact_email}</a>
            </>
          )}
        </p>
      )}
      {s.status === "nieuw" && s.place_id && s.places && <DepartureTakeover s={s} note={note} onDone={onChange} />}
      {s.status === "nieuw" && s.place_id && s.places && <FacilityTakeover s={s} note={note} onDone={onChange} />}
      <label className="block">
        <span className="mb-1 block text-sm font-semibold">Notitie</span>
        <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} className={textarea} />
      </label>
      <ErrorNote message={err} />
      <div className="flex flex-wrap gap-2">
        {s.status !== "verwerkt" && <button className={primary} onClick={() => set("verwerkt")}>Markeer als verwerkt</button>}
        {s.status !== "afgewezen" && <button className={secondary} onClick={() => set("afgewezen")}>Afwijzen</button>}
        {s.status !== "nieuw" && <button className={secondary} onClick={() => set("nieuw")}>Terugzetten</button>}
      </div>
    </Card>
  );
}

const describe = (d: { departure: string | null; checkout_until: string | null }) =>
  departureLong({ departure: (d.departure ?? undefined) as DepartureChange["departure"] | undefined, checkoutUntil: d.checkout_until ?? undefined });

/**
 * Een vertrektijd van een bezoeker met één klik op de plek zetten (admin_take_submission, één transactie). Het veld
 * krijgt het merkteken van beheer, zodat de scraper het niet terugdraait, en een controledatum; de oude waarde komt in
 * de notitie. Een nieuwe "geen vaste tijd" of "per 24 uur" staat daarna bij Vertrektijden om de bron te bevestigen.
 */
function DepartureTakeover({ s, note, onDone }: { s: Submission; note: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const change = departureFromSubmission(s.payload);
  if (!change || !s.place_id || !s.places) return null;
  const place = s.places;
  if ("reason" in change) {
    return (
      <p className="rounded-lg bg-sunken px-4 py-3 text-sm text-ink-2">
        Vertrektijd niet met één klik over te nemen: {change.reason.toLowerCase()}. Pas de plek zo nodig aan in Plekken.
      </p>
    );
  }
  const target: DepartureChange = change;
  const now = describe(place);
  const next = describe(target);
  const same = place.departure === target.departure && (target.departure !== "vast" || place.checkout_until === target.checkout_until);

  async function takeOver() {
    setBusy(true);
    setErr(null);
    const { error } = await rpc("admin_take_submission", {
      p_id: s.id,
      p_fields: target,
      p_note: [note.trim(), `Vertrektijd overgenomen (was: ${now}).`].filter(Boolean).join("\n"),
    });
    setBusy(false);
    if (error) setErr(errorMessage(error));
    else onDone();
  }

  return (
    <div className="space-y-2 rounded-lg bg-sunken px-4 py-3">
      <p className="text-sm">
        <span className="text-muted">Nu op de site:</span> <strong>{now}</strong>
        <br />
        <span className="text-muted">Volgens deze inzending:</span> <strong>{next}</strong>
      </p>
      {same ? (
        <p className="text-sm text-muted">Dit staat al zo op de site.</p>
      ) : (
        <button className={primary} disabled={busy} onClick={takeOver}>
          {busy ? "Overnemen…" : "Vertrektijd overnemen"}
        </button>
      )}
      <ErrorNote message={err} />
    </div>
  );
}

const yesNo = (v: unknown) => (v === true ? "ja" : v === false ? "nee" : "onbekend");

/** Voorzieningen uit een inzending als leesbare regels voor Changes ("Lozen: onbekend → nee") */
function facilityText(changes: Record<string, FacilityChange>): Record<string, Change> {
  return Object.fromEntries(
    Object.entries(changes).map(([col, c]) => [facilityLabel(col), { was: c.was === null ? null : yesNo(c.was), nieuw: yesNo(c.nieuw) }]),
  );
}

/**
 * Voorzieningen van een bezoeker met één klik op de plek zetten. Zelfde werkwijze als de vertrektijd: merkteken van
 * beheer, plek en inzending in één transactie (admin_take_submission), met de oude waarden in de notitie. Alleen wat
 * nu nog anders is, wordt overgenomen.
 */
function FacilityTakeover({ s, note, onDone }: { s: Submission; note: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const proposed = facilitiesFromSubmission(s.payload);
  if (!proposed || !s.place_id || !s.places) return null;
  const place = s.places;
  const todo: Partial<Record<FacilityColumn, boolean>> = {};
  for (const [col, v] of Object.entries(proposed) as [FacilityColumn, boolean][]) if (place[col] !== v) todo[col] = v;
  const fields = Object.keys(todo) as FacilityColumn[];

  async function takeOver() {
    setBusy(true);
    setErr(null);
    const was = fields.map((col) => `${facilityLabel(col)}: ${yesNo(place[col])}`).join(", ");
    const { error } = await rpc("admin_take_submission", {
      p_id: s.id,
      p_fields: todo,
      p_note: [note.trim(), `Voorzieningen overgenomen (was: ${was}).`].filter(Boolean).join("\n"),
    });
    setBusy(false);
    if (error) setErr(errorMessage(error));
    else onDone();
  }

  return (
    <div className="space-y-2 rounded-lg bg-sunken px-4 py-3">
      <ul className="text-sm">
        {Object.entries(proposed).map(([col, v]) => (
          <li key={col}>
            <span className="text-muted">{facilityLabel(col)}:</span> nu <strong>{yesNo(place[col])}</strong>, volgens deze inzending <strong>{yesNo(v)}</strong>
          </li>
        ))}
      </ul>
      {fields.length === 0 ? (
        <p className="text-sm text-muted">Dit staat al zo op de site.</p>
      ) : (
        <button className={primary} disabled={busy} onClick={takeOver}>
          {busy ? "Overnemen…" : "Voorzieningen overnemen"}
        </button>
      )}
      <ErrorNote message={err} />
    </div>
  );
}
