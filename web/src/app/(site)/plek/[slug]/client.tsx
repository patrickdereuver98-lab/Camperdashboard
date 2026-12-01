"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, ViewTransition } from "react";
import { formatDuration, formatMonth, pluralize, scoreLabel } from "@/lib/format";
import { coarse, formatKm, type LatLng } from "@/lib/geo";
import { errorMessage, formValue, supabase } from "@/lib/supabase-browser";
import { fieldAria, fieldError, formError, REVIEW_RULES } from "@/lib/form-errors";
import { FieldError, FormAlert, useFormError } from "@/components/form-error";
import { track } from "@/lib/track";
import { rememberViewed } from "@/lib/store";
import { CHECK_TERM, isPossiblyOutdated } from "@/lib/place-status";
import { useHydrated } from "@/lib/use-media";
import type { Photo, Place as PlaceFacilities, Review } from "@/lib/types";
import { Icon } from "@/components/icons";
import { fullPhotoSources, PlacePhoto } from "@/components/place-ui";
import { createPortal } from "react-dom";
import { useBackToClose } from "@/lib/sheet-history";
import { ACTION_TILE } from "@/lib/action-tile";
import { KIND_SIGN, Sign } from "@/components/sign";
import { Sheet } from "@/components/sheet";
import { RadioCards } from "@/components/radio-cards";
import { SuccessNote } from "@/components/success-note";
import { DepartureRadios, type DepartureAnswer } from "@/components/departure-radios";
import { authErrorMessage, cleanCode, codeErrorMessage, signInWithEmail, useSession, verifyEmailCode } from "@/lib/auth";
import { clearDraft, loadDraft, saveDraft, type ReviewDraft } from "@/lib/review-draft";
import { facilityAnswers, facilityChanges, type FacilityAnswer } from "@/lib/facility-update";
import { FACILITIES, type FacilityKey } from "@/lib/search";

// ── Fotogalerij met vegen ───────────────────────────────────────────────────

export function Gallery({ slug, name, photos, kind, town }: { slug: string; name: string; photos: Photo[]; kind?: string; town: string }) {
  const track_ = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  // Foto's die niet laden verdwijnen uit de carrousel (geen lege dia's met "1 / 4")
  const [failed, setFailed] = useState<string[]>([]);
  const visible = photos.filter((p) => !failed.includes(p.url));
  // Schermvullend bekijken (G4): index van de foto, of null
  const [full, setFull] = useState<number | null>(null);
  // De volgende foto's pas laden als de eerste staat of als je gaat bladeren: anders delen ze op 4G de lijn met de
  // eerste foto (LCP) en komt die tot twee keer zo laat binnen. loading="lazy" helpt hier niet: ze staan er direct naast.
  const [rest, setRest] = useState(false);
  const showRest = useCallback(() => setRest(true), []);
  const go = (i: number) => {
    const el = track_.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };
  if (!visible.length)
    return (
      <ViewTransition name={`foto-${slug}`} share="photo-morph" default="none">
        <div
          // Waren er foto's maar laadde geen enkele, dan blijft het vak even groot: anders springt de pagina omhoog
          className={`flex items-center justify-center gap-2 bg-sunken text-sm text-muted sm:rounded-lg ${photos.length ? "h-[200px] sm:h-auto sm:aspect-[21/9] lg:aspect-auto lg:h-80" : "h-20 sm:h-28"}`}
          role="img"
          aria-label={`Nog geen foto van ${name}`}
        >
          <Sign name={KIND_SIGN[kind ?? "camperplaats"] ?? "camper"} size={24} state="unknown" />
          {photos.length ? "De foto kon niet worden geladen" : "Nog geen foto van deze plek"}
        </div>
      </ViewTransition>
    );
  return (
    <div className="relative">
      <div
        ref={track_}
        onScroll={(e) => {
          setRest(true);
          setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth));
        }}
        onPointerDown={showRest}
        onFocus={showRest}
        className="no-scrollbar flex h-[200px] snap-x snap-mandatory overflow-x-auto bg-sunken sm:h-auto sm:aspect-[21/9] sm:rounded-lg lg:aspect-auto lg:h-80"
        // Scrollbaar vak: met Tab bereikbaar, dan bladeren met de pijltjes (WCAG 2.1.1)
        tabIndex={0}
        role="region"
        aria-roledescription="carrousel"
        aria-label={`Foto's van ${name}`}
      >
        {visible.map((p, i) => {
          // Vak van dezelfde grootte zolang de foto nog wacht: vegen en "1 / 4" werken gewoon
          const photo = i > 0 && !rest ? (
            <div className="h-full w-full bg-sunken" aria-hidden="true" />
          ) : (
            <PlacePhoto
              src={p.url}
              alt={i === 0 ? `Foto van ${name}` : `Foto ${i + 1} van ${name}`}
              kind={kind}
              town={town}
              sizes="large"
              // Alleen de eerste foto meteen en met voorrang (LCP); de rest pas als je erheen veegt (R35)
              eager={i === 0}
              className="h-full w-full"
              onLoad={i === 0 ? showRest : undefined}
              onFail={() => setFailed((f) => [...f, p.url])}
            />
          );
          return (
            <figure key={p.url} className="relative h-full w-full shrink-0 snap-center" aria-label={`Foto ${i + 1} van ${visible.length}`}>
              {i === 0 ? (
                <ViewTransition name={`foto-${slug}`} share="photo-morph" default="none">
                  {photo}
                </ViewTransition>
              ) : (
                photo
              )}
              {/* Met een muis: klik op de foto om te vergroten. Op een aanraakscherm niet: een veeg opende dan steeds de
                  grote weergave (Patrick, 1 december 2026); daar is de knop Vergroten rechtsboven */}
              <button
                type="button"
                onClick={() => setFull(i)}
                aria-label={`Foto ${i + 1} van ${visible.length} groot bekijken`}
                tabIndex={-1}
                className="absolute inset-0 cursor-zoom-in pointer-coarse:hidden"
              />
              {/* Bron onder de foto, niet erop (UI/UX-plan T29); hier alleen voor schermlezers bij deze foto */}
              {p.credit && <figcaption className="sr-only">Foto: {p.credit}</figcaption>}
            </figure>
          );
        })}
      </div>
      {visible.length > 0 && (
        <button
          type="button"
          onClick={() => setFull(Math.min(index, visible.length - 1))}
          className="absolute top-1 right-1 z-10 grid h-11 w-11 place-items-center"
          aria-label="Foto vergroten"
          data-testid="photo-expand"
        >
          <span className="grid h-9 w-9 place-items-center rounded-md bg-black/60 text-white">
            <Icon name="expand" size={18} />
          </span>
        </button>
      )}
      {visible.length > 1 && (
        <>
<<<<<<< HEAD
          {/* Linksboven in de foto (rechtsboven staat Vergroten); onderaan viel hij half over de rand (ontwerpaudit) */}
          <span className="animate-fade-in-late absolute top-2 left-2 rounded-sm bg-black/60 px-2.5 py-0.5 text-sm font-semibold text-white tabular-nums">
=======
          {/* Rechtsboven in de foto: onderaan viel hij half over de rand, tegen de fotobron aan (ontwerpaudit) */}
          <span className="animate-fade-in-late absolute top-2 right-2 rounded-sm bg-black/60 px-2.5 py-0.5 text-sm font-semibold text-white tabular-nums">
>>>>>>> origin/main
            {Math.min(index, visible.length - 1) + 1} / {visible.length}
          </span>
          <div className="absolute inset-y-0 left-2 hidden items-center sm:flex">
            <button type="button" onClick={() => go(Math.max(0, index - 1))} aria-label="Vorige foto" className="grid h-11 w-11 place-items-center rounded-md border border-line bg-surface">
              <Icon name="chevronLeft" />
            </button>
          </div>
          <div className="absolute inset-y-0 right-2 hidden items-center sm:flex">
            <button type="button" onClick={() => go(Math.min(visible.length - 1, index + 1))} aria-label="Volgende foto" className="grid h-11 w-11 place-items-center rounded-md border border-line bg-surface">
              <Icon name="chevronRight" />
            </button>
          </div>
        </>
      )}
      {/* Bron van de foto die je ziet: 14 px onder de foto (UI/UX-plan T29) */}
      {visible[Math.min(index, visible.length - 1)]?.credit && (
        <p aria-hidden="true" className="truncate px-4 pt-1.5 text-sm text-muted sm:px-0">
          Foto: {visible[Math.min(index, visible.length - 1)].credit}
        </p>
      )}
      {full !== null && (
        <Lightbox
          photos={visible}
          start={full}
          name={name}
          onClose={(last) => {
            setFull(null);
            go(last);
          }}
        />
      )}
    </div>
  );
}

