"use client";

import { useEffect, useState } from "react";
import { Sheet } from "@/components/sheet";
import { KIND_LABEL } from "@/lib/types";
import { errorMessage, type Database } from "@/lib/supabase-browser";
import { Badge, ErrorNote, db, input, primary, secondary, textarea, when } from "../ui";
import { History } from "./geschiedenis";
import { revalidatePlaces } from "./price-review";
import type { Full } from "./types";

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

export function Editor({ id, onClose, onSaved }: { id: string; onClose: () => void; onSaved: () => void }) {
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
