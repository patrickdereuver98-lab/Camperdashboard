"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { wachtrijTellers } from "@/lib/admin-dashboard";
import { errorMessage } from "@/lib/supabase-browser";
import { supabaseClient as supabase } from "@/lib/supabase-client";

/**
 * Kleine hook om een Supabase-query te laden; herlaadt als `deps` veranderen of via reload().
 * Bij herladen blijft de vorige data staan; bij andere `deps` (ander tabblad, andere zoekterm) niet, zodat er nooit
 * rijen van de vorige query met het verkeerde type verschijnen.
 */
export function useQuery<T>(fn: () => PromiseLike<{ data: T | null; error: unknown }>, deps: unknown[]) {
  const [state, setState] = useState<{ key: string; deps: string; data: T | null; error: string | null }>({
    key: "",
    deps: "",
    data: null,
    error: null,
  });
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });
  const depsKey = JSON.stringify(deps);
  const key = `${depsKey}#${tick}`;
  useEffect(() => {
    let live = true;
    Promise.resolve(fnRef.current()).then(
      (res) =>
        live &&
        setState((s) => ({
          key,
          deps: depsKey,
          data: res.error ? (s.deps === depsKey ? s.data : null) : res.data,
          error: res.error ? errorMessage(res.error) : null,
        })),
      (e) => live && setState((s) => ({ key, deps: depsKey, data: s.deps === depsKey ? s.data : null, error: errorMessage(e) })),
    );
    return () => {
      live = false;
    };
  }, [key, depsKey]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  const same = state.deps === depsKey;
  return { data: same ? state.data : null, error: same ? state.error : null, loading: state.key !== key, reload };
}

export const db = supabase;

export function PageTitle({ title, intro, children }: { title: string; intro?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
      <div className="min-w-0">
        <h1 className="font-display text-h1 font-semibold">{title}</h1>
        {intro && <p className="mt-1 max-w-prose text-ink-2">{intro}</p>}
      </div>
      {children}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl bg-surface p-4 outline-1 outline-line outline ${className}`}>{children}</div>;
}

const TONES = {
  neutral: "bg-sunken text-ink-2",
  road: "bg-lake-tint text-lake",
  green: "bg-forest-tint text-forest",
  red: "bg-alert-tint text-alert",
  // Ember op ember-tint haalt 3,7:1, inkt wel 4,5:1 (axe, backlog 45)
  yellow: "bg-ember-tint text-ink",
} as const;

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: keyof typeof TONES }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-semibold ${TONES[tone]}`}>{children}</span>;
}

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg bg-alert-tint px-4 py-3 font-semibold text-alert">
      {message}
    </p>
  );
}

export function Empty({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-line px-4 py-10 text-center text-muted">
      {title && <p className="font-display text-h3 font-semibold text-ink">{title}</p>}
      <p className={title ? "mt-1" : ""}>{children}</p>
    </div>
  );
}

export function Loading({ children = "Laden…" }: { children?: ReactNode }) {
  return <p role="status" className="text-muted">{children}</p>;
}

export const input =
  "h-12 w-full rounded-lg border border-field bg-surface px-3 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest disabled:opacity-60";
export const textarea = "w-full rounded-lg border border-field bg-surface px-3 py-2 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest";
export const button = "inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 font-semibold transition-colors disabled:opacity-50";
export const primary = `${button} bg-forest text-on-forest hover:bg-forest-deep`;
export const secondary = `${button} border border-line bg-surface hover:border-forest`;
export const danger = `${button} border border-alert/40 bg-surface text-alert hover:bg-alert-tint`;

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className="flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold aria-pressed:border-forest aria-pressed:bg-forest aria-pressed:text-on-forest"
        >
          {o.label}
          {o.count !== undefined && <span className="tabular-nums opacity-75">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function when(ts: string) {
  return new Date(ts).toLocaleString("nl-NL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

type DashboardState = { data: unknown; error: string | null; loading: boolean; reload: () => void };
const DashboardContext = createContext<DashboardState | null>(null);

/**
 * A8: één aanroep van `admin_dashboard()` per paginawissel. De shell zet deze provider om het beheer; bij een andere
 * `pagina` (het pad, niet de zoekparameters of het anker) haalt hij het dashboard opnieuw op en blijft het vorige
 * antwoord staan tot het nieuwe binnen is. De startpagina, de menutellers en de tellers op tabbladen lezen hieruit.
 */
export function DashboardProvider({ pagina, children }: { pagina: string; children: ReactNode }) {
  const { data, error, loading, reload } = useQuery(() => db().rpc("admin_dashboard"), []);
  // De eerste lading doet useQuery zelf; alleen een échte paginawissel haalt opnieuw op (ook veilig bij de dubbele
  // effect van de ontwikkelmodus, want de ref onthoudt de pagina)
  const vorige = useRef(pagina);
  useEffect(() => {
    if (vorige.current === pagina) return;
    vorige.current = pagina;
    reload();
  }, [pagina, reload]);
  const value = useMemo(() => ({ data, error, loading, reload }), [data, error, loading, reload]);
  return <DashboardContext value={value}>{children}</DashboardContext>;
}

/** Het gedeelde antwoord van `admin_dashboard()`; `reload` haalt het opnieuw op voor de hele shell (menu inbegrepen) */
export function useDashboard(): DashboardState {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error("useDashboard werkt alleen binnen DashboardProvider (AdminShell)");
  return ctx;
}

/**
 * Aantallen per wachtrij uit `admin_dashboard()` (sleutels als `reviews` en `inzendingen`), voor de tellers in het
 * menu en op tabbladen. Komt uit het gedeelde antwoord (A8); `reload` na een beoordeling werkt ook de menutellers bij.
 * Bij een storing blijft de teller weg.
 */
export function useQueueCounts() {
  const { data, reload } = useDashboard();
  const counts: Record<string, number | undefined> = useMemo(() => wachtrijTellers(data), [data]);
  return { counts, reload };
}