/**
 * Foto's schermvullend (UX-audit G4): opzij vegen naar de volgende, dubbeltik of de knop zoomt (daarna schuif je met
 * één vinger), omlaag vegen, ×, Escape of terug sluit. Knijpen doet de browser zelf.
 */
function Lightbox({ photos, start, name, onClose }: { photos: Photo[]; start: number; name: string; onClose: (index: number) => void }) {
  const track_ = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);
  const [zoomed, setZoomed] = useState(false);
  const drag = useRef<{ y: number; x: number; id: number } | null>(null);
  const indexRef = useRef(start);
  useEffect(() => {
    indexRef.current = index;
  }, [index]);
  const close = () => onClose(indexRef.current);
  useBackToClose(true, close);

  useEffect(() => {
    const el = track_.current;
    if (el) el.scrollLeft = start * el.clientWidth;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const prev = document.activeElement as HTMLElement | null;
    track_.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [start]);

  const go = (i: number) => {
    const el = track_.current;
    if (!el) return;
    setZoomed(false);
    el.scrollTo({ left: Math.max(0, Math.min(photos.length - 1, i)) * el.clientWidth, behavior: "smooth" });
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Foto's van ${name}`}
      className="animate-fade-in fixed inset-0 z-[60] flex flex-col bg-black text-white"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
        else if (e.key === "ArrowRight") go(index + 1);
        else if (e.key === "ArrowLeft") go(index - 1);
      }}
    >
      <div className="flex shrink-0 items-center justify-between px-2 pt-[env(safe-area-inset-top)]">
        <span className="px-3 text-sm font-semibold tabular-nums">
          {index + 1} / {photos.length}
        </span>
        <div className="flex items-center">
          <button type="button" onClick={() => setZoomed((z) => !z)} aria-pressed={zoomed} aria-label={zoomed ? "Uitzoomen" : "Inzoomen"} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10">
            <Icon name={zoomed ? "minus" : "plus"} size={22} />
          </button>
          <button type="button" onClick={close} aria-label="Sluiten" className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10">
            <Icon name="x" size={24} />
          </button>
        </div>
      </div>
      <div
        ref={track_}
        tabIndex={-1}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className={`no-scrollbar flex min-h-0 flex-1 snap-x snap-mandatory focus:outline-none ${zoomed ? "overflow-hidden" : "overflow-x-auto"}`}
        style={{ touchAction: zoomed ? "auto" : "pan-x pinch-zoom" }}
        onPointerDown={(e) => {
          if (!zoomed && e.pointerType !== "mouse") drag.current = { y: e.clientY, x: e.clientX, id: e.pointerId };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId || !track_.current) return;
          const dy = e.clientY - d.y;
          if (dy > 0 && dy > Math.abs(e.clientX - d.x)) track_.current.style.transform = `translateY(${dy}px)`;
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (track_.current) track_.current.style.transform = "";
          if (d && d.id === e.pointerId && e.clientY - d.y > 100 && e.clientY - d.y > Math.abs(e.clientX - d.x)) close();
        }}
        onPointerCancel={() => {
          drag.current = null;
          if (track_.current) track_.current.style.transform = "";
        }}
      >
        {photos.map((p, i) => (
          <figure key={p.url} className="relative flex h-full w-full shrink-0 snap-center flex-col">
            <div className={`min-h-0 flex-1 ${zoomed && i === index ? "overflow-auto" : "grid place-items-center overflow-hidden"}`}>
              <FullPhoto
                src={p.url}
                alt={`Foto ${i + 1} van ${name}`}
                zoomed={zoomed && i === index}
                onDoubleClick={() => setZoomed((z) => !z)}
              />
            </div>
            {p.credit && <figcaption className="shrink-0 px-4 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] text-sm text-white/80">Foto: {p.credit}</figcaption>}
          </figure>
        ))}
      </div>
    </div>,
    document.body,
  );
}

