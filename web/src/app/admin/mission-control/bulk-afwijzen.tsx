"use client";

import { useRef, useState } from "react";
import { errorMessage } from "@/lib/supabase-browser";
import { BULK_NOTITIE, metAdviesAfwijzen, uitkomstTekst, wijsAfInReeks } from "@/lib/triage-bulk";
import { danger, db, secondary } from "../ui";
import { show } from "./tabel";

type Rij = {
  id: string;
  places: { name: string } | null;
  fields: { field_changed: string; old_value: unknown }[];
};
type Advies = { advies: string; bewijs: string | null };

/**
 * Backlog 94: alle voorstellen met advies "afwijzen" uit de getoonde lijst in één keer afwijzen. Eerst een lijst om na te
 * kijken (alles aangevinkt, uitvinken wat je houdt), dan één bevestiging met het aantal. Nooit automatisch (R61).
 */
export function BulkAfwijzen<T extends Rij>({
  rows,
  adviesVan,
  bezig,
  onBezig,
  onKlaar,
}: {
  rows: T[];
  adviesVan: (r: T) => Advies | undefined;
  bezig: boolean;
  onBezig: (b: boolean) => void;
  onKlaar: () => void;
}) {
  const kandidaten = metAdviesAfwijzen(rows, adviesVan);
  const [open, setOpen] = useState(false);
  const [uit, setUit] = useState<Set<string>>(new Set());
  const [klaar, setKlaar] = useState<number | null>(null);
  const [totaal, setTotaal] = useState(0);
  const slot = useRef(false);
  const [uitkomst, setUitkomst] = useState<string | null>(null);

  const gekozen = kandidaten.filter((r) => !uit.has(r.id));
  const loopt = klaar !== null;

  async function bevestig() {
    // Vergrendeling tegen een dubbele klik: de state is pas na de volgende render bijgewerkt
    if (slot.current || bezig) return;
    slot.current = true;
    const ids = gekozen.map((r) => r.id);
    setTotaal(ids.length);
    onBezig(true);
    setUitkomst(null);
    setKlaar(0);
    const u = await wijsAfInReeks(
      ids,
      async (id) => {
        try {
          const { error } = await db().rpc("admin_reject_update", { p_id: id, p_note: BULK_NOTITIE });
          return error ? errorMessage(error) : null;
        } catch (e) {
          return errorMessage(e);
        }
      },
      setKlaar,
    );
    setKlaar(null);
    setUitkomst(uitkomstTekst(u, ids.length));
    setUit(new Set());
    setOpen(false);
    slot.current = false;
    onBezig(false);
    onKlaar();
  }

  // De statusregel staat altijd in de pagina, ook leeg, zodat een schermlezer de voortgang en de uitkomst voorleest
  const status = loopt ? `Bezig: ${klaar} van ${totaal} afgewezen.` : (uitkomst ?? "");
  return (
    <div className="space-y-2">
      <p className="text-sm text-ink-2 empty:hidden" role="status">
        {status}
      </p>
      {!open ? (
        kandidaten.length > 0 && (
          <button className={secondary} disabled={bezig} onClick={() => { setOpen(true); setUitkomst(null); }}>
            Alle {kandidaten.length} met advies afwijzen nakijken
          </button>
        )
      ) : (
        <section className="space-y-3 rounded-lg border border-line bg-surface p-3" aria-labelledby="bulk-afwijzen-kop">
          <h3 id="bulk-afwijzen-kop" className="text-h3 font-semibold">
            {kandidaten.length} {kandidaten.length === 1 ? "voorstel" : "voorstellen"} met advies afwijzen
          </h3>
          <p className="text-sm text-ink-2">
            {/* Bron: docs/data/triage-advies-2026-12-11.md, 10 steekproeven van "afwijzen" (backlog 94) */}
            Afwijzen laat de huidige waarde van de plek staan. Bij een steekproef van 10 voorstellen met dit advies waren er 3 twijfelachtig. Kijk
            de lijst na en vink uit wat je wilt houden.
          </p>
          <ul className="max-h-96 overflow-y-auto rounded-lg border border-line">
            {kandidaten.map((r) => {
              const a = adviesVan(r);
              return (
                <li key={r.id} className="border-b border-line last:border-0">
                  <label className="flex min-h-11 cursor-pointer items-start gap-3 px-3 py-2 text-sm">
                    <input
                      type="checkbox"
                      className="mt-1 size-5 accent-forest"
                      checked={!uit.has(r.id)}
                      disabled={loopt}
                      onChange={(e) => {
                        const s = new Set(uit);
                        if (e.target.checked) s.delete(r.id);
                        else s.add(r.id);
                        setUit(s);
                      }}
                    />
                    <span>
                      <span className="font-semibold">{r.places?.name ?? "Onbekende plek"}</span>{" "}
                      <span className="font-mono">{r.fields.map((f) => f.field_changed).join(" + ")}</span>
                      <span className="text-ink-2">, blijft: {r.fields.map((f) => show(f.old_value)).join(", ")}</span>
                      {a?.bewijs && <span className="mt-0.5 block text-xs text-ink-2">&ldquo;{a.bewijs}&rdquo;</span>}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-center gap-2">
            <button className={danger} disabled={bezig || loopt || !gekozen.length} onClick={() => void bevestig()}>
              {loopt ? `Bezig: ${klaar} van ${totaal}` : `Wijs ${gekozen.length} ${gekozen.length === 1 ? "voorstel" : "voorstellen"} af`}
            </button>
            <button className={secondary} disabled={loopt} onClick={() => { setOpen(false); setUit(new Set()); }}>
              Annuleren
            </button>
            <p className="text-sm text-ink-2" aria-live="polite">
              {gekozen.length} van {kandidaten.length} aangevinkt.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
