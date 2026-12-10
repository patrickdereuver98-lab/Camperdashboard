// Welke pagina's van een website lezen we? De vertrektijd staat zelden op de homepage, maar in de huisregels, bij
// "aankomst en vertrek", in de FAQ of bij de tarieven. We kiezen op het adres én op de linktekst, en gebruiken de
// sitemap als het menu in JavaScript staat (Wix, Squarespace en dergelijke) en de homepage dus geen links heeft.

export type Link = { url: string; text: string };

// Hoogste prioriteit eerst. Vertrektijden gaan voor: dat is het kernfeit, en prijzen staan vaak op dezelfde pagina.
export const SUBPAGES: { re: RegExp; max: number }[] = [
  // Sterk: hier staat de vertrektijd bijna altijd
  {
    re: /aankomst|vertrek|check[- ]?in|check[- ]?out|inchecken|uitchecken|huisregel|huishoudelijk|reglement|verblijfsduur|anreise|abreise|platzordnung|hausordnung|house-?rules/i,
    max: 3,
  },
  // Algemeen: vaak, maar niet altijd
  { re: /regels|praktisch|praktische|faq|veelgestelde|vragen/i, max: 2 },
  // Reserveren en boeken: daar staan vaak de tijden en het tarief (steekproef 23 oktober 2026)
  { re: /tarie|prijs|prijzen|kosten|preise|tarife|prices|rates|reserver|boeken|booking|buchen/i, max: 3 },
  { re: /camper|stellplatz|motorhome|wohnmobil|campers/i, max: 2 },
  { re: /faciliteit|voorzien|ausstattung|facilities|sanitair/i, max: 1 },
  { re: /info|informatie|openingstijden|seizoen/i, max: 1 },
  { re: /over-ons|contact|ueber-uns|about/i, max: 1 },
];

export const MAX_SUBPAGES = 10;

/**
 * Kernfeit-focus (opdracht 31 oktober 2026, B1): voor een plek zonder vertrekregel gaan huisregels, FAQ, reglement,
 * praktisch en voorwaarden vóór alles, met meer pagina's per soort. Tarieven en de rest komen daarna.
 */
export const FOCUS_SUBPAGES: { re: RegExp; max: number }[] = [
  {
    re: /aankomst|vertrek|check[- ]?in|check[- ]?out|inchecken|uitchecken|huisregel|huishoudelijk|reglement|verblijfsduur|voorwaarden|anreise|abreise|platzordnung|hausordnung|house-?rules|terms/i,
    max: 4,
  },
  { re: /regels|praktisch|praktische|faq|veelgestelde|vragen/i, max: 3 },
  ...SUBPAGES.slice(2),
];

/** PDF's per plek: 2, en 4 voor een plek zonder vertrekregel (B2) */
export const MAX_PDFS = 2;
export const FOCUS_PDFS = 4;
export const pdfMax = (focus = false) => (focus ? FOCUS_PDFS : MAX_PDFS);

/** Een kleine site (weinig eigen pagina's): dan lezen we ze allemaal, ook zonder herkenbaar trefwoord ("/over") */
export const SMALL_SITE = 8;

/**
 * Leesbaar pad van een adres ("/aankomst-en-vertrek"). Een kapotte %-reeks ("/vertrek%zz") geeft het ruwe pad en een
 * ongeldig adres een lege tekst, in plaats van een fout die de hele plek laat mislukken (review backlog 53).
 */
export function safePath(u: string): string {
  let p: string;
  try {
    p = new URL(u).pathname;
  } catch {
    return "";
  }
  try {
    return decodeURIComponent(p);
  } catch {
    return p;
  }
}

/** www.camping.nl en camping.nl zijn dezelfde site */
export const sameSite = (a: string, b: string) => a.replace(/^www\./, "") === b.replace(/^www\./, "");

/** Vaste adressen die we proberen als een site geen bruikbare links of sitemap heeft (menu in JavaScript) */
export const PROBE_PATHS = [
  "/huisregels", "/reglement", "/faq", "/veelgestelde-vragen", "/praktische-informatie", "/informatie",
  "/tarieven", "/camperplaats", "/camperplaatsen", "/aankomst-en-vertrek",
];

/** Vertrek-PDF's (reglement, huisregels, tarieven): die staan vaak alleen als bestand online */
export const PDF_RE = /reglement|huisregel|huishoudelijk|voorwaarden|tarie|prijs|platzordnung|informatie/i;

/** Links naar PDF's op dezelfde site die over regels of tarieven gaan, hoogstens `max` */
export function pdfLinks(html: string, home: URL, max = 2): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/<a\s[^>]*href=["']([^"'#]+\.pdf)(?:\?[^"']*)?["'][^>]*>([\s\S]{0,3000}?)<\/a>/gi)) {
    let u: URL;
    try {
      u = new URL(m[1], home);
    } catch {
      continue;
    }
    if (!sameSite(u.host, home.host) || !(PDF_RE.test(u.pathname) || PDF_RE.test(decode(m[2])))) continue;
    if (!out.includes(u.href)) out.push(u.href);
    if (out.length >= max) break;
  }
  return out;
}

