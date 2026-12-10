"use client";

import Link from "next/link";
import { startTransition, useCallback, useEffect, useRef, useState, ViewTransition } from "react";
import { useRouter } from "next/navigation";
import { departureKind, FACILITIES, openStatus, type DepartureFacts } from "@/lib/search";
import { looksLikeGraphic, photoProxy, upgradePhotoUrl, type PhoneCrop } from "@/lib/photos";
import { distanceKm, formatKm } from "@/lib/geo";
import { useMyLocation } from "@/lib/my-location";
import { arrivalText, cardPrice, departureShort, scoreLabel, scoreWord } from "@/lib/format";
import { useSaved, useTrip } from "@/lib/store";
import { isIncomplete } from "@/lib/place-status";
import { useHydrated } from "@/lib/use-media";
import { track } from "@/lib/track";
import { SUPABASE_URL } from "@/lib/env";
import { ACTION_TILE } from "@/lib/action-tile";
import { DeferPhotosContext, usePhotoGate } from "@/lib/photo-gate";
import { KIND_LABEL, type PlaceSummary } from "@/lib/types";
import { Icon } from "./icons";
import { QuickMenu, useLongPress } from "./quick-menu";
import { KIND_SIGN, Sign, type SignName } from "./sign";
import { NavigateButton } from "./navigate";
import { SaveListsSheet } from "./save-lists-sheet";

// ── Foto met nette terugval ─────────────────────────────────────────────────

/** Bronnen voor een foto op volle grootte (schermvullend bekijken): verkleinde WebP, dan de grote versie, dan het origineel */
export function fullPhotoSources(src: string): string[] {
  const upgraded = upgradePhotoUrl(src);
  const ownStorage = src.startsWith(`${SUPABASE_URL}/storage/`);
  return [...new Set([...(ownStorage ? [] : [photoProxy(upgraded, 2000).replace("&fit=cover", "&fit=inside")]), upgraded, src])];
}

/**
 * Fotomaten (breedte van de verkleinde WebP). Telefoon = smaller dan sm (640 px): daar is het vak kleiner, dus een
 * kleinere foto via <picture> (meting 30 november 2026, trage 4G: zoekfoto's 69% en de galerijfoto 42% minder bytes).
 * - thumb: vak van 64 px (Mijn reis, kaartpaneel)
 * - row: rij in de zoeklijst, 84 × 63 px op de telefoon, 144 px breed vanaf sm
 * - small: kaart (16:10) over de volle breedte van de telefoon of in een raster
 * - large: galerij op de plekpagina; op de telefoon 960 (ruim 2× scherp op 412 px), groter 1280
 */
const PHOTO_WIDTH = {
  thumb: { all: 320 },
  row: { all: 640, phone: 320 },
  small: { all: 640 },
  large: { all: 1280, phone: 960 },
} satisfies Record<string, { all: number; phone?: number }>;
type PhotoSize = keyof typeof PHOTO_WIDTH;
const PHONE_MEDIA = "(max-width: 639.98px)";
const photoWidths = (size: PhotoSize): { all: number; phone?: number } => PHOTO_WIDTH[size];

