"use client";

import { useId, useState } from "react";
import type React from "react";
import { pluralize } from "@/lib/format";
import type { Trip } from "@/lib/store";
import { MAX_TRIPS, MAX_TRIP_NAME } from "@/lib/trip-storage";
import { Icon } from "@/components/icons";

type Removed = { trip: Trip; index: number; wasActive: boolean };

export interface TripsApi {
  list: Trip[];
  active: Trip;
  create: (name: string) => string | undefined;
  rename: (id: string, name: string) => void;
  select: (id: string) => void;
  remove: (id: string) => Removed | undefined;
}

/** Eén regel met een tekstveld en een knop: voor een nieuwe reis en voor een andere naam */
function NameForm({ label, initial, submit, onSubmit, onCancel }: { label: string; initial: string; submit: string; onSubmit: (name: string) => void; onCancel: () => void }) {
  const id = useId();
  const [name, setName] = useState(initial);
  return (
    <form
      className="mt-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onSubmit(name.trim());
      }}
    >
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        autoFocus
        value={name}
        maxLength={MAX_TRIP_NAME}
        onChange={(e) => setName(e.target.value)}
        className="mt-1 h-11 w-full rounded-lg border border-field bg-surface px-3 text-base focus:ring-2 focus:ring-forest focus:outline-none"
      />
      <div className="mt-2 flex gap-2">
        <button type="submit" disabled={!name.trim()} className="h-11 rounded-md bg-forest px-4 font-semibold text-on-forest disabled:opacity-60">
          {submit}
        </button>
        <button type="button" onClick={onCancel} className="h-11 px-3 font-semibold text-forest underline">
          Annuleren
        </button>
      </div>
    </form>
  );
}

/**
 * Meerdere reizen naast elkaar, alleen op dit toestel. Niets weggeklapt (besluit Patrick, 30 november 2026): de reizen
 * staan als tabjes boven de naam, Nieuwe reis, Naam wijzigen en Reis verwijderen staan als knoppen naast de naam.
 * Verwijderen heeft "Ongedaan maken" via `onRemoved`. De reis die je samen plant kun je pas verwijderen als je stopt met
 * samen plannen.
 */
export function TripSwitcher({
  trips,
  linkedId,
  signedIn = false,
  onRemoved,
  children,
}: {
  trips: TripsApi;
  linkedId?: string;
  /** Ingelogd: de bovenste reis gaat met je account mee; die verwijderen zou je account stil vervangen */
  signedIn?: boolean;
  onRemoved: (r: Removed) => void;
  /** De naam van de reis (kop) */
  children: React.ReactNode;
}) {
  const [form, setForm] = useState<"nieuw" | "naam" | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const active = trips.active;
  const full = trips.list.length >= MAX_TRIPS;
  const action = "flex h-11 items-center gap-1.5 rounded-md px-2 font-semibold underline-offset-2 hover:underline disabled:opacity-60 disabled:hover:no-underline";

  return (
    <div data-testid="trip-switcher">
      {trips.list.length > 1 && (
        <nav aria-labelledby="je-reizen" className="mb-4" data-testid="trip-list">
          <h2 id="je-reizen" className="text-sm font-semibold text-muted">
            Je reizen
          </h2>
          <ul className="mt-1.5 flex flex-wrap gap-2">
            {trips.list.map((t) => {
              const current = t.id === active.id;
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => {
                      trips.select(t.id);
                      setForm(null);
                      setBlocked(null);
                    }}
                    aria-current={current ? "true" : undefined}
                    className={`flex min-h-11 max-w-[16rem] items-center gap-2 rounded-full border px-4 text-left ${
                      current ? "border-forest bg-forest text-on-forest" : "border-line bg-surface hover:border-forest"
                    }`}
                  >
                    <span className="truncate font-semibold">{t.name}</span>
                    <span className={`shrink-0 text-sm ${current ? "text-on-forest/80" : "text-muted"}`}>
                      {pluralize(t.stops.length, "stop", "stops")}
                      {t.id === linkedId ? ", samen" : ""}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-1.5 text-sm text-muted">Je reizen staan alleen op dit toestel. Met je account gaat alleen de eerste mee.</p>
        </nav>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {children}
        {!form && (
          <div className="-ml-2 flex flex-wrap items-center gap-x-1">
            <button type="button" onClick={() => setForm("nieuw")} disabled={full} className={`${action} text-forest`}>
              <Icon name="plus" size={18} /> Nieuwe reis
            </button>
            <button type="button" onClick={() => setForm("naam")} className={`${action} text-forest`}>
              <Icon name="edit" size={18} /> Naam wijzigen
            </button>
            <button
              type="button"
              onClick={() => {
                if (active.id === linkedId) return setBlocked("Deze reis plan je samen. Stop eerst met samen plannen, dan kun je hem verwijderen.");
                if (signedIn && trips.list.length > 1 && trips.list[0].id === active.id)
                  return setBlocked("Deze reis gaat mee met je account. Haal er stops uit of wis hem, maar verwijderen kan pas als het je enige reis is.");
                setBlocked(null);
                const r = trips.remove(active.id);
                if (r) onRemoved(r);
              }}
              className={`${action} text-alert`}
            >
              <Icon name="trash" size={18} /> Reis verwijderen
            </button>
          </div>
        )}
      </div>

      {form === "nieuw" ? (
        <div className="max-w-md">
          <NameForm
            label="Naam van de nieuwe reis"
            initial=""
            submit="Reis maken"
            onSubmit={(name) => {
              trips.create(name);
              setForm(null);
            }}
            onCancel={() => setForm(null)}
          />
        </div>
      ) : form === "naam" ? (
        <div className="max-w-md">
          <NameForm
            key={active.id}
            label="Naam van deze reis"
            initial={active.name}
            submit="Bewaren"
            onSubmit={(name) => {
              trips.rename(active.id, name);
              setForm(null);
            }}
            onCancel={() => setForm(null)}
          />
        </div>
      ) : null}
      {full && !form && <p className="mt-1 text-sm text-muted">Je hebt {MAX_TRIPS} reizen. Verwijder er een om een nieuwe te maken.</p>}
      {blocked && (
        <p role="alert" className="mt-2 max-w-xl rounded-lg bg-alert-tint px-3 py-2 text-sm text-alert">
          {blocked}
        </p>
      )}
    </div>
  );
}