/** Eén foto op volle grootte; valt terug op de volgende bron als een bron niet laadt */
function FullPhoto({ src, alt, zoomed, onDoubleClick }: { src: string; alt: string; zoomed: boolean; onDoubleClick: () => void }) {
  const sources = fullPhotoSources(src);
  const [stage, setStage] = useState(0);
  if (stage >= sources.length) return <p className="p-6 text-center text-white/70">De foto kon niet worden geladen</p>;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- bronnen van derden, al verkleind via wsrv.nl
    <img
      src={sources[stage]}
      alt={alt}
      onError={() => setStage((s) => s + 1)}
      onDoubleClick={onDoubleClick}
      draggable={false}
      className={zoomed ? "max-w-none" : "max-h-full max-w-full object-contain"}
      style={zoomed ? { width: "250%", height: "auto" } : undefined}
    />
  );
}

// ── Route vanaf je locatie, met echte rijtijd ───────────────────────────────

type RouteState =
  | { s: "idle" }
  | { s: "locating" }
  | { s: "ok"; km: number; seconds: number; from: LatLng }
  | { s: "error"; msg: string };

/** Rijtijd vanaf waar je bent. Route openen zelf staat in de vaste balk (telefoon) of bovenaan de zijkolom. */
export function RouteCard({ to }: { to: LatLng }) {
  const [state, setState] = useState<RouteState>({ s: "idle" });

  function calculate() {
    if (!("geolocation" in navigator)) {
      setState({ s: "error", msg: "Je browser kan je locatie niet bepalen." });
      return;
    }
    setState({ s: "locating" });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const from = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        try {
          const res = await fetch(`/api/route?p=${coarse(from)};${to.lat},${to.lng}`);
          if (!res.ok) throw new Error();
          const r = await res.json();
          // Rijtijd berekenen is geen route openen: dat telt pas als je een navigatie-app kiest (NavigateButton)
          setState({ s: "ok", km: r.distanceM / 1000, seconds: r.durationS, from });
        } catch {
          setState({ s: "error", msg: "De rijtijd kon niet worden berekend. Met Route openen kies je je navigatie-app." });
        }
      },
      (err) =>
        setState({
          s: "error",
          msg: err.code === err.PERMISSION_DENIED ? "Geen toegang tot je locatie. Sta het toe in je browser." : "Je locatie kon niet worden bepaald.",
        }),
      { timeout: 12000, maximumAge: 300000 },
    );
  }

  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      {state.s === "ok" ? (
        <p>
          <span className="font-display text-2xl font-semibold">{formatDuration(state.seconds)}</span>
          <span className="ml-2 text-ink-2">rijden, {formatKm(state.km)} over de weg</span>
        </p>
      ) : (
        <p className="text-ink-2">Bereken de rijtijd vanaf waar je nu bent.</p>
      )}
      {state.s === "error" && <p role="alert" className="mt-2 rounded-lg bg-alert-tint px-3 py-2 text-alert">{state.msg}</p>}
      {state.s !== "ok" && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={calculate}
            disabled={state.s === "locating"}
            className="flex min-h-11 items-center gap-2 rounded-lg border border-line px-4 py-2 text-left font-semibold hover:border-forest disabled:opacity-60"
          >
            <Icon name="locate" size={18} />
            {state.s === "locating" ? "Bezig…" : "Rijtijd berekenen"}
          </button>
        </div>
      )}
    </div>
  );
}

// ── Reviews ─────────────────────────────────────────────────────────────────