export function PlacePhoto({
  src,
  alt,
  kind,
  town,
  className = "",
  sizes = "small",
  eager = sizes === "large",
  onFail,
  onLoad,
  phoneCrop,
}: {
  src?: string;
  alt: string;
  kind?: string;
  town?: string;
  className?: string;
  sizes?: PhotoSize;
  /** Bovenaan de pagina: meteen laden (grootste beeld bij openen, LCP) */
  eager?: boolean;
  onFail?: () => void;
  /** De foto staat (scherp genoeg) in beeld */
  onLoad?: () => void;
  /** Op de telefoon een uitsnede op de maat van het vak */
  phoneCrop?: PhoneCrop;
}) {
  // Volgorde: verkleinde WebP van de grote versie (wsrv.nl), de grote versie zelf, het origineel van de site.
  // wsrv.nl vergroot nooit (&we), dus de echte breedte blijft meetbaar voor de scherptecheck hieronder. Bewust geen
  // srcset met breedtes: daarmee rekent de browser naturalWidth om naar schermpixels en lijkt elke foto te klein. Een
  // <source> per schermbreedte zonder breedte-aanduiding houdt naturalWidth gelijk aan de echte pixels.
  const { all: w, phone: phoneW } = photoWidths(sizes);
  const upgraded = src ? upgradePhotoUrl(src) : undefined;
  const ownStorage = !!src?.startsWith(`${SUPABASE_URL}/storage/`);
  const sources = src && upgraded ? [...new Set([...(ownStorage ? [] : [photoProxy(upgraded, w)]), upgraded, src])] : [];
  // Kleinere WebP (of uitsnede) voor de telefoon, alleen bij de eerste bron. Mislukt die, dan eerst de eerste bron zonder
  // telefoonversie: een nieuwe uitsnede kan mislukken waar de gewone versie al in de cache van wsrv.nl staat (een bron-site
  // die niet meer antwoordt, gezien op 10 december 2026), en pas daarna de volgende bron.
  const phoneSrc =
    !ownStorage && upgraded && (phoneCrop || phoneW)
      ? phoneCrop
        ? photoProxy(upgraded, phoneCrop.w, phoneCrop.h)
        : photoProxy(upgraded, phoneW!)
      : undefined;
  const [phoneFailed, setPhoneFailed] = useState(false);
  // Onder de vouw op de start: pas na het laden van de pagina (lib/photo-gate.ts)
  const mayLoad = usePhotoGate(eager);
  const [stage, setStage] = useState(0);
  const [failed, setFailed] = useState(false);
  // Welke bron de browser koos (telefoon of groter), voor de vervaagde rand bij een passend getoonde foto
  const [shown, setShown] = useState<string>();
  // Logo, tekening of een foto met een heel andere verhouding: passend tonen in plaats van half bijsnijden
  const [fit, setFit] = useState<"cover" | "photo" | "graphic">(src && looksLikeGraphic(src) ? "graphic" : "cover");
  const ref = useRef<HTMLImageElement>(null);
  const current = sources[stage];
  const pos = /\babsolute\b/.test(className) ? "" : "relative";
  // Volgende bron proberen; als alle bronnen op zijn, valt de foto af (tekening of volgende foto)
  const fail = useCallback(() => {
    if (!phoneFailed && phoneSrc && ref.current?.currentSrc === phoneSrc) setPhoneFailed(true);
    else setStage((s) => s + 1);
  }, [phoneSrc, phoneFailed]);
  const exhausted = sources.length > 0 && stage >= sources.length;
  useEffect(() => {
    if (exhausted) onFail?.();
  }, [exhausted, onFail]);
  const loaded = useCallback(() => {
    const img = ref.current;
    if (!img?.naturalWidth) return;
    // Te klein voor dit vak wordt onscherp: dan liever de tekening (kaart) of de volgende foto (galerij)
    if (img.naturalWidth < (sizes === "large" ? 640 : 320)) {
      setFailed(true);
      onFail?.();
      return;
    }
    setShown(img.currentSrc || undefined);
    const ratio = img.naturalWidth / img.naturalHeight;
    const box = img.parentElement ? img.parentElement.clientWidth / Math.max(1, img.parentElement.clientHeight) : 1.6;
    // Een PNG die groot is en een fotoverhouding heeft, is een foto (luchtfoto, sfeerbeeld), geen logo
    if (fit === "graphic" && src && !/logo|embleem/i.test(src) && img.naturalWidth >= 800 && ratio >= 1.2 && ratio <= 2.2) {
      setFit("cover");
      return;
    }
    onLoad?.();
    // Alleen in de grote galerij; een smalle kaartfoto mag gewoon bijgesneden worden
    if (sizes === "large" && fit === "cover" && (ratio / box > 1.8 || box / ratio > 1.45)) setFit("photo");
  }, [sizes, onFail, onLoad, fit, src]);
  // Een foto die al vóór de hydratatie laadde of faalde, mist het load- of error-event
  useEffect(() => {
    const img = ref.current;
    if (!img?.complete) return;
    if (img.naturalWidth === 0) fail();
    else loaded();
  }, [fail, loaded]);
  if (!mayLoad && current) {
    // Wacht nog: hetzelfde rustige vlak als waar de foto komt, zonder tekst (de foto is er wel)
    return <div className={`${pos} overflow-hidden bg-sunken ${className}`} />;
  }
  if (!current || failed || exhausted) {
    // Geen foto: een rustig leeg vlak met het soort plek, geen tekening of nepfoto (docs/stijlgids.md §10)
    return (
      <div
        className={`${pos} flex flex-col items-center justify-center gap-1.5 overflow-hidden bg-sunken text-muted ${className}`}
        role="img"
        aria-label={`${alt} (nog geen foto)`}
      >
        <Sign name={KIND_SIGN[kind ?? "camperplaats"] ?? "camper"} size={sizes === "large" ? 36 : 28} state="unknown" />
        {sizes === "large" && <span className="text-sm">Nog geen foto{town ? ` van deze plek in ${town}` : ""}</span>}
      </div>
    );
  }
  return (
    <div className={`${pos} overflow-hidden ${fit === "graphic" ? "bg-surface" : "bg-sunken"} ${className}`}>
      {/* Bij een passend getoonde foto vult een vervaagde kopie de randen, zodat er geen lege balken staan */}
      {fit === "photo" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={shown ?? current} alt="" aria-hidden="true" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl" />
      )}
      {/* contents: de picture telt niet mee in de opmaak, de foto vult het vak zoals voorheen */}
      <picture key={phoneFailed ? `${current}#` : current} className="contents">
      {stage === 0 && phoneSrc && !phoneFailed && <source media={PHONE_MEDIA} srcSet={phoneSrc} />}
      <img
        ref={ref}
        src={current}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={fail}
        onLoad={loaded}
        className={`relative h-full w-full ${fit === "cover" ? "object-cover" : fit === "graphic" ? "object-contain p-[8%]" : "object-contain"}`}
      />
      </picture>
    </div>
  );
}

/** Foto met bronvermelding; de vermelding verdwijnt als de foto niet laadt (dan staat er een tekening) */
/**
 * Bestemmingstegel-foto op de start met naam, aantal en bronvermelding. Laadt een foto niet, dan de volgende kandidaat
 * (design-audit 26 november 2026: Zeeland stond zonder foto tussen tegels met foto). De bron staat als rustige regel
 * onder het aantal, zonder eigen vlak, zodat hij nooit over de tekst valt.
 */