/** Tweede laag: vanaf al gelezen pagina's (FAQ, huisregels) de links die sterk naar vertrektijden wijzen */
export function deeperLinks(htmls: string[], home: URL, visited: string[], max = 3, focus = false): string[] {
  const strong = (focus ? FOCUS_SUBPAGES : SUBPAGES)[0].re;
  const out: string[] = [];
  for (const html of htmls)
    for (const l of extractLinks(html, home)) {
      const path = safePath(l.url);
      if (visited.includes(l.url) || out.includes(l.url) || !(strong.test(path) || strong.test(l.text))) continue;
      out.push(l.url);
      if (out.length >= max) return out;
    }
  return out;
}

/**
 * Sleutel van een pagina: het pad, en bij WordPress zonder nette adressen ook het pagina-nummer ("/?page_id=21").
 * Anders vallen al die pagina's samen met de homepage en lezen we ze nooit.
 */
export function pageKey(u: URL): string {
  const id = /[?&]((?:page_id|p|pagina|page)=\d+)/.exec(u.search)?.[1];
  return u.origin.replace("://www.", "://") + u.pathname + (id ? `?${id}` : "");
}

/** Een site van één pagina: het menu springt naar stukken van de homepage ("#prijzen"). Dan bestaan er geen subpagina's. */
export const onePage = (html: string) => (html.match(/<a\s[^>]*href=["']#[a-z][^"']*["']/gi) ?? []).length >= 3;

const SKIP = /\.(pdf|jpe?g|png|gif|webp|svg|zip|docx?|xlsx?|mp4|mp3)$/i;
const NOT_CONTENT = /\/(wp-content|wp-json|feed|tag|author|category|cart|winkelwagen|checkout-cart|login|account)\b/i;

const decode = (s: string) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#?\w+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Links naar pagina's op dezelfde site, met hun zichtbare tekst. De inhoud van een link mag lang zijn: een menu-item met
 * een SVG-pijltje erin is al snel meer dan 400 tekens, en zo'n link werd vroeger weggegooid (Astra-thema: 6 van de 13
 * menulinks, waaronder "Aankomst en Vertrek"). De tekst bewaren we afgekapt op 80 tekens.
 */
export function extractLinks(html: string, home: URL): Link[] {
  const seen = new Map<string, string>();
  for (const m of html.matchAll(/<a\s[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]{0,3000}?)<\/a>/gi)) {
    let u: URL;
    try {
      u = new URL(m[1], home);
    } catch {
      continue;
    }
    if (!/^https?:$/.test(u.protocol) || !sameSite(u.host, home.host) || pageKey(u) === pageKey(home)) continue;
    if (SKIP.test(u.pathname) || NOT_CONTENT.test(u.pathname)) continue;
    const id = /[?&]((?:page_id|p|pagina|page)=\d+)/.exec(u.search)?.[1];
    const key = u.origin + u.pathname + (id ? `?${id}` : "");
    const text = decode(m[2]).slice(0, 80);
    if (!seen.has(key) || (!seen.get(key) && text)) seen.set(key, text);
  }
  return [...seen].map(([url, text]) => ({ url, text }));
}

/** Pagina-adressen uit een sitemap; bij een sitemap-index de onderliggende sitemaps */
export function parseSitemap(xml: string): { pages: string[]; sitemaps: string[] } {
  const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1].replace(/&amp;/g, "&"));
  return /<sitemapindex/i.test(xml) ? { pages: [], sitemaps: locs } : { pages: locs, sitemaps: [] };
}

/** Sitemaps uit robots.txt ("Sitemap: https://…") */
export function sitemapsFromRobots(robots: string): string[] {
  return [...robots.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]);
}

/**
 * De beste subpagina's: per soort een maximum, vertrekpagina's eerst, en binnen een soort de kortste adressen
 * (meestal de hoofdpagina van dat onderwerp, niet een blogbericht erover).
 */
export function rankLinks(links: Link[], home: URL, max = MAX_SUBPAGES, focus = false): string[] {
  const table = focus ? FOCUS_SUBPAGES : SUBPAGES;
  const perRank = new Map<number, number>();
  const ranked = links
    .filter((l) => {
      try {
        const u = new URL(l.url);
        return sameSite(u.host, home.host) && pageKey(u) !== pageKey(home) && !SKIP.test(u.pathname) && !NOT_CONTENT.test(u.pathname);
      } catch {
        return false;
      }
    })
    .map((l) => {
      const path = safePath(l.url);
      return { url: l.url, rank: table.findIndex((s) => s.re.test(path) || s.re.test(l.text)), len: path.length };
    })
    .filter((l) => l.rank >= 0)
    .sort((a, b) => a.rank - b.rank || a.len - b.len);
  const out: string[] = [];
  for (const l of ranked) {
    const n = perRank.get(l.rank) ?? 0;
    if (n >= table[l.rank].max || out.includes(l.url)) continue;
    perRank.set(l.rank, n + 1);
    out.push(l.url);
    if (out.length >= max) break;
  }
  return out;
}

