"use client";

import Link from "next/link";
import { useState } from "react";
import { errorMessage } from "@/lib/supabase-browser";
import { Empty, ErrorNote, Loading, Segmented, db, primary, secondary, useQueueCounts, useQuery } from "../ui";
import { table, td, th, wrap } from "./tabel";

type Candidate = {
  id: number;
  title: string;
  url: string;
  authority: string | null;
  doc_type: string | null;
  street: string | null;
  postcode: string | null;
  town: string | null;
  published_on: string | null;
  lat: number | null;
  lng: number | null;
  nearest_m: number | null;
  status: string;
  places: { name: string; slug: string } | null;
};

const CANDIDATE_STATUS: { value: string; label: string }[] = [
  { value: "toegevoegd", label: "Toegevoegd" },
  { value: "bekend", label: "Al bekend" },
  { value: "geen_plek", label: "Geen plek" },
];

/**
 * Publicaties van gemeenten over camperplaatsen (vergunningen, besluiten), opgehaald door de pipeline (actie
 * "bekendmakingen"). "Nieuw" = geen bekende plek binnen 300 m. Een plek toevoegen gaat via Beheer → Plekken; hier
 * alleen bijhouden wat bekeken is.
 */
export function Candidates() {
  const [filter, setFilter] = useState<"nieuw" | "bekend">("nieuw");
  const { data, error, loading, reload } = useQuery(
    () =>
      db()
        .from("discovery_candidates")
        .select("id, title, url, authority, doc_type, street, postcode, town, published_on, lat, lng, nearest_m, status, places:nearest_place_id(name, slug)")
        .eq("status", filter)
        .order("published_on", { ascending: false, nullsFirst: false })
        .limit(300),
    [filter],
  );
  const rows = (data ?? []) as unknown as Candidate[];
  const { counts, reload: reloadCounts } = useQueueCounts();
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function decide(id: number, status: string) {
    setBusy(id);
    setErr(null);
    const { error } = await db().from("discovery_candidates").update({ status, decided_at: new Date().toISOString() }).eq("id", id);
    if (error) setErr(errorMessage(error));
    setBusy(null);
    reload();
    reloadCounts();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-sm text-ink-2">
          Vergunningen en besluiten van gemeenten waarin een camperplaats wordt genoemd. Een aanvraag is nog geen plek: kijk of
          hij er echt is (website, kaart) voordat je hem toevoegt.
        </p>
        <Segmented
          label="Toon"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "nieuw", label: "Nieuw", count: counts.kandidaten },
            { value: "bekend", label: "Bij bekende plek" },
          ]}
        />
        <button className={secondary} onClick={reload}>Vernieuwen</button>
      </div>
      <ErrorNote message={error ?? err} />
      {loading && !rows.length ? (
        <Loading />
      ) : !rows.length ? (
        <Empty title={filter === "nieuw" ? "Niets te bekijken" : "Geen kandidaten"}>{filter === "nieuw" ? "Er zijn geen nieuwe kandidaten." : "Er zijn geen kandidaten bij bekende plekken."}</Empty>
      ) : (
        <div className={wrap}>
          <table className={table}>
            <thead className="border-b border-line">
              <tr>
                <th className={th}>Publicatie</th><th className={th}>Gemeente</th><th className={th}>Adres</th><th className={th}>Datum</th>
                <th className={th}>Dichtstbij</th><th className={th}><span className="sr-only">Acties</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="border-b border-line last:border-0">
                  <td className={`${td} max-w-md`}>
                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-forest underline">{c.title}</a>
                    {c.doc_type && <p className="mt-0.5 text-xs text-muted">{c.doc_type}</p>}
                  </td>
                  <td className={td}>{c.authority ?? "?"}</td>
                  <td className={td}>
                    {[c.street, c.postcode, c.town].filter(Boolean).join(", ") || "onbekend"}
                    {c.lat !== null && c.lng !== null && (
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lng}#map=17/${c.lat}/${c.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-1 text-forest underline"
                      >
                        kaart
                      </a>
                    )}
                  </td>
                  <td className={`${td} whitespace-nowrap text-muted`}>{c.published_on ?? ""}</td>
                  <td className={td}>
                    {c.places ? (
                      <>
                        <Link href={`/plek/${c.places.slug}`} target="_blank" className="text-forest underline">{c.places.name}</Link>
                        {c.nearest_m !== null && <span className="text-muted"> ({c.nearest_m < 1000 ? `${c.nearest_m} m` : `${(c.nearest_m / 1000).toFixed(1)} km`})</span>}
                      </>
                    ) : (
                      "–"
                    )}
                  </td>
                  <td className={`${td} whitespace-nowrap`}>
                    <div className="flex gap-1.5">
                      {CANDIDATE_STATUS.filter((s) => s.value !== c.status).map((s) => (
                        <button key={s.value} className={`${s.value === "toegevoegd" ? primary : secondary} h-9 px-3`} disabled={busy !== null} onClick={() => decide(c.id, s.value)}>
                          {s.label}
                        </button>
                      ))}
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