export function CreditedPhoto({
  photos,
  alt,
  title,
  subtitle,
  className = "",
  eager = false,
  phoneCrop,
}: {
  photos: { src: string; credit?: string }[];
  alt: string;
  title: string;
  subtitle: string;
  className?: string;
  /** Bovenin beeld: meteen en met voorrang laden */
  eager?: boolean;
  /** Op de telefoon een uitsnede op de maat van de tegel */
  phoneCrop?: PhoneCrop;
}) {
  const [index, setIndex] = useState(0);
  const onFail = useCallback(() => setIndex((i) => i + 1), []);
  const photo = photos[index];
  return (
    <>
      <PlacePhoto key={photo?.src ?? "leeg"} src={photo?.src} alt={alt} className={className} eager={eager} onFail={onFail} phoneCrop={phoneCrop} />
      <div className="absolute inset-0 bg-gradient-to-t from-[#14281d]/80 via-[#14281d]/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
        <h3 className="font-display text-h3 font-semibold text-[#fffcf6]">{title}</h3>
        <p className="text-sm font-semibold text-[#efe9dc]">{subtitle}</p>
        {/* Eén regel: een webadres midden in het woord breken is lelijker dan afkappen; de hele bron staat in title
            (tekstcheck 27 november 2026) */}
        {photo?.credit && <p className="truncate text-sm text-[#efe9dc]/85" title={`Foto: ${photo.credit}`}>Foto: {photo.credit}</p>}
      </div>
    </>
  );
}

/** Foto's hierbinnen laden pas na de pagina, behalve die met `eager` (lib/photo-gate.ts) */
export function DeferPhotos({ children }: { children: React.ReactNode }) {
  return <DeferPhotosContext value>{children}</DeferPhotosContext>;
}

// ── Score ───────────────────────────────────────────────────────────────────

export function ScoreBadge({ avg, count, size = "md" }: { avg?: number; count: number; size?: "md" | "lg" }) {
  if (!avg || !count) return size === "lg" ? <span className="text-sm text-muted">Nog geen reviews</span> : null;
  return (
    <span className="flex items-center gap-2">
      <span
        className={`grid place-items-center rounded-lg rounded-bl-none bg-forest font-display font-semibold text-on-forest ${
          size === "lg" ? "h-11 min-w-11 px-2 text-lg" : "h-8 min-w-8 px-1.5 text-sm"
        }`}
      >
        {scoreLabel(avg)}
      </span>
      <span className="leading-tight">
        <span className={`block font-semibold ${size === "lg" ? "text-base" : "text-sm"}`}>{scoreWord(avg)}</span>
        <span className="block text-sm text-muted">
          {count} {count === 1 ? "review" : "reviews"}
        </span>
      </span>
    </span>
  );
}

// ── Bewaren ─────────────────────────────────────────────────────────────────

/**
 * Hartje: bewaren ("vind ik leuk"), los van de route (besluit Patrick, 1 december 2026). De naam van de knop noemt de
 * plek en blijft gelijk; aria-pressed zegt of hij bewaard is (review november R55). De brede knop op de plekpagina houdt
 * zijn zichtbare tekst als naam (WCAG 2.5.3); daar staat de plek al in de kop.
 */
export function SaveButton(props: { slug: string; name: string; variant?: "icon" | "full" | "plain" | "bar" | "tile" }) {
  const [open, setOpen] = useState(false);
  // De pop-up (en zijn abonnement op de lijsten) pas na de eerste tik: anders luistert elke kaart in een lange lijst mee
  const [used, setUsed] = useState(false);
  return (
    <>
      <SaveHeart
        {...props}
        onOpen={() => {
          setUsed(true);
          setOpen(true);
        }}
      />
      {/* De pop-up staat in een portal, maar React-events borrelen toch naar de kaart of rij eromheen (link, lang
          indrukken, hover op de kaart). Hier houden ze op. */}
      {used && (
        <span className="contents" onClick={stop} onPointerDown={stop} onPointerUp={stop} onMouseDown={stop} onContextMenu={stop} onKeyDown={stop}>
          <SaveListsSheet open={open} onClose={() => setOpen(false)} slug={props.slug} name={props.name} />
        </span>
      )}
    </>
  );
}

const stop = (e: React.SyntheticEvent) => e.stopPropagation();

/**
 * Het hartje zelf. Leeg: bewaart meteen en opent de pop-up met lijsten (besluit Patrick, 3 december 2026, zoals bij een
 * webwinkel). Vol: opent de pop-up, met daarin "Niet meer bewaren". De pop-up vervangt de melding "Bewaard".
 */
function SaveHeart({ slug, name, variant = "icon", onOpen }: { slug: string; name: string; variant?: "icon" | "full" | "plain" | "bar" | "tile"; onOpen: () => void }) {
  const list = useSaved();
  const saved = list.has(slug);
  const toggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!saved) {
      list.save(slug);
      track("save", { slug });
    }
    onOpen();
  };
  if (variant === "tile")
    return (
      <button type="button" onClick={toggle} aria-pressed={saved} aria-haspopup="dialog" className={`${ACTION_TILE} aria-pressed:border-forest aria-pressed:bg-forest-tint aria-pressed:text-forest`}>
        <Icon name="heart" size={21} filled={saved} className={saved ? "animate-pop" : ""} />
        {saved ? "Bewaard" : "Bewaren"}
      </button>
    );
  if (variant === "full")
    return (
      <button
        aria-haspopup="dialog"
        type="button"
        onClick={toggle}
        aria-pressed={saved}
        className="flex h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 font-semibold transition-colors hover:border-forest aria-pressed:border-forest aria-pressed:bg-forest-tint aria-pressed:text-forest"
      >
        <Icon name="heart" size={20} filled={saved} className={saved ? "animate-pop" : ""} />
        {saved ? "Bewaard" : "Bewaren"}
      </button>
    );
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-haspopup="dialog"
      aria-label={`${name} bewaren`}
      // "bar": zelfde vierkant met rand als bellen en website in de actiebalk; "icon": op een foto, daar helpt de schaduw
      className={`grid h-11 w-11 place-items-center transition-transform active:scale-90 ${
        variant === "bar" ? "rounded-lg border border-line bg-surface" : variant === "plain" ? "rounded-full" : "rounded-full bg-surface/95 shadow-lift"
      }`}
    >
      <Icon name="heart" size={21} filled={saved} className={saved ? "animate-pop text-forest" : "text-ink"} />
    </button>
  );
}

