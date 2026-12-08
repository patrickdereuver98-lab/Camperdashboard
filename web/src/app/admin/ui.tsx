"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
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
  yellow: "bg-ember-tint text-ember",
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

export type Overview = {
  places: {
    total: number;
    published: number;
    draft: number;
    hidden: number;
    locked: number;
    near: number;
    with_website: number;
    blocked_contact: number;
    blocked_facts: number;
    blocked_score: number;
  };
  buckets: { from: number; count: number }[];
  coverage: Record<string, number>;
  kinds: Record<string, number> | null;
  provinces: Record<string, number> | null;
  scrape: { queued: number; done: number; failed: number; last: string | null };
  osm: { code: string; name: string; last_run_at: string | null; busy: boolean }[];
  support: { open_tickets: number; pending_reviews: number; new_submissions: number; errors_24h: number };
  traffic: { day: string; views: number; sessions: number; searches: number; outbound: number }[];
  top_pages: { path: string; views: number }[];
  consent: { total: number; analytics: number; marketing: number; last_30d: number };
};

type OverviewState = { overview: Overview | null; error: string | null; reload: () => void };
const OverviewContext = createContext<OverviewState | null>(null);

/** Eén `admin_overview`-verzoek voor het hele beheer (menu-tellers en overzicht), elke twee minuten ververst. */
export function OverviewProvider({ children }: { children: ReactNode }) {
  const { data, error, reload } = useQuery(() => db().rpc("admin_overview"), []);
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") reload();
    }, 120_000);
    return () => clearInterval(id);
  }, [reload]);
  return <OverviewContext.Provider value={{ overview: data as Overview | null, error, reload }}>{children}</OverviewContext.Provider>;
}

const NO_OVERVIEW: OverviewState = { overview: null, error: null, reload: () => {} };

/** Zonder OverviewProvider (het menu haalt zijn tellers zelf op) is er geen overzicht: tellers op tabbladen blijven dan weg. */
export function useOverview(): OverviewState {
  return useContext(OverviewContext) ?? NO_OVERVIEW;
}