/**
 * Aanvullen na de ranking: bij een kleine site alle eigen pagina's (die zonder herkenbaar trefwoord, zoals "/over"),
 * en bij weinig herkende pagina's ook de vaste adressen. `weak` is het oordeel over de herkende pagina's alleen: de
 * kleine-site-links mogen de vaste adressen en de sitemap niet overslaan (parser 42, eerste versie: 21 plekken
 * raakten daardoor hun vertrektijd kwijt). Bij een site van één pagina geen vaste adressen raden.
 */
export function addExtraPages(picked: string[], links: Link[], home: URL, weak: boolean, single: boolean): string[] {
  const out = [...picked];
  if (links.length && links.length <= SMALL_SITE)
    for (const l of links) if (out.length < MAX_SUBPAGES && !out.includes(l.url)) out.push(l.url);
  if (!single && weak)
    for (const path of PROBE_PATHS) {
      const url = new URL(path, home).href;
      if (!out.includes(url)) out.push(url);
    }
  return out;
}

/** Weinig bruikbare links op de homepage? Dan ook de sitemap proberen. */
export const needsSitemap = (picked: string[]) => picked.length < 3;

/**
 * Tekenset: uit de header, anders uit <meta charset> in het begin van de pagina. Oude sites in ISO-8859-1 zonder
 * header werden anders als UTF-8 gelezen, en dan werd "vóór" onleesbaar ("v r") en viel de vertrektijd weg.
 */
export function decodeHtml(bytes: Uint8Array, contentType: string): string {
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 4096));
  const charset =
    /charset=["']?([\w-]+)/i.exec(contentType)?.[1] ??
    /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1] ??
    "utf-8";
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
}

/**
 * Adressen om de startpagina te proberen, in volgorde. Verhuisde pagina (404) met één niveau diep adres
 * ("/minicamping"): dan de hoofdpagina van het domein; bij dieper adressen niet, want daar staan vaak meerdere
 * locaties onder één domein en dan zou een tijd van een andere plek worden overgenomen. Bij een certificaat- of
 * verbindingsfout ook de variant met/zonder www en daarna http.
 */
export function homeCandidates(website: string): string[] {
  const u = new URL(website);
  const out = [u.href];
  const parts = u.pathname.split("/").filter(Boolean);
  const depth = parts.length;
  if (depth === 1) out.push(u.origin + "/");
  // Dieper adres: één niveau hoger ("/camperplaatsen/maastricht" → "/camperplaatsen"), niet de hoofdpagina (review §4.4)
  if (depth >= 2) out.push(`${u.origin}/${parts.slice(0, -1).join("/")}/`);
  const other = new URL(u.href);
  other.hostname = u.hostname.startsWith("www.") ? u.hostname.slice(4) : `www.${u.hostname}`;
  out.push(other.href);
  if (u.protocol === "https:") {
    const http = new URL(u.href);
    http.protocol = "http:";
    out.push(http.href);
  }
  return [...new Set(out)];
}

/**
 * Een lege startpagina: geen enkele link en geen enkel veld gevonden (menu en tekst in JavaScript, een foutpagina met
 * status 200, een tijdelijk lege site). Dat is bijna altijd een haperende site, geen site die alles heeft weggehaald:
 * apply_scrape mag dan niets wissen. Zonder deze regel verloren 18 plekken in de herscrape van 23 oktober 2026 hun prijs
 * en raakten ze van gepubliceerd naar concept (Frerichsoord, Aan de Grens, De Brashoeve).
 */
export const emptySite = (linkCount: number, fieldCount: number) => linkCount === 0 && fieldCount === 0;


/** Bestaat de pagina niet (meer)? 404 en 410 zijn een antwoord, geen hapering: die tellen niet als mislukt. */
export const gone = (e: unknown) => /HTTP 4(04|10)\b/.test(String(e));

/** Uitkomst van de PDF's van één site: de gelezen teksten en hoeveel er mislukten (R21) */
export function pdfOutcome(results: { text: string | null; failed: boolean }[]): { texts: string[]; failed: number } {
  return {
    texts: results.map((r) => r.text).filter((t): t is string => !!t),
    failed: results.filter((r) => r.failed).length,
  };
}

/**
 * Werk met een harde grens: na `ms` milliseconden wordt het signaal afgebroken (lopende verzoeken stoppen) en wordt de
 * belofte afgewezen met `message`, ook als het werk zelf niet op het signaal let (DATA-16).
 */
export function withDeadline<T>(work: (signal: AbortSignal) => Promise<T>, ms: number, message: string): Promise<T> {
  const ac = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const e = new Error(message);
      ac.abort(e);
      reject(e);
    }, ms);
  });
  return Promise.race([work(ac.signal), late]).finally(() => clearTimeout(timer));
}