/**
 * Plek in de route (Mijn reis) zetten of eruit halen. Los van bewaren: een route is de volgorde waarin je rijdt.
 * `compact`: kleinere knop in een lijst (Bewaard).
 */
export function RouteButton({ slug, name, compact = false }: { slug: string; name: string; compact?: boolean }) {
  const trip = useTrip();
  const inRoute = trip.has(slug);
  const toggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    trip.toggle(slug);
    if (!inRoute) window.dispatchEvent(new CustomEvent("vrijstaan:bewaard", { detail: { kind: "route" } }));
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={inRoute}
      aria-label={compact ? `${name} ${inRoute ? "staat in je route" : "aan route toevoegen"}` : undefined}
      // In een lijst (compact) een rustige tekstknop zonder rand: anders lijkt elke rij een extra hoofdknop te hebben
      className={
        compact
          ? "-mr-2 flex h-11 items-center gap-1.5 rounded-md px-2 font-semibold text-forest hover:bg-sunken aria-pressed:text-ink-2"
          : "flex h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 font-semibold transition-colors hover:border-forest aria-pressed:border-forest aria-pressed:bg-forest-tint aria-pressed:text-forest"
      }
    >
      <Icon name={inRoute ? "check" : "route"} size={compact ? 18 : 20} />
      {inRoute ? "In je route" : "Aan route toevoegen"}
    </button>
  );
}

// ── Voorzieningen als bordjes ───────────────────────────────────────────────

function FacilitySigns({ place, max = 5, size = 28 }: { place: PlaceSummary; max?: number; size?: number }) {
  const present = FACILITIES.filter((f) => place[f.key] === true);
  const shown = present.slice(0, max);
  if (!shown.length) return null;
  return (
    <ul className="flex items-center gap-1" aria-label={`Voorzieningen: ${present.map((f) => f.label.toLowerCase()).join(", ")}`}>
      {shown.map((f) => (
        <li key={f.key} title={f.label}>
          <Sign name={f.icon as SignName} size={size} />
        </li>
      ))}
      {present.length > max && <li className="pl-1 text-sm font-semibold text-muted">+{present.length - max}</li>}
    </ul>
  );
}

// ── Resultaatkaart ──────────────────────────────────────────────────────────

