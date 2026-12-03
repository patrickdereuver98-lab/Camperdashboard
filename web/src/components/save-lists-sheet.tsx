"use client";

import { useId, useState } from "react";
import { Icon } from "./icons";
import { Sheet } from "./sheet";
import { useSaved, useSavedLists } from "@/lib/store";
import { MAX_LIST_NAME, MAX_LISTS, type ListError } from "@/lib/saved-lists";

const ERRORS: Record<ListError, string> = {
  leeg: "Geef de lijst een naam.",
  bestaat: "Je hebt al een lijst met deze naam.",
  vol: `Je hebt al ${MAX_LISTS} lijsten. Haal er eerst een weg op Bewaard.`,
};

/**
 * Pop-up na het hartje (zoals bij een webwinkel): de plek staat in Bewaard, en hier zet je hem ook in een eigen lijst
 * of maak je meteen een nieuwe lijst. Met "Niet meer bewaren" gaat hij uit Bewaard en uit elke lijst.
 * Besluit Patrick, 3 december 2026.
 */
export function SaveListsSheet({ open, onClose, slug, name }: { open: boolean; onClose: () => void; slug: string; name: string }) {
  const saved = useSaved();
  const lists = useSavedLists();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<ListError | null>(null);
  const inputId = useId();
  const errorId = useId();
  const close = () => {
    setAdding(false);
    setError(null);
    onClose();
  };
  const isSaved = saved.has(slug);

  const create = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = new FormData(e.currentTarget).get("lijst");
    const r = lists.create(typeof value === "string" ? value : "", slug);
    if ("error" in r) return setError(r.error);
    setError(null);
    setAdding(false);
  };

  return (
    <Sheet
      open={open}
      onClose={close}
      title={isSaved ? "Bewaard" : "Bewaren"}
      footer={
        <div className="flex items-center justify-between gap-3">
          {isSaved ? (
            <button
              type="button"
              onClick={() => {
                // Eerst dicht, dan weghalen: op Bewaard verdwijnt de kaart met het hartje, en daarmee de pop-up en de
                // knop waar de focus naar terug moet (review 3 december 2026)
                close();
                setTimeout(() => saved.remove(slug), 350);
              }}
              className="-ml-2 min-h-11 px-2 font-semibold text-ink-2 underline underline-offset-2 hover:text-ink"
            >
              Niet meer bewaren
            </button>
          ) : (
            <span />
          )}
          <button type="button" onClick={close} className="h-11 rounded-lg bg-forest px-6 font-semibold text-on-forest hover:bg-forest-deep">
            Klaar
          </button>
        </div>
      }
    >
      <p className="flex items-start gap-2 text-ink-2">
        {isSaved ? (
          <>
            <Icon name="heart" size={20} filled className="mt-0.5 shrink-0 text-forest" />
            <span>
              <span className="font-semibold text-ink">{name}</span> staat in Bewaard.
            </span>
          </>
        ) : (
          <span>
            <span className="font-semibold text-ink">{name}</span> staat niet meer in Bewaard. Zet hem in een lijst om hem weer
            te bewaren.
          </span>
        )}
      </p>

      <h3 className="mt-5 text-h3 font-semibold">Ook in een lijst zetten</h3>
      {lists.lists.length === 0 && !adding && (
        <p className="mt-1 text-sm text-muted">Maak een lijst voor een reis of een streek, bijvoorbeeld &quot;Zeeland in mei&quot;.</p>
      )}
      {lists.lists.length > 0 && (
        <ul className="mt-2 border-t border-line">
          {lists.lists.map((l) => {
            const on = l.slugs.includes(slug);
            // Zelfde telling als op Bewaard: alleen plekken die ook bewaard zijn
            const count = l.slugs.filter((s) => saved.has(s)).length;
            return (
              <li key={l.id} className="border-b border-line">
                <label className="flex min-h-12 cursor-pointer items-center gap-3 py-1">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => lists.toggle(l.id, slug)}
                    className="h-5 w-5 shrink-0 accent-[var(--forest)]"
                  />
                  <span className="min-w-0 flex-1 break-words font-semibold">{l.name}</span>
                  <span className="shrink-0 text-sm text-muted">{count === 1 ? "1 plek" : `${count} plekken`}</span>
                </label>
              </li>
            );
          })}
        </ul>
      )}

      {adding ? (
        <form onSubmit={create} className="mt-3" noValidate>
          <label htmlFor={inputId} className="block font-semibold">
            Naam van de lijst
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id={inputId}
              name="lijst"
              autoFocus
              maxLength={MAX_LIST_NAME}
              autoComplete="off"
              placeholder="Zeeland in mei"
              aria-invalid={!!error}
              aria-describedby={error ? errorId : undefined}
              onChange={() => error && setError(null)}
              className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-base"
            />
            <button type="submit" className="h-11 shrink-0 rounded-lg border border-forest px-4 font-semibold text-forest hover:bg-forest-tint">
              Maken
            </button>
          </div>
          {error && (
            <p id={errorId} role="alert" className="mt-2 text-sm text-alert">
              {ERRORS[error]}
            </p>
          )}
        </form>
      ) : (
        lists.lists.length < MAX_LISTS && (
          <button type="button" onClick={() => setAdding(true)} className="mt-2 flex min-h-11 items-center gap-2 font-semibold text-forest">
            <Icon name="plus" size={20} /> Nieuwe lijst
          </button>
        )
      )}
    </Sheet>
  );
}