const SUBSCORES: { key: keyof Review; label: string }[] = [
  { key: "scoreLocation", label: "Ligging" },
  { key: "scoreQuiet", label: "Rust" },
  { key: "scoreFacilities", label: "Voorzieningen" },
  { key: "scoreValue", label: "Prijs/kwaliteit" },
];

export function ReviewSummary({ reviews }: { reviews: Review[] }) {
  if (!reviews.length) return null;
  return (
    <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
      {SUBSCORES.map((s) => {
        const vals = reviews.map((r) => r[s.key] as number | undefined).filter((v): v is number => typeof v === "number");
        if (!vals.length) return null;
        const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
        return (
          <div key={s.key}>
            <div className="flex justify-between">
              <dt>{s.label}</dt>
              <dd className="font-display font-semibold">{scoreLabel(avg)}</dd>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-sunken">
              <div className="h-full rounded-full bg-forest" style={{ width: `${avg * 10}%` }} />
            </div>
          </div>
        );
      })}
    </dl>
  );
}

export function ReviewList({ reviews }: { reviews: Review[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? reviews : reviews.slice(0, 3);
  return (
    <>
      {/* Eén lijst met lijnen ertussen, geen kaartjes met schaduw (README 75) */}
      <ul className="divide-y divide-line border-y border-line">
        {shown.map((r) => (
          <li key={r.id} className="py-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{r.authorName}</p>
                <p className="text-sm text-muted">
                  {r.visitedMonth ? `Geweest in ${formatMonth(r.visitedMonth)}` : formatMonth(r.createdAt)}
                  {r.vehicle ? `, met een ${r.vehicle}` : ""}
                </p>
              </div>
              <span className="grid h-9 min-w-9 place-items-center rounded-lg rounded-bl-none bg-forest px-1.5 font-display font-semibold text-on-forest">
                {r.rating}
              </span>
            </div>
            {r.title && <p className="mt-3 font-display text-lg font-semibold">{r.title}</p>}
            <p className="mt-1 whitespace-pre-line text-ink-2">{r.body}</p>
          </li>
        ))}
      </ul>
      {reviews.length > 3 && !all && (
        <button type="button" onClick={() => setAll(true)} className="mt-3 h-12 rounded-lg border border-line px-5 font-semibold hover:border-forest">
          Toon alle {pluralize(reviews.length, "review", "reviews")}
        </button>
      )}
    </>
  );
}

function ScorePicker({
  label,
  value,
  onChange,
  required,
  errorId,
}: {
  label: string;
  value?: number;
  onChange: (n: number) => void;
  required?: boolean;
  /** id van de foutmelding als dit cijfer ontbreekt */
  errorId?: string;
}) {
  const name = useId();
  return (
    <div role="radiogroup" aria-labelledby={`${name}-label`} aria-required={required || undefined} aria-invalid={errorId ? true : undefined} aria-describedby={errorId}>
      <span id={`${name}-label`} className="mb-2 block font-semibold">
        {label}
        {required && <span className="text-alert"> *</span>}
      </span>
      {/* Echte keuzerondjes (pijltjestoetsen, R31). Twee rijen van vijf, zodat elk cijfer een tikdoel van minstens 44 px is */}
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <label key={n} className="relative flex cursor-pointer">
            <input
              type="radio"
              name={name}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer appearance-none opacity-0"
            />
            <span className="grid h-11 w-full place-items-center rounded-lg border border-line font-display font-semibold transition-colors peer-checked:border-forest peer-checked:bg-forest peer-checked:text-on-forest peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest">
              {n}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

const R = "review";
const input = "h-12 w-full rounded-lg border border-field bg-surface px-3 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest";

export function WriteReview({ placeId, placeName, slug }: { placeId: string; placeName: string; slug: string }) {
  const { session } = useSession();
  const { formRef, error: err, setError: setErr } = useFormError();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [departure, setDeparture] = useState<DepartureAnswer>("");
  // Concept uit de browser: de beginwaarden van de velden. `formKey` laat het formulier ze opnieuw inlezen.
  const [draft, setDraft] = useState<ReviewDraft | null>(null);
  const [formKey, setFormKey] = useState(0);
  // Zonder account: eerst een code per mail, dan versturen
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const back = `/plek/${slug}#review`;

  function openSheet() {
    const d = loadDraft(placeId);
    if (d) {
      setDraft(d);
      setScores(d.scores);
      setDeparture(d.departure);
      setFormKey((k) => k + 1);
    }
    setOpen(true);
  }

  // Terug na inloggen (via /inloggen of de link in de mail): de sheet gaat vanzelf open, met het concept
  useEffect(() => {
    const check = () => {
      if (location.hash === "#review") openSheet();
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeId]);

  function persist() {
    const form = formRef.current;
    if (!form) return;
    const f = new FormData(form);
    const s = (name: string) => String(formValue(f, name) ?? "");
    saveDraft(placeId, {
      scores,
      departure,
      checkout: s("checkout"),
      title: s("title"),
      body: s("body"),
      month: s("month"),
      vehicle: s("vehicle"),
      name: s("name"),
    });
  }

  // Cijfers en vertrektijd zijn knoppen, geen velden: ook die meteen bewaren
  useEffect(() => {
    if (open && !done) persist();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scores, departure]);

  async function sendReview(form: FormData) {
    const sb = await supabase();
    const month = String(formValue(form, "month") || "");
    const { error } = await sb.rpc("submit_review", {
      p_place_id: placeId,
      p_author_name: String(formValue(form, "name")),
      p_rating: scores.rating,
      p_score_location: scores.location ?? null,
      p_score_quiet: scores.quiet ?? null,
      p_score_facilities: scores.facilities ?? null,
      p_score_value: scores.value ?? null,
      p_title: String(formValue(form, "title") || ""),
      p_body: String(formValue(form, "body")),
      p_vehicle: String(formValue(form, "vehicle") || "") || null,
      p_visited_month: month ? `${month}-01` : null,
    });
    if (error) throw error;
    if (departure) {
      // De vertrektijd gaat als inzending naar beheer, net als bij Doe mee. Een fout hier houdt de review niet tegen.
      const email = (await sb.auth.getSession()).data.session?.user.email ?? "";
      await sb.rpc("submit_place", {
        p_kind: "correctie",
        p_place_id: placeId,
        p_payload: {
          onderwerp: "vertrektijd",
          plek: placeName,
          vertrek: departure,
          vertrek_uiterlijk: departure === "vast" ? formValue(form, "checkout") : null,
          hoe_weet_je_het: "zelf gestaan (review)",
        },
        p_contact_name: String(formValue(form, "name") || ""),
        p_contact_email: email,
      });
    }
    clearDraft(placeId);
    setDone(true);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (formValue(form, "website")) return; // honeypot
    if (!scores.rating) {
      setErr(fieldError(null, "Geef een totaalcijfer."));
      return;
    }
    persist();
    setBusy(true);
    setErr(null);
    if (!session && !sentTo) {
      // Stap 1 zonder account: code mailen. De link in dezelfde mail brengt je terug naar dit formulier.
      const address = String(formValue(form, "email") || "").trim();
      try {
        await signInWithEmail(address, back);
        setSentTo(address);
      } catch (e) {
        // Een ongeldig adres hoort bij het veld, de rest (te vaak, geen verbinding) bij het formulier
        const fe = formError(e, REVIEW_RULES);
        setErr(fe.field === "email" ? fe : fieldError(null, authErrorMessage((e as Error).message)));
      }
      setBusy(false);
      return;
    }
    if (!session && sentTo) {
      // Stap 2: met de code ben je ingelogd en is je e-mailadres bevestigd
      try {
        await verifyEmailCode(sentTo, code);
      } catch (e) {
        const msg = codeErrorMessage((e as Error).message);
        setErr(fieldError(msg.startsWith("Deze code") ? "code" : null, msg));
        setBusy(false);
        return;
      }
    }
    try {
      await sendReview(form);
    } catch (e) {
      setErr(formError(e, REVIEW_RULES));
    }
    setBusy(false);
  }

  async function resend() {
    if (!sentTo) return;
    setBusy(true);
    setErr(null);
    try {
      await signInWithEmail(sentTo, back);
      setCode("");
    } catch (e) {
      setErr(fieldError(null, authErrorMessage((e as Error).message)));
    }
    setBusy(false);
  }

  const meta = (session?.user.user_metadata ?? {}) as { full_name?: string; name?: string };
  const accountName = meta.full_name || meta.name || "";
  const defaultName = draft?.name || accountName;

  // De sessie komt soms pas binnen als het formulier al open staat: dan alsnog de naam van het account invullen
  useEffect(() => {
    const field = formRef.current?.elements.namedItem("name");
    if (open && accountName && field instanceof HTMLInputElement && !field.value) field.value = accountName;
  }, [open, accountName, formKey, formRef]);
  const label = session ? "Review versturen" : sentTo ? "Bevestigen en versturen" : "Stuur mij een code";

  return (
    <>
      <button type="button" onClick={openSheet} className="flex h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 font-semibold hover:border-forest">
        <Icon name="edit" size={19} /> Schrijf een review
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={done ? "Bedankt voor je review" : `Review voor ${placeName}`}>
        {done ? (
          <div className="pb-4">
            <SuccessNote>
              <p className="text-lg">Je review is ontvangen. We controleren hem en plaatsen hem meestal binnen twee werkdagen.</p>
            </SuccessNote>
            <button type="button" onClick={() => setOpen(false)} className="mt-6 h-12 w-full rounded-lg bg-forest font-semibold text-on-forest">
              Sluiten
            </button>
          </div>
        ) : (
          <form key={formKey} ref={formRef} onSubmit={submit} onChange={persist} className="space-y-5 pb-4" data-testid="review-form">
            <ScorePicker
              label="Totaalcijfer"
              required
              value={scores.rating}
              onChange={(n) => setScores((s) => ({ ...s, rating: n }))}
              errorId={err && !err.field && !scores.rating ? "review-fout" : undefined}
            />
            <details className="rounded-lg bg-sunken p-4">
              <summary className="-my-2.5 cursor-pointer py-2.5 font-semibold">Cijfers per onderdeel (optioneel)</summary>
              <div className="mt-4 space-y-4">
                <ScorePicker label="Ligging" value={scores.location} onChange={(n) => setScores((s) => ({ ...s, location: n }))} />
                <ScorePicker label="Rust" value={scores.quiet} onChange={(n) => setScores((s) => ({ ...s, quiet: n }))} />
                <ScorePicker label="Voorzieningen" value={scores.facilities} onChange={(n) => setScores((s) => ({ ...s, facilities: n }))} />
                <ScorePicker label="Prijs/kwaliteit" value={scores.value} onChange={(n) => setScores((s) => ({ ...s, value: n }))} />
              </div>
            </details>
            <div>
              <label className="block">
                <span className="mb-1.5 block font-semibold">Titel (optioneel)</span>
                <input name="title" maxLength={120} defaultValue={draft?.title} className={input} {...fieldAria(err, R, "title")} />
              </label>
              <FieldError error={err} form={R} field="title" />
            </div>
            <div>
              <label className="block">
                <span className="mb-1.5 block font-semibold">
                  Je ervaring <span className="text-alert">*</span>
                </span>
                <textarea
                  name="body"
                  required
                  minLength={20}
                  maxLength={3000}
                  rows={5}
                  defaultValue={draft?.body}
                  className={`${input} h-auto py-2`}
                  placeholder="Wat moeten andere camperaars weten?"
                  {...fieldAria(err, R, "body")}
                />
              </label>
              <FieldError error={err} form={R} field="body" />
            </div>
            <DepartureRadios
              id="review-vertrek"
              label="Hoe laat moest je weg? (optioneel)"
              value={departure}
              onChange={setDeparture}
              fieldClass={input}
              checkoutDefault={draft?.checkout || undefined}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block font-semibold">Wanneer was je er?</span>
                <input name="month" type="month" defaultValue={draft?.month} className={input} />
              </label>
              <label className="block">
                <span className="mb-1.5 block font-semibold">Voertuig</span>
                <select name="vehicle" className={input} defaultValue={draft?.vehicle ?? ""}>
                  <option value="">Zeg ik liever niet</option>
                  <option value="camper">Camper</option>
                  <option value="buscamper">Buscamper</option>
                  <option value="caravan">Caravan</option>
                  <option value="overig">Anders</option>
                </select>
              </label>
            </div>
            <div>
              <label className="block">
                <span className="mb-1.5 block font-semibold">
                  Je naam <span className="text-alert">*</span>
                </span>
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={60}
                  defaultValue={defaultName}
                  autoComplete="given-name"
                  className={input}
                  {...fieldAria(err, R, "name")}
                />
                <span className="mt-1 block text-sm text-muted">Wordt bij je review getoond.</span>
              </label>
              <FieldError error={err} form={R} field="name" />
            </div>

            {session ? (
              <p className="text-sm text-muted" data-testid="review-account">
                Je verstuurt deze review vanuit je account{session.user.email ? ` (${session.user.email})` : ""}. Je e-mailadres is niet zichtbaar.
              </p>
            ) : sentTo ? (
              <div className="rounded-lg bg-forest-tint p-4" role="status">
                <p className="font-semibold text-forest">Check je mail</p>
                <p className="mt-1 text-ink-2">
                  We hebben een code gestuurd naar <strong>{sentTo}</strong>. Vul hem hieronder in, dan versturen we je review. Geen
                  mail? Kijk ook in je spammap.
                </p>
                <div>
                  <label className="mt-3 block">
                    <span className="mb-1.5 block font-semibold">Code uit de mail</span>
                    <input
                      name="code"
                      value={code}
                      onChange={(e) => setCode(cleanCode(e.target.value))}
                      required
                      autoFocus
                      autoComplete="one-time-code"
                      inputMode="numeric"
                      enterKeyHint="done"
                      pattern="[0-9]{6,10}"
                      maxLength={10}
                      className={`${input} text-center font-mono text-xl tracking-[0.3em]`}
                      {...fieldAria(err, R, "code")}
                    />
                  </label>
                  <FieldError error={err} form={R} field="code" />
                </div>
                <div className="mt-2 flex flex-wrap gap-x-6">
                  <button type="button" onClick={resend} disabled={busy} className="min-h-11 font-semibold text-forest underline disabled:opacity-60">
                    Nieuwe code sturen
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSentTo(null);
                      setCode("");
                      setErr(null);
                    }}
                    className="min-h-11 font-semibold text-forest underline"
                  >
                    Ander e-mailadres gebruiken
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-sunken p-4" data-testid="review-confirm">
                <div>
                  <label className="block">
                    <span className="mb-1.5 block font-semibold">
                      Je e-mailadres <span className="text-alert">*</span>
                    </span>
                    <input name="email" type="email" required autoComplete="email" inputMode="email" enterKeyHint="send" className={input} {...fieldAria(err, R, "email")} />
                  </label>
                  <FieldError error={err} form={R} field="email" />
                </div>
                <p className="mt-2 text-sm text-ink-2">
                  We mailen je een code. Daarmee bevestig je je e-mailadres en maak je een account (vanaf 16 jaar). Je adres is
                  nooit zichtbaar.
                </p>
                <p className="mt-2 text-sm">
                  <Link href={`/inloggen?next=${encodeURIComponent(back)}`} onClick={persist} className="font-semibold text-forest underline">
                    Liever inloggen met Google, Apple of Facebook
                  </Link>
                  <span className="text-muted">. Wat je al schreef, blijft bewaard.</span>
                </p>
              </div>
            )}

            <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
            <FormAlert error={err} id="review-fout" />
            <button
              type="submit"
              disabled={busy || (!session && !!sentTo && code.length < 6)}
              className="h-12 w-full rounded-lg bg-forest hover:bg-forest-deep font-display text-lg font-semibold text-on-forest disabled:opacity-60"
            >
              {busy ? "Versturen…" : label}
            </button>
          </form>
        )}
      </Sheet>
    </>
  );
}

// ── Fout melden ─────────────────────────────────────────────────────────────

const ANSWERS: [FacilityAnswer, string][] = [
  ["ja", "Ja"],
  ["nee", "Nee"],
  ["", "Weet ik niet"],
];

/** Per voorziening ja, nee of "weet ik niet", met wat we nu weten als beginstand */
function FacilityChoices({ value, onChange }: { value: Record<FacilityKey, FacilityAnswer>; onChange: (k: FacilityKey, a: FacilityAnswer) => void }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-1 font-semibold">Wat is er op deze plek?</legend>
      {FACILITIES.map((fac) => (
        <RadioCards
            key={fac.key}
            groupClassName="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"
            label={fac.label}
            labelId={`vz-${fac.key}`}
            labelClassName=""
            options={ANSWERS}
            value={value[fac.key]}
            onChange={(a) => onChange(fac.key, a)}
            className="flex gap-1"
            cardClassName="min-h-11 px-3 text-sm"
          />
      ))}
    </fieldset>
  );
}

/** Onderwerpen van een correctie; de waarde gaat als `onderwerp` mee naar beheer ("vertrektijd" leest de server zelf) */
const SUBJECTS: [string, string][] = [
  ["vertrektijd", "Vertrektijd"],
  ["prijs", "Prijs"],
  ["aankomst", "Aankomst"],
  ["reserveren", "Reserveren"],
  ["voorzieningen", "Voorzieningen"],
  ["seizoen", "Openingsperiode"],
  ["contact", "Contactgegevens"],
  ["locatie", "Locatie"],
  ["foto", "Foto"],
  ["gesloten", "De plek bestaat niet meer"],
  ["anders", "Anders"],
];

/** Voorbeeld in het tekstvak, zodat je weet wat we nodig hebben */
const HINT: Record<string, string> = {
  vertrektijd: "Bijvoorbeeld: vertrek uiterlijk 12:00, staat op het bord bij de ingang",
  prijs: "Bijvoorbeeld: € 18 per nacht, toeristenbelasting € 1,50 per persoon",
  aankomst: "Bijvoorbeeld: aankomen kan van 14:00 tot 21:00",
  reserveren: "Bijvoorbeeld: in juli en augustus moet je reserveren",
  seizoen: "Bijvoorbeeld: open van 1 april tot 31 oktober",
  contact: "Bijvoorbeeld: het nieuwe telefoonnummer of de website",
  locatie: "Bijvoorbeeld: de ingang ligt aan de Dorpsstraat, niet aan de dijk",
  foto: "Welke foto klopt niet, en waarom?",
  gesloten: "Wat weet je erover? Sinds wanneer?",
  anders: "Wat klopt er niet?",
};

export function ReportProblem({
  placeId,
  placeName,
  topic,
  label = "Gegevens corrigeren of aanvullen",
  facilities = {},
  context,
  quiet = false,
}: {
  placeId: string;
  placeName: string;
  topic?: string;
  label?: string;
  /** Rustige tekstlink zonder icoon, voor "Klopt dit niet?" in een cel van het beslisblok */
  quiet?: boolean;
  /** Extra uitleg voor schermlezers bij een korte knoptekst ("Weet jij dit?" → "De prijs doorgeven") */
  context?: string;
  /** Wat we nu over de voorzieningen weten; beginstand van "Wat is er op deze plek?" */
  facilities?: Partial<Pick<PlaceFacilities, FacilityKey>>;
}) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [subject, setSubject] = useState<string | undefined>(topic);
  const [answers, setAnswers] = useState(() => facilityAnswers(facilities));

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (formValue(f, "website")) return;
    if (!subject) return;
    const changes = subject === "voorzieningen" ? facilityChanges(facilities, answers) : {};
    const details = String(formValue(f, "details") ?? "").trim();
    if (subject === "voorzieningen" ? !Object.keys(changes).length && !details : details.length < 5) {
      setErr(subject === "voorzieningen" ? "Je hebt nog niets aangepast. Kies ja of nee bij een voorziening of schrijf een toelichting." : "Schrijf kort wat er niet klopt.");
      return;
    }
    setBusy(true);
    setErr(null);
    const { error } = await (await supabase()).rpc("submit_place", {
      p_kind: formValue(f, "owner") ? "eigenaar" : "correctie",
      p_place_id: placeId,
      p_payload: {
        onderwerp: subject,
        toelichting: details,
        plek: placeName,
        ...(Object.keys(changes).length ? { voorzieningen: changes } : {}),
      },
      p_contact_name: String(formValue(f, "name") || ""),
      p_contact_email: String(formValue(f, "email") || ""),
    });
    setBusy(false);
    if (error) setErr(errorMessage(error));
    else setDone(true);
  }

  return (
    <>
      {quiet ? (
        <button type="button" onClick={() => setOpen(true)} className="-my-1 flex min-h-11 items-center font-semibold text-ink-2 underline underline-offset-2 hover:text-forest">
          {label}
          {context && <span className="sr-only"> {context}</span>}
        </button>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="flex h-11 items-center gap-2 font-semibold text-forest underline">
          <Icon name={context ? "help" : "edit"} size={18} /> {label}
          {context && <span className="sr-only"> {context}</span>}
        </button>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title={done ? "Bedankt voor je melding" : "Gegevens corrigeren of aanvullen"}>
        {done ? (
          <div className="pb-4">
            <SuccessNote>
              <p className="text-lg">Je melding is binnen en wacht op controle.</p>
              <p className="mt-2 text-ink-2">We bekijken hem {CHECK_TERM}. Klopt het, dan passen we de gegevens op de site aan.</p>
            </SuccessNote>
            <button type="button" onClick={() => setOpen(false)} className="mt-6 h-12 w-full rounded-lg bg-forest font-semibold text-on-forest">
              Sluiten
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4 pb-4">
            {/* Eerst kiezen wat je wilt aanpassen, daarna alleen de velden die daarbij horen (UX-audit 27 november, D13) */}
            <fieldset>
              <legend className="mb-2 font-semibold">Wat wil je aanpassen?</legend>
              <div className="grid gap-1 sm:grid-cols-2">
                {SUBJECTS.map(([value, text]) => (
                  <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-line px-3 has-[:checked]:border-forest has-[:checked]:bg-forest-tint">
                    <input type="radio" name="topic" value={value} checked={subject === value} onChange={() => { setSubject(value); setErr(null); }} className="h-5 w-5 accent-[var(--forest)]" />
                    {text}
                  </label>
                ))}
              </div>
            </fieldset>
            {subject === "foto" && (
              <p className="rounded-lg bg-sunken px-3 py-2 text-ink-2">
                Een foto voeg je toe met <span className="font-semibold">Foto toevoegen</span>, onder Klopt er iets niet? op deze pagina. Is een foto
                verkeerd, schrijf dan hieronder welke.
              </p>
            )}
            {subject === "voorzieningen" && <FacilityChoices value={answers} onChange={(k, a) => setAnswers((cur) => ({ ...cur, [k]: a }))} />}
            {subject && (
              <div>
              <label className="block">
                <span className="mb-1.5 block font-semibold">{subject === "voorzieningen" ? "Toelichting (optioneel)" : "Wat is de juiste informatie?"}</span>
                <textarea
                  name="details"
                  rows={4}
                  placeholder={HINT[subject]}
                  aria-invalid={err ? true : undefined}
                  aria-describedby={err ? "melding-fout" : undefined}
                  className={`${input} h-auto py-2`}
                />
              </label>
                {err && (
                  <p id="melding-fout" role="alert" className="mt-1.5 font-semibold text-alert">
                    {err}
                  </p>
                )}
              </div>
            )}
            {subject && (
            <>
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" name="owner" className="h-5 w-5 accent-[var(--forest)]" /> Ik ben de eigenaar of beheerder
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block font-semibold">Naam (optioneel)</span>
                <input name="name" className={input} autoComplete="name" />
              </label>
              <label className="block">
                <span className="mb-1.5 block font-semibold">E-mail (optioneel)</span>
                <input name="email" type="email" className={input} autoComplete="email" />
              </label>
            </div>
            <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
            <button type="submit" disabled={busy} className="h-12 w-full rounded-lg bg-forest hover:bg-forest-deep font-display text-lg font-semibold text-on-forest disabled:opacity-60">
              {busy ? "Versturen…" : "Versturen"}
            </button>
            </>
            )}
          </form>
        )}
      </Sheet>
    </>
  );
}

export function TrackView({ slug, name, town }: { slug: string; name: string; town: string }) {
  useEffect(() => track("place_view", { slug }), [slug]);
  // Laatst bekeken, alleen op dit toestel: het zoekvak toont ze als je het leeg opent (UX-audit Z1)
  useEffect(() => rememberViewed({ slug, name, town }), [slug, name, town]);
  return null;
}

export function ShareButton({ title, text, className = "", variant = "full" }: { title: string; text?: string; className?: string; variant?: "full" | "tile" }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const url = location.href;
        if (navigator.share) {
          try {
            // De tekst met vertrekregel en prijs, zodat een WhatsApp-groep het ziet zonder de link te openen (U3)
            await navigator.share({ title, text, url });
          } catch {
            /* geannuleerd */
          }
        } else {
          await navigator.clipboard.writeText(text ? `${text}\n${url}` : url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }
      }}
      className={
        variant === "tile"
          ? `${ACTION_TILE} ${className}`
          : `flex h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 font-semibold hover:border-forest ${className}`
      }
    >
      <Icon name={copied ? "check" : "share"} size={variant === "tile" ? 21 : 19} />
      {copied ? (variant === "tile" ? "Gekopieerd" : "Link gekopieerd") : "Delen"}
    </button>
  );
}

/**
 * ", mogelijk verouderd" achter "Laatste update" als de laatste controle meer dan 12 maanden geleden is (PRD,
 * "Databronnen"). Pas na hydratatie: de pagina staat in de cache en "nu" is de datum van de bezoeker.
 */
export function OutdatedNote({ verifiedAt, departureCheckedAt }: { verifiedAt?: string; departureCheckedAt?: string }) {
  const hydrated = useHydrated();
  if (!hydrated || !isPossiblyOutdated({ verifiedAt, departureCheckedAt })) return null;
  // UX-audit 27 november 2026 (besluit V5): halfvet met icoon, geen foutkleur. Het is een signaal, geen fout
  return (
    <span className="inline-flex items-center gap-1 font-semibold text-ink-2" data-testid="outdated">
      , <Icon name="clock" size={15} className="shrink-0" /> mogelijk verouderd
    </span>
  );
}