/** Seizoensstatus als klein label; alleen als het seizoen bekend is */
export function OpenChip({ place, onlyClosed = false }: { place: Pick<PlaceSummary, "openAllYear" | "season">; onlyClosed?: boolean }) {
  // "Nu open" hangt af van de datum van de bezoeker: pas na hydratatie berekenen
  const hydrated = useHydrated();
  const status = hydrated ? openStatus(place) : undefined;
  if (!status || (onlyClosed && status.open)) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${status.open ? "text-forest" : "text-alert"}`}>
      <span className={`h-2 w-2 rounded-full ${status.open ? "bg-forest" : "bg-alert"}`} aria-hidden="true" />
      {status.label}
    </span>
  );
}

/** Aankomst of toegang in een paar woorden, alleen wat de bron noemt */
function arrivalShort(p: Pick<PlaceSummary, "checkinFrom" | "checkinUntil" | "access24h" | "accessHours">): string | undefined {
  const arrival = arrivalText(p);
  if (arrival) return arrival;
  if (p.access24h) return "Dag en nacht open";
  if (p.accessHours) return `Poort open ${p.accessHours}`;
  return undefined;
}

export function PlaceCard({
  place,
  km,
  distanceLabel,
  active,
  onHover,
  layout = "row",
  eager,
  leadDistance = false,
}: {
  place: PlaceSummary;
  km?: number;
  /** Eigen afstandstekst (bijv. echte rijtijd); vervangt de hemelsbrede afstand */
  distanceLabel?: React.ReactNode;
  /** Afstand direct onder de naam in plaats van onderaan (Dichtbij: rijtijd is daar het hoofdgegeven) */
  leadDistance?: boolean;
  active?: boolean;
  onHover?: (slug: string | null) => void;
  layout?: "row" | "stack";
  /** Eerste kaarten van een lijst: foto meteen laden */
  eager?: boolean;
}) {
  const stack = layout === "stack";
  // Afstand: rijtijd van de pagina, anders vanaf je eigen locatie (blijft op het apparaat), anders vanaf de zoekplek
  const me = useMyLocation().pos;
  const fromMe = me ? distanceKm(me, place) : undefined;
  const distance =
    distanceLabel ??
    (fromMe !== undefined ? (
      <span className="inline-flex items-center gap-1">
        <Icon name="locate" size={14} className="shrink-0" /> {formatKm(fromMe)} van je locatie
      </span>
    ) : (
      km !== undefined && (
        <span className="inline-flex items-center gap-1">
          <Icon name="locate" size={14} className="shrink-0" /> {formatKm(km)} hemelsbreed
        </span>
      )
    ));
  const arrival = arrivalShort(place);
  if (!stack) return <PlaceRow place={place} distance={distance} active={active} onHover={onHover} eager={eager} leadDistance={leadDistance} />;
  const hasWhen = Boolean(departureShort(place) || isIncomplete(place) || arrival);
  return (
    <article
      data-slug={place.slug}
      onMouseEnter={() => onHover?.(place.slug)}
      onMouseLeave={() => onHover?.(null)}
      // Rand van 1 px, geen schaduw (besluit eigenaar 30 oktober 2026, README 75). Subgrid: elke regel (foto, vertrek,
      // naam, status, prijs) staat op dezelfde hoogte als bij de kaarten ernaast, en alle kaarten zijn even hoog
      // (design-audit 2 november 2026). Zonder subgrid-ouder (CARD_GRID) is het een gewone kolom.
      className={`group relative row-span-5 grid grid-rows-subgrid gap-0 overflow-hidden rounded-lg border bg-surface transition-colors duration-150 ${
        active ? "border-forest" : "border-line hover:border-ink-2/40"
      } has-[a:focus-visible]:outline-3 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-forest`}
    >
      {/* Vaste verhouding voor elke kaart, met of zonder foto; overflow-hidden voorkomt dat een grote foto het vak oprekt */}
      <div className="relative aspect-[16/10] overflow-hidden">
        <ViewTransition name={`foto-${place.slug}`} share="photo-morph" default="none">
          <PlacePhoto src={place.imageUrl} alt={`Foto van ${place.name}`} kind={place.kind} town={place.town} eager={eager} className="absolute inset-0" />
        </ViewTransition>
        {place.priceEur === 0 && (
          <span className="absolute top-2 left-2 rounded-md bg-surface px-2 py-0.5 font-display text-sm font-semibold text-ink">Gratis</span>
        )}
      </div>
      {/* Boven de link-overlay van de titel, anders opent een tik op het hartje de plek */}
      <div className="absolute top-3 right-3 z-10">
        <SaveButton slug={place.slug} name={place.name} variant="icon" />
      </div>
      {/* Wanneer eerst: de vertrekregel is waar je op kiest (review 23 oktober 2026), daarna aankomen */}
      <div className="min-w-0 space-y-1 px-4 pt-4">
        {hasWhen && (
          <>
            <DepartureChip place={place} />
            {arrival && <p className="text-sm text-ink-2">{arrival}</p>}
          </>
        )}
      </div>
      {/* Waar: naam, soort en plaats, afstand */}
      <div className="min-w-0 px-4 pt-2">
        <h3 className="line-clamp-2 font-display text-h3 font-semibold text-ink hyphens-auto" title={place.name}>
          <Link href={`/plek/${place.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none" prefetch={false}>
            {place.name}
          </Link>
        </h3>
        <p className="truncate text-sm text-ink-2" title={`${place.town}, ${place.province}`}>
          {place.kind ? KIND_LABEL[place.kind] : "Camperplaats"} in {place.town}
        </p>
        {distance && <p className="truncate text-sm font-semibold text-ink-2">{distance}</p>}
      </div>
      {/* Hoe: open of dicht, score. Leeg vak bij een kaart zonder deze gegevens, zodat de rest gelijk blijft */}
      <div className="flex min-w-0 flex-col items-start gap-2 px-4 pt-2 empty:pt-0">
        <OpenChip place={place} />
        {place.ratingCount > 0 && <ScoreBadge avg={place.ratingAvg} count={place.ratingCount} />}
      </div>
      {/* Wat en hoeveel: voorzieningen links, prijs rechts, op één basislijn onderaan elke kaart */}
      <div className="flex items-end justify-between gap-2 px-4 pt-3 pb-4">
        <FacilitySigns place={place} max={5} size={26} />
        <CardPrice place={place} />
      </div>
    </article>
  );
}

/**
 * Resultaat als compacte rij van ±110 px (redesign 30 oktober 2026, UX-audit): zo staan er op een telefoon vier tot vijf
 * plekken op één scherm. Volgorde zoals de stijlgids: wanneer (vertrekregel), waar (naam, plaats, afstand), hoe goed
 * (score) en wat het kost (prijs met toeslagen). Voorzieningen en aankomst staan op de plekpagina.
 */
