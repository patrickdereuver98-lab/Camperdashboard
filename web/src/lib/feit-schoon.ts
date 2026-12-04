// Controles voor feiten en contactgegevens uit zoekrondes (plan camperplaatsen, stap 4b, 4 december 2026).
// Gedeeld door scripts/conceptplekken-contact.ts en scripts/conceptplekken-feiten.ts.

const GIDS =
  /(park4night|campercontact|camperplaatsen\.|camping\.info|stellplatz|promobil|anwb|acsi|eurocampings|booking\.com|tripadvisor|campspace|pitchup|camperstop|farmcamps|hipcamp|nomady|campertunity|meinwomo|openvan|facebook|instagram|wa\.me|linktr\.ee|google\.|goo\.gl|youtube|tiktok|linkedin|telefoonboek|detelefoongids|kvk\.nl|bedrijvenpagina|opendi|cylex|zoek\.officielebekendmakingen)/i;

/** Eigen website: geldige http(s)-URL, geen gids, platform of sociaal netwerk */
export function schoneWebsite(u: string | null | undefined): string | null {
  if (!u) return null;
  const t = u.trim();
  let url: URL;
  try { url = new URL(t.startsWith("http") ? t : `https://${t}`); } catch { return null; }
  if (!/^https?:$/.test(url.protocol) || !/\.[a-z]{2,}$/i.test(url.hostname) || GIDS.test(url.hostname + url.pathname)) return null;
  return url.toString();
}

/** Nederlands telefoonnummer (10 cijfers), niet het algemene gemeentenummer 14 0xx; schrijfwijze zoals gevonden */
export function schoonNummer(t: string | null | undefined): string | null {
  if (!t) return null;
  const cijfers = t.replace(/[^\d+]/g, "").replace(/^\+31/, "0").replace(/^0031/, "0").replace(/^0\(0\)/, "0");
  if (!/^0\d{9}$/.test(cijfers) || /^014\d/.test(cijfers)) return null;
  return t.trim();
}

export function schoneMail(t: string | null | undefined): string | null {
  const m = t?.trim().toLowerCase();
  return m && /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(m) ? m : null;
}

const BOOL = ["power", "water", "dump_station", "toilet", "shower", "dogs", "reservation", "open_all_year"] as const;
const INT = ["capacity", "max_stay_nights"] as const;
export const KERNVELDEN = [...BOOL, ...INT, "departure", "checkout_until", "price_eur", "price_note", "season"] as const;

export type Feit = { field: string; value: unknown; quote: string; url: string };

const WOORD = ["nul", "een", "twee", "drie", "vier", "vijf", "zes", "zeven", "acht", "negen", "tien", "elf", "twaalf"];
/** Staat het getal in het citaat: als cijfer, voluit ("twee") of als uren (72 uur = 3 nachten) */
function getalInCitaat(n: number, quote: string, uren = false): boolean {
  const q = quote.toLowerCase();
  if (new RegExp(`(^|\\D)${n}(\\D|$)`).test(q)) return true;
  if (WOORD[n] && new RegExp(`\\b${WOORD[n]}\\b`).test(q)) return true;
  return uren && new RegExp(`(^|\\D)${n * 24}\\s*(uur|hour|hours|stunden|h)\\b`).test(q);
}

/**
 * Waarde in het formaat van de kolom, of null als hij niet klopt. Het citaat moet het feit onderbouwen: minstens 15
 * tekens, en bij tijden, bedragen en aantallen staat het getal in het citaat (bronnenbeleid §2).
 * kort: voorstel voor de Triage Inbox (Beheer beslist); dan mag het citaat een tabelregel uit een gids zijn ("Dogs
 * allowed", "EUR 19.5"), minstens 6 tekens. Zonder kort (direct op de plek) geldt de regel van 15 tekens.
 */
export function schoonFeit(f: Feit, opties: { kort?: boolean } = {}): { field: string; value: string | number | boolean } | null {
  const quote = (f.quote ?? "").trim();
  if (quote.length < (opties.kort ? 6 : 15) || quote.length > 500 || !/^https:\/\//.test(f.url ?? "")) return null;
  const v = f.value;
  if ((BOOL as readonly string[]).includes(f.field)) return typeof v === "boolean" ? { field: f.field, value: v } : null;
  if ((INT as readonly string[]).includes(f.field)) {
    const n = typeof v === "number" ? v : Number(v);
    return Number.isInteger(n) && n > 0 && n < 1000 && getalInCitaat(n, quote, f.field === "max_stay_nights") ? { field: f.field, value: n } : null;
  }
  if (f.field === "price_eur") {
    const n = typeof v === "number" ? v : Number(String(v).replace(",", "."));
    if (!Number.isFinite(n) || n < 0 || n > 150) return null;
    if (n === 0) return /(gratis|kosteloos|free|kostenlos|geen kosten)/i.test(quote) ? { field: f.field, value: 0 } : null;
    const euro = String(Math.trunc(n));
    return quote.includes(euro) ? { field: f.field, value: Math.round(n * 100) / 100 } : null;
  }
  if (f.field === "departure") return v === "vast" || v === "vrij" || v === "per24" ? { field: f.field, value: v } : null;
  if (f.field === "checkout_until") {
    const m = /^([01]?\d|2[0-3])[:.]([0-5]\d)$/.exec(String(v).trim());
    if (!m) return null;
    const tijd = `${m[1].padStart(2, "0")}:${m[2]}`;
    return quote.includes(String(Number(m[1]))) ? { field: f.field, value: tijd } : null;
  }
  if (f.field === "season" || f.field === "price_note") {
    const s = String(v ?? "").trim();
    return s.length >= 3 && s.length <= 200 ? { field: f.field, value: s } : null;
  }
  return null;
}