function PlaceRow({
  place,
  distance,
  active,
  onHover,
  eager,
  leadDistance = false,
}: {
  place: PlaceSummary;
  distance: React.ReactNode;
  active?: boolean;
  onHover?: (slug: string | null) => void;
  eager?: boolean;
  leadDistance?: boolean;
}) {
  // Lang indrukken of rechtsklikken: snelmenu (G5)
  const [menu, setMenu] = useState(false);
  const press = useLongPress(() => setMenu(true));
  return (
    <>
    <QuickMenu place={place} open={menu} onClose={() => setMenu(false)} />
    <article
      data-slug={place.slug}
      {...press}
      onMouseEnter={() => onHover?.(place.slug)}
      onMouseLeave={() => onHover?.(null)}
      // Eén lijst met een lijn onder elke rij (besluit eigenaar 30 oktober en 1 november 2026): geen kaartjes, geen schaduw.
      // De lijn tekent de lijst (ResultList); de actieve rij (kaart) krijgt een bosgroene streep links.
      className={`group relative flex min-h-24 gap-3 py-3 select-none [-webkit-touch-callout:none] transition-colors duration-150 has-[a:focus-visible]:outline-3 has-[a:focus-visible]:-outline-offset-3 has-[a:focus-visible]:outline-forest ${
        active ? "bg-forest-tint shadow-[inset_3px_0_0_var(--color-forest)]" : "hover:bg-sunken/50"
      }`}
    >
      {/* Telefoon: vaste foto van 84 × 63 px (4:3, UI/UX-plan T9), hooguit 30% van de rij zodat grote tekst ruimte houdt
          (R31); vanaf sm 144 px breed over de hele rijhoogte */}
      <div className="relative h-[3.9375rem] w-[min(5.25rem,30%)] shrink-0 self-start overflow-hidden rounded-md sm:h-auto sm:w-36 sm:self-stretch">
        <ViewTransition name={`foto-${place.slug}`} share="photo-morph" default="none">
          {/* Absoluut: de foto bepaalt de hoogte van de rij niet, dus elke rij is even hoog (R55) */}
          <PlacePhoto src={place.imageUrl} alt={`Foto van ${place.name}`} kind={place.kind} town={place.town} sizes="row" eager={eager} className="absolute inset-0 h-full w-full" />
        </ViewTransition>
      </div>
      {/* Vertrektijd is het kernfeit: de regel krijgt de hele breedte naast de foto, alleen het hartje staat ernaast.
          Zo valt "Geen vaste vertrektijd" op een telefoon van 390 px niet meer weg achter de prijs (bètaronde 1 november 2026). */}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 pr-1">
        <div className="flex min-h-6 min-w-0 items-start gap-2">
          <div className="min-w-0 flex-1">
            <DepartureChip place={place} compact />
          </div>
          {/* Tikvlak 44 px, met negatieve marge zodat de regel niet hoger wordt; -mr zet het hartje recht boven de prijs */}
          <div className="relative z-10 -my-2.5 -mr-3 shrink-0">
            <SaveButton slug={place.slug} name={place.name} variant="plain" />
          </div>
        </div>
        {/* Past de prijs er niet naast (grote tekst), dan gaat hij eronder */}
        <div className="flex min-w-0 flex-1 flex-wrap gap-x-2">
        <div className="flex min-w-0 flex-[1_1_6rem] flex-col gap-0.5">
          <h3 className="line-clamp-3 font-display text-h3 font-semibold text-ink hyphens-auto">
            <Link href={`/plek/${place.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none" prefetch={false}>
              {place.name}
            </Link>
          </h3>
          {leadDistance && distance && <p className="truncate text-ink" data-testid="lead-distance">{distance}</p>}
          <p className="line-clamp-2 text-sm text-ink-2" title={`${place.town}, ${place.province}`}>
            {place.kind ? KIND_LABEL[place.kind] : "Camperplaats"} in {place.town}
          </p>
          <div className="mt-auto flex min-w-0 items-center gap-2 text-sm">
            {place.ratingCount > 0 && place.ratingAvg ? (
              <span className="inline-flex shrink-0 items-center gap-1" aria-label={`Score ${scoreLabel(place.ratingAvg)} uit ${place.ratingCount} reviews`}>
                <span className="rounded-sm bg-forest px-1.5 font-display font-semibold text-on-forest tabular-nums">{scoreLabel(place.ratingAvg)}</span>
                <span className="text-muted">({place.ratingCount})</span>
              </span>
            ) : null}
            {distance && !leadDistance && <span className="truncate font-semibold text-ink-2">{distance}</span>}
            <OpenChip place={place} onlyClosed />
          </div>
        </div>
        <div className="relative z-10 ml-auto flex max-w-full shrink-0 flex-col items-end justify-end">
          <RowPrice place={place} />
        </div>
        </div>
      </div>
    </article>
    </>
  );
}

/**
 * Prijs in de rij: één duidelijke prijsregel (UI/UX-plan T26, 26 november 2026): het bedrag met "per nacht", of
 * "+ toeslagen" als er toeslagen bij komen. Het totaal voor 2 personen staat op de plekpagina.
 */
function RowPrice({ place }: { place: PlaceSummary }) {
  const price = cardPrice(place);
  if (!price) return <p className="max-w-16 text-right text-sm leading-tight text-muted">Prijs onbekend</p>;
  const sub = price.extras || place.touristTaxIncluded === false ? "+ toeslagen" : price.perNight ? "per nacht" : undefined;
  return (
    <div className="text-right leading-tight">
      <p className="font-display text-lg leading-none font-semibold text-ink tabular-nums">{price.value}</p>
      {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
    </div>
  );
}

/**
 * Laadstaat van een lijst met plekken: rijen in de vorm van de echte lijst, zodat er niets verspringt als de plekken
 * binnenkomen (Patrick, 1 december 2026: "ik mis een goede skeleton"). Voor schermlezers één korte melding.
 */
export function ListSkeleton({ rows = 4, label = "Plekken laden…" }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className="border-t border-line">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

/** Laadstaat van de route (Mijn reis): kop, samenvatting, tabs en stops in de echte vorm */
export function TripSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-3 pt-3 min-[360px]:px-4 sm:px-6 sm:pt-5">
      <div className="h-12 max-w-md animate-pulse rounded-lg bg-sunken" />
      <div className="mt-6 h-8 w-40 animate-pulse rounded bg-sunken" />
      <div className="mt-3 h-4 w-56 animate-pulse rounded bg-sunken" />
      <div className="mt-6 h-12 animate-pulse border-b border-line" />
      <div className="mt-4 max-w-3xl">
        <ListSkeleton rows={3} label="Je route laden…" />
      </div>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="flex min-h-24 gap-3 border-b border-line py-3">
      <div className="h-[3.9375rem] w-21 shrink-0 animate-pulse rounded-md bg-sunken sm:h-[5.75rem] sm:w-36" />
      <div className="flex-1 space-y-3 py-1">
        <div className="h-4 w-24 animate-pulse rounded bg-sunken" />
        <div className="h-6 w-3/4 animate-pulse rounded bg-sunken" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-sunken" />
        <div className="flex gap-1 pt-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-7 w-7 animate-pulse rounded-md bg-sunken" />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Vertrekregel op de kaart: groen als je kunt vertrekken wanneer je wilt */
export function DepartureChip({ place, compact = false }: { place: DepartureFacts; compact?: boolean }) {
  const label = departureShort(place);
  if (!label) {
    // Onvolledig: geen vertrekregel. Grijs, met tekst, zodat het niet alleen op kleur leunt (PRD, besluit 18 oktober 2026)
    if (!isIncomplete(place)) return null;
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-md bg-sunken px-1.5 py-0.5 text-sm leading-tight font-semibold text-muted ${compact ? "self-start" : ""}`}>
        <Sign name="clock" size={16} state="unknown" />
        Vertrektijd onbekend
      </span>
    );
  }
  const kind = departureKind(place);
  // Groen bij geen vaste vertrektijd (een bron is genoeg); met voorwaarde of afgewezen valt het onder "onbekend"
  const style = kind === "vrij" ? "bg-forest-tint text-forest" : kind === "uitslapers" ? "bg-lake-tint text-lake" : "bg-sunken text-ink-2";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-sm leading-tight font-semibold ${style} ${compact ? "max-w-full self-start" : ""}`}>
      <Sign name="clock" size={16} state={kind === "vrij" || kind === "uitslapers" ? "on" : "unknown"} tone={kind === "uitslapers" ? "lake" : "forest"} />
      {/* Nooit afkappen: liever een tweede regel dan "Geen vaste vertr…" (stijlgids §11a) */}
      {/* In een lijst kort: de groene badge zegt al dat er geen vaste tijd is; zo past hij op één regel en blijven rijen
          even hoog (R55). De plekpagina toont de hele zin. */}
      {compact ? <span className="min-w-0">{label === "Per 24 uur, geen vaste tijd" ? "Per 24 uur" : label}</span> : label}
    </span>
  );
}

/** Prijs op één regel ("vanaf € 18 per nacht"), voor het kaartpaneel waar de ruimte krap is */
function InlinePrice({ place }: { place: PlaceSummary }) {
  const price = cardPrice(place);
  if (!price) return <span className="text-sm text-muted">Prijs onbekend</span>;
  const sub = price.extras || place.touristTaxIncluded === false ? "+ toeslagen" : price.perNight ? "per nacht" : undefined;
  return (
    <span className="whitespace-nowrap">
      <span className="font-display text-h3 font-semibold text-ink">{price.value}</span>
      {sub && <span className="ml-1 text-sm text-ink-2">{sub}</span>}
    </span>
  );
}

function CardPrice({ place }: { place: PlaceSummary }) {
  const price = cardPrice(place);
  if (!price) return <p className="ml-auto max-w-20 shrink-0 text-right text-sm leading-tight text-muted">Prijs onbekend</p>;
  // Eén prijsregel, net als in de rij (UI/UX-plan T26): "+ toeslagen" als er iets bij komt, anders "per nacht".
  // Het totaal voor 2 personen met toeristenbelasting en stroom staat op de plekpagina.
  const sub = price.extras || place.touristTaxIncluded === false ? "+ toeslagen" : price.perNight ? "per nacht" : undefined;
  return (
    <div className="ml-auto shrink-0 text-right leading-tight">
      {place.priceFrom && <p className="text-sm text-muted">vanaf</p>}
      <p className="font-display text-xl leading-none font-semibold text-ink sm:text-2xl">{place.priceFrom ? price.value.replace(/^vanaf /, "") : price.value}</p>
      {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
    </div>
  );
}

/**
 * Gekozen plek onderaan de kaart (concept "Kaart eerst", 29 oktober 2026): na een tik op een stip schuift één plek
 * omhoog met wat je onderweg wilt weten (vertrek, aankomst, prijs) en de knoppen Route openen en Bekijk plek, plus het hartje. Vervangt op de
 * telefoon de kleine popup van de kaart.
 */
/** Hoe ver je het paneel moet vegen (px): omhoog opent de plek, omlaag sluit het */
const PICK_OPEN = 56;
const PICK_CLOSE = 72;

/** Opzij vegen naar de vorige of volgende plek (UX-audit G3) */
const PICK_SIDE = 60;

export function MapPick({
  place,
  onClose,
  onPrev,
  onNext,
  position,
  drive,
}: {
  place: PlaceSummary;
  /** Rijtijd vanaf je locatie (Dichtbij), onder de naam */
  drive?: React.ReactNode;
  onClose: () => void;
  /** Vorige en volgende plek in de volgorde van de lijst (G3); ook met opzij vegen */
  onPrev?: () => void;
  onNext?: () => void;
  /** "3 van 12" */
  position?: string;
}) {
  const arrival = arrivalShort(place);
  const router = useRouter();
  const href = `/plek/${place.slug}`;
  // Vegen zoals in een kaart-app (redesign 18 november 2026): omhoog naar de plekpagina, omlaag dicht. De knoppen
  // Route openen en Bekijk plek blijven de gewone weg; vegen is een snelkoppeling. Opzij vegen: vorige of volgende plek (G3).
  const drag = useRef<{ id: number; y: number; x: number; moved: boolean; axis?: "x" | "y" } | null>(null);
  const [dy, setDy] = useState(0);
  const [dx, setDx] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    router.prefetch(href);
  }, [router, href]);
  const release = () => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (!d?.moved) return setDy(0);
    if (d.axis === "x") {
      setDx(0);
      if (dx <= -PICK_SIDE) onNext?.();
      else if (dx >= PICK_SIDE) onPrev?.();
      return;
    }
    if (dy <= -PICK_OPEN) {
      setLeaving(true);
      startTransition(() => router.push(href));
    } else if (dy >= PICK_CLOSE) onClose();
    else setDy(0);
  };
  return (
    <section
      aria-label={`Gekozen plek: ${place.name}`}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        drag.current = { id: e.pointerId, y: e.clientY, x: e.clientX, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const raw = e.clientY - d.y;
        const side = e.clientX - d.x;
        if (!d.moved) {
          if (Math.abs(raw) < 8 && Math.abs(side) < 8) return;
          d.moved = true;
          // Richting ligt vast na de eerste beweging; opzij alleen als er een vorige of volgende is
          d.axis = Math.abs(side) > Math.abs(raw) && (onPrev || onNext) ? "x" : "y";
          setDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        if (d.axis === "x") return setDx(side * 0.6);
        // Omhoog met weerstand (het paneel rekt een beetje mee), omlaag volgt het je vinger
        setDy(raw < 0 ? Math.max(raw * 0.5, -PICK_OPEN * 1.6) : raw);
      }}
      onPointerUp={release}
      onPointerCancel={() => {
        drag.current = null;
        setDragging(false);
        setDy(0);
        setDx(0);
      }}
      // Na vegen geen klik op de knop waar je vinger losliet
      onClickCapture={(e) => {
        if (dy !== 0 || dx !== 0 || leaving) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      style={{
        transform: leaving ? `translateY(${-PICK_OPEN * 1.6}px)` : dx ? `translateX(${dx}px)` : dy ? `translateY(${dy}px)` : undefined,
        opacity: leaving ? 0 : dy > 0 ? Math.max(0.4, 1 - dy / 240) : undefined,
        transition: dragging ? "none" : "transform 220ms var(--ease-out), opacity 220ms var(--ease-out)",
      }}
      // Boven de cookiebalk zolang die er staat (--cookie-banner-h, gezet door cookie-banner.tsx)
      className="animate-rise absolute inset-x-2 bottom-[calc(0.5rem+var(--cookie-banner-h,0px))] z-20 touch-none rounded-2xl bg-surface p-3 pt-1 shadow-float select-none"
    >
      {/* Compact (kaartronde 30 november 2026): bovenregel met vorige, greepje en positie, volgende en sluiten; geen
          aparte rij met pijlen en geen voorzieningen meer, zodat Route openen ook op een iPhone SE in beeld blijft.
          Greepje: zegt "je kunt dit omhoog vegen"; de knop Bekijk plek doet hetzelfde */}
      <div className="-mx-1 flex h-11 items-center">
        {onPrev || onNext ? (
          <button type="button" onClick={onPrev} disabled={!onPrev} aria-label="Vorige plek" className="grid h-11 w-11 place-items-center rounded-lg hover:bg-sunken disabled:opacity-30">
            <Icon name="chevronLeft" size={20} />
          </button>
        ) : (
          <span className="w-11" />
        )}
        <div className="flex flex-1 flex-col items-center gap-1">
          <span aria-hidden="true" className="block h-1 w-10 rounded-full bg-line" />
          {position && <span className="text-sm leading-none text-muted tabular-nums">{position}</span>}
        </div>
        {onPrev || onNext ? (
          <button type="button" onClick={onNext} disabled={!onNext} aria-label="Volgende plek" className="grid h-11 w-11 place-items-center rounded-lg hover:bg-sunken disabled:opacity-30">
            <Icon name="chevronRight" size={20} />
          </button>
        ) : (
          <span className="w-11" />
        )}
        <button type="button" onClick={onClose} aria-label="Sluiten" className="grid h-11 w-11 place-items-center rounded-full text-muted hover:bg-sunken">
          <Icon name="x" size={18} />
        </button>
      </div>
      {/* Zelfde volgorde als de plekpagina: wat en waar, vertrek, prijs, aankomst */}
      <div className="flex gap-3">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-sunken">
          <PlacePhoto src={place.imageUrl} alt={`Foto van ${place.name}`} kind={place.kind} town={place.town} sizes="thumb" className="h-full w-full" />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <h2 className="line-clamp-2 font-display text-h3 font-semibold">{place.name}</h2>
          {drive && <p className="text-ink">{drive}</p>}
          <p className="truncate text-sm text-ink-2">
            {place.kind ? KIND_LABEL[place.kind] : "Camperplaats"} in {place.town}
          </p>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <DepartureChip place={place} />
        <InlinePrice place={place} />
      </div>
      {arrival && <p className="mt-1 text-sm text-ink-2">{arrival}</p>}
      <div className="mt-3 grid grid-cols-[1fr_1fr_auto] items-center gap-2">
        {/* Onder 360 px zonder icoon, zodat "Route openen" op één regel past (iPhone SE) */}
        <NavigateButton to={place} slug={place.slug} className="flex h-12 items-center justify-center gap-2 rounded-lg bg-forest px-2 font-semibold whitespace-nowrap text-on-forest hover:bg-forest-deep">
          <Icon name="route" size={18} className="hidden min-[360px]:block" /> Route openen
        </NavigateButton>
        <Link
          href={`/plek/${place.slug}`}
          className="flex h-12 items-center justify-center rounded-lg border border-line bg-surface font-semibold text-ink hover:border-forest"
        >
          Bekijk plek
        </Link>
        <SaveButton slug={place.slug} name={place.name} variant="bar" />
      </div>
    </section>
  );
}

/** Resultaten als één lijst: een lijn boven de eerste en onder elke rij, geen ruimte ertussen (README 75) */
export const RESULT_LIST = "border-t border-line [&>li]:border-b [&>li]:border-line";
