// VrijStaan data-pipeline (Supabase Edge Function, Deno)
//
//   { "action": "parse", "region": "NL-GE", "places_req": 1 }  (of "points_req": 2, of allebei)
//       → Overpass-antwoorden verwerken die de database via pg_net heeft opgehaald (standaardroute); collect_osm
//         stuurt plekken en servicepunten na elkaar, elk apart
//   { "action": "osm", "region": "NL-GE" }  → Overpass rechtstreeks (handmatig; edge-IP's worden soms geweigerd)
//   { "action": "scrape", "n": 6 }          → volgende batch websites
//   { "action": "enqueue" }                 → plekken met website in de scrape-wachtrij
//   { "action": "inspect", "url": "…" }     → diagnose: gekozen pagina's en vertrekzinnen (schrijft niets)
//   { "action": "adres", "n": 40 }          → straat en postcode aanvullen via PDOK (pdok.ts)
//   { "action": "stealth_batch" | "stealth_plan" | "stealth_deeper" | "stealth_apply", … }
//       → stealth-lezer (tools/stealth-lezer, Scrapling): die haalt op, deze functie kiest en leest uit (stealth.ts)
//   { "action": "merge_master", "lists": [[…], […]], "dry_run": true }
//       → lijsten uit tools/data-collectors ontdubbelen en in geo_master zetten (merge_master.ts); eerste lijst wint
//   { "action": "promote", "dry_run": false, "n": 500 }
//       → geo_master naar places volgens de bronregels (promote_geo_master); zonder "dry_run": false alleen een proef
//   { "action": "ai", "n": 2 }               → AI-lezer: volgende plekken met nieuwe tekst naar Gemini, controle in ai.ts,
//                                              voorstellen in de Triage Inbox (alleen met GEMINI_API_KEY)
//   { "action": "ai_text", "n": 4 }          → alleen websitetekst ophalen voor de AI-lezer (niets in places)
//   { "action": "bekendmakingen" }           → publicaties over camperplaatsen ophalen (bekendmakingen.ts)
//
// Beveiliging: header `x-pipeline-key` moet gelijk zijn aan internal_secrets.pipeline_key. Sommige acties mogen ook met
// een GitHub-OIDC-token (header `x-github-oidc`) van precies één workflow op main: stealth_* van stealth-lezer.yml,
// merge_master en promote van data_pipeline.yml (workflowForAction in stealth.ts).

import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { decodeEntities, extract } from "./extract.ts";
import { mapOsm, mapPoint, placesQuery, pointsQuery, REGIONS } from "./osm.ts";
import { runMergeMaster, type MasterDb } from "./merge_master.ts";
import { addressFrom, reverseUrl } from "./pdok.ts";
import { checkQuote, type QuoteAnswer } from "./quote.ts";
import { AI_VERSION, cleanText, condense, parseAnswer, SCHEMA, SYSTEM, textHash, verifyAnswer, type SeenPage } from "./ai.ts";
import { MAX_PAGES, pageUrl, parsePage } from "./bekendmakingen.ts";
import { checkReview, corroborate, isRelevant, REVIEW_SYSTEM, REVIEW_VERSION, reviewPage, type ReviewRow, type ReviewVerdict } from "./review-lezer.ts";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.9.6";
import { bronAdres, bronPagina, bruikbareBron, vertrekzinGelezen, zelfdePagina } from "./vertrekzin.ts";
import { OIDC_AUDIENCE, OIDC_ISSUER, stealthDeeper, stealthMayWipe, stealthPages, stealthPlan, workflowClaimsOk, workflowForAction } from "./stealth.ts";
import { addExtraPages, decodeHtml, emptySite, deeperLinks, homeCandidates, sameSite, extractLinks, needsSitemap, onePage, parseSitemap, pdfLinks, pdfMax, FOCUS_PDFS, rankLinks, sitemapsFromRobots, gone, pdfOutcome, withDeadline } from "./pages.ts";

// Supabase edge runtime: werk na het antwoord laten doorlopen
declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void };

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

// Versie van de extractor. Vond een oudere versie een kernveld dat deze niet meer vindt, dan wist apply_scrape het: zo
// verdwijnen fouten van een oude parser na een volledige run. Ophogen bij elke wijziging in extract.ts.
const PARSER = "51";

const UA = "VrijStaanBot/1.0 (+https://vrijstaan.nl/bot; camperplaatsengids)";
const OVERPASS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

async function log(level: string, message: string, context: Record<string, unknown> = {}) {
  const { error } = await db.from("app_logs").insert({ level, source: "pipeline", message: message.slice(0, 2000), context });
  // Kan de log zelf niet weg, dan in elk geval in de functielogs van Supabase
  if (error) console.error(`app_logs: ${error.message}; ${level}: ${message}`);
}

async function overpass(query: string) {
  const errors: string[] = [];
  for (const url of OVERPASS) {
    try {
      const res = await fetch(`${url}?data=${encodeURIComponent(query)}`, {
        // Geen Accept-header: overpass-api.de antwoordt daarop met 406
        headers: { "User-Agent": UA },
        signal: AbortSignal.timeout(115_000),
      });
      if (res.ok) return (await res.json()).elements as Record<string, unknown>[];
      errors.push(`${new URL(url).host}: HTTP ${res.status} ${(await res.text()).slice(0, 160).replace(/\s+/g, " ")}`);
    } catch (e) {
      errors.push(`${new URL(url).host}: ${e}`);
    }
  }
  throw new Error(errors.join(" | "));
}

type Element = Record<string, unknown>;

/** OSM-elementen van één provincie in de wachtrij zetten (verwerking: pg_cron → process_osm_staging) */
async function stageOsm(region: string, elements: Element[], pointElements: Element[]) {
  const province = REGIONS[region];
  if (!province) throw new Error(`Onbekende regio ${region}`);
  const { data: run } = await db.from("ingest_runs").insert({ kind: `osm ${region}` }).select("id").single();
  try {
    const rows = elements.map(mapOsm).filter(Boolean).map((r) => ({ ...r, province }));
    const points = pointElements.map(mapPoint).filter(Boolean) as Record<string, unknown>[];
    const staged = [...rows.map((row) => ({ kind: "place", row })), ...points.map((row) => ({ kind: "point", row }))];
    for (let i = 0; i < staged.length; i += 1000) {
      const { error } = await db.from("osm_staging").insert(staged.slice(i, i + 1000));
      if (error) throw error;
    }
    const stats = { region, elements: elements.length, places: rows.length, service_points: points.length };
    await db.from("ingest_runs").update({ status: "ok", finished_at: new Date().toISOString(), stats }).eq("id", run!.id);
    await log("info", `OSM ${province}: ${rows.length} plekken en ${points.length} servicepunten in de wachtrij`, stats);
    return stats;
  } catch (e) {
    await db.from("ingest_runs").update({ status: "error", finished_at: new Date().toISOString(), stats: { error: String(e) } }).eq("id", run!.id);
    await log("error", `OSM-import ${province} mislukt: ${e}`);
    throw e;
  }
}

/** Overpass-antwoorden die de database zelf heeft opgehaald (pg_net) verwerken. collect_osm haalt plekken en
 *  servicepunten na elkaar op en stuurt ze elk apart: het ontbrekende deel is dan null en blijft leeg. */
async function runParse(region: string, placesReq: number | null, pointsReq: number | null) {
  if (placesReq === null && pointsReq === null) throw new Error("parse zonder places_req of points_req");
  const response = async (id: number | null): Promise<Element[]> => {
    if (id === null) return [];
    const { data, error } = await db.rpc("osm_response", { p_id: id });
    if (error || !data) throw new Error(`Overpass-antwoord ${id} niet gevonden (${error?.message ?? "leeg"})`);
    return JSON.parse(data).elements;
  };
  const [places, points] = await Promise.all([response(placesReq), response(pointsReq)]);
  return stageOsm(region, places, points);
}

/** Verzoeknummer uit de body: ontbreekt het, dan null (niet 0 of NaN) */
function reqId(v: unknown): number | null {
  const n = Number(v);
  return v === undefined || v === null || !Number.isInteger(n) || n <= 0 ? null : n;
}

/** Rechtstreeks via Overpass (handmatig, als de database-route niet beschikbaar is) */
async function runOsm(region: string) {
  return stageOsm(region, await overpass(placesQuery(region)), await overpass(pointsQuery(region)));
}

// ── Scraper ────────────────────────────────────────────────────────────────

const robotsCache = new Map<string, string[]>();
const sitemapCache = new Map<string, string[]>();

/** Time-out per verzoek, en meteen stoppen als de plek als geheel te lang duurt (runScrape, 45 s) */
const deadline = (ms: number, outer?: AbortSignal) => (outer ? AbortSignal.any([AbortSignal.timeout(ms), outer]) : AbortSignal.timeout(ms));

async function allowed(url: URL, signal?: AbortSignal): Promise<boolean> {
  if (!robotsCache.has(url.host)) {
    let disallow: string[] = [];
    try {
      const res = await fetch(`${url.protocol}//${url.host}/robots.txt`, {
        headers: { "User-Agent": UA },
        signal: deadline(5000, signal),
      });
      if (res.ok) {
        let applies = false;
        const robots = await res.text();
        sitemapCache.set(url.host, sitemapsFromRobots(robots));
        for (const raw of robots.split(/\r?\n/)) {
          const line = raw.split("#")[0].trim();
          const [k, ...rest] = line.split(":");
          const v = rest.join(":").trim();
          if (/^user-agent$/i.test(k)) applies = v === "*" || /vrijstaan/i.test(v);
          else if (applies && /^disallow$/i.test(k) && v) disallow.push(v);
        }
      }
    } catch {
      if (signal?.aborted) throw signal.reason;
      disallow = [];
    }
    robotsCache.set(url.host, disallow);
  }
  return !robotsCache.get(url.host)!.some((p) => url.pathname.startsWith(p));
}

/**
 * Subpagina's van één site: hoogstens 3 tegelijk, en bij een fout (geen 404) na een korte pauze nog één poging.
 * Tot 11 verzoeken tegelijk naar dezelfde server werd door veel kleine sites en hostingpartijen geblokkeerd, waardoor
 * alleen de homepage binnenkwam en de pagina met de vertrektijd ontbrak.
 */
/** Subpagina's ophalen. Een pagina die ook na een tweede poging niet lukt (geen 404) komt in `failed`: dan haperde de
 *  site, en mag apply_scrape niets wissen wat deze keer ontbreekt. */
async function fetchPages(hrefs: string[], failed: string[] = [], signal?: AbortSignal): Promise<(string | null)[]> {
  const out: (string | null)[] = new Array(hrefs.length).fill(null);
  let next = 0;
  const worker = async () => {
    while (next < hrefs.length) {
      if (signal?.aborted) throw signal.reason;
      const i = next++;
      const url = new URL(hrefs[i]);
      try {
        out[i] = await fetchPage(url, "html", 9000, signal);
      } catch (e) {
        if (gone(e)) continue;
        if (signal?.aborted) throw signal.reason;
        await new Promise((r) => setTimeout(r, 800));
        out[i] = await fetchPage(url, "html", 9000, signal).catch((e2) => {
          if (!gone(e2)) failed.push(hrefs[i]);
          return null;
        });
      }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return out;
}

async function fetchPage(url: URL, accept: "html" | "xml" = "html", timeout = 9000, signal?: AbortSignal): Promise<string | null> {
  if (!/^https?:$/.test(url.protocol)) return null;
  if (!(await allowed(url, signal))) return null;
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml", "Accept-Language": "nl,en;q=0.5" },
    redirect: "follow",
    signal: deadline(timeout, signal),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const type = res.headers.get("content-type") ?? "";
  if (accept === "html" ? !type.includes("html") : !/xml|text\/plain/.test(type)) return null;
  const reader = res.body!.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < 1_200_000) {
    const { value, done } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  reader.cancel().catch(() => {});
  return decodeHtml(concat(chunks), type);
}

function concat(chunks: Uint8Array[]) {
  const out = new Uint8Array(chunks.reduce((a, c) => a + c.length, 0));
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

/** Pagina-adressen uit de sitemap (robots.txt of /sitemap.xml), hoogstens twee niveaus diep */
async function sitemapPages(home: URL, signal?: AbortSignal): Promise<{ url: string; text: string }[]> {
  const queue = [...(sitemapCache.get(home.host) ?? []), `${home.origin}/sitemap.xml`];
  const pages: string[] = [];
  for (let i = 0; i < queue.length && i < 4 && pages.length < 500; i++) {
    // "Sitemap: /sitemap.xml" in robots.txt is relatief; een kapot adres mag de plek niet laten mislukken
    let url: URL;
    try {
      url = new URL(queue[i], home);
    } catch {
      continue;
    }
    const xml = await fetchPage(url, "xml", 9000, signal).catch(() => null);
    if (signal?.aborted) throw signal.reason;
    if (!xml) continue;
    const sm = parseSitemap(xml);
    pages.push(...sm.pages);
    // Bij een index eerst de sitemaps met pagina's (niet die met berichten of producten)
    queue.push(...sm.sitemaps.sort((a, b) => Number(/page|pagina/i.test(b)) - Number(/page|pagina/i.test(a))));
  }
  return pages.map((url) => ({ url, text: "" }));
}

/** Tekst uit een PDF (reglement, tarieven), als eenvoudige HTML zodat de extractor hem net zo leest als een pagina.
 *  Een HTTP-fout (behalve 404/410) gooit, zodat de aanroeper hem als haperende pagina telt (R21). */
async function fetchPdf(url: URL, signal?: AbortSignal): Promise<string | null> {
  if (!(await allowed(url, signal))) return null;
  const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: deadline(12000, signal) });
  if (!res.ok) {
    if (res.status === 404 || res.status === 410) return null;
    throw new Error(`HTTP ${res.status}`);
  }
  if (!(res.headers.get("content-type") ?? "").includes("pdf")) return null;
  return pdfHtml(new Uint8Array(await res.arrayBuffer()));
}

type PdfResult = { texts: string[]; failed: number };

/** PDF's lezen. Een PDF die mislukt (HTTP-fout, kapot bestand, time-out) telt als haperende pagina, zodat apply_scrape
 *  niets wist wat eerder uit die PDF kwam (review nov. 2026, R21). Niet gevonden (404/410) of geen PDF telt niet. */
async function loadPdfs(jobs: (() => Promise<string | null>)[]): Promise<PdfResult> {
  const results = await Promise.all(jobs.map((job) => job().then((text) => ({ text, failed: false }), (e) => ({ text: null, failed: !gone(e) }))));
  return pdfOutcome(results);
}

async function pdfHtml(buf: Uint8Array): Promise<string | null> {
  if (buf.length > 3_000_000) return null;
  const { extractText, getDocumentProxy } = await import("npm:unpdf@1.8.1");
  const { text } = await extractText(await getDocumentProxy(buf), { mergePages: true });
  const t = String(text).slice(0, 60_000).replace(/[<>&]/g, " ");
  return t.trim() ? `<html><body><p>${t}</p></body></html>` : null;
}

/** De startpagina, met terugval (zie homeCandidates); bij een time-out één keer opnieuw met meer tijd */
async function fetchHome(website: string, signal?: AbortSignal): Promise<{ home: URL; html: string }> {
  let first: unknown;
  for (const [n, href] of homeCandidates(website).entries()) {
    const url = new URL(href);
    // Alleen het eigen adres krijgt een tweede, langere poging; de terugvaladressen één korte
    for (const timeout of n === 0 ? [9000, 15000] : [7000]) {
      try {
        const html = await fetchPage(url, "html", timeout, signal);
        if (html) return { home: url, html };
        first ??= new Error("Geen HTML of geblokkeerd door robots.txt");
        break;
      } catch (e) {
        if (signal?.aborted) throw signal.reason;
        first ??= e;
        if (!(e instanceof DOMException && e.name === "TimeoutError")) break;
      }
    }
  }
  throw first;
}

async function collectPages(website: string, focus = false, signal?: AbortSignal) {
  const { home, html } = await fetchHome(website, signal);
  const links = extractLinks(html, home);
  let picked = rankLinks(links, home, undefined, focus);
  // Site van één pagina (menu met "#prijzen"): de sitemap proberen mag, maar de tien vaste adressen raden is zinloos
  const single = onePage(html) && links.length <= 2;
  // Menu in JavaScript (geen bruikbare links)? Dan de sitemap erbij, en anders vaste adressen proberen. Dit beoordeelt
  // alleen de herkende pagina's: de kleine-site-regel hieronder mag de sitemap en de vaste adressen niet overslaan
  // (parser 42, eerste versie: 21 plekken raakten daardoor hun vertrektijd kwijt)
  const viaSitemap = needsSitemap(picked);
  if (viaSitemap) picked = rankLinks([...links, ...(await sitemapPages(home, signal))], home, undefined, focus);
  picked = addExtraPages(picked, links, home, needsSitemap(picked), single);
  const failed: string[] = [];
  const subs = await fetchPages(picked, failed, signal);
  const read = subs.filter((x): x is string => !!x);
  // Tweede laag: vanaf de FAQ en huisregels de links die naar aankomst en vertrek wijzen
  const deeper = deeperLinks([html, ...read], home, [home.href, ...picked], focus ? 4 : 3, focus);
  const more = await fetchPages(deeper, failed, signal);
  // PDF's met het reglement of de tarieven: alleen de adressen; lezen gebeurt pas als de pagina's niets opleveren
  const max = pdfMax(focus);
  const pdfs = [...new Set([html, ...read].flatMap((h) => pdfLinks(h, home, max)))].slice(0, max);
  return { home, html, links: links.length, picked: [...picked, ...deeper], pdfs, viaSitemap, subs: [...subs, ...more], failed };
}

const pageText = (pages: string[]) =>
  pages
    .join(" ")
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

// Zoekagenten (handmatige multi-agentronde): een agent levert per plek een letterlijke zin en de bron-URL. We halen die
// URL hier zelf op en nemen het alleen over als de zin er echt staat (zie quote.ts). Van de eigen
// website wordt het een kandidaat (zoals de scraper); van een andere bron (gids, review, forum) alleen een inzending
// voor Beheer, want daar is het een aanwijzing, geen feit.
type Finding = { id: string; url: string; departure: QuoteAnswer["departure"]; checkout: string | null; quote: string | null };

async function verifyFinding(f: Finding) {
  const url = new URL(f.url);
  const raw = /\.pdf($|\?)/i.test(url.pathname) ? await fetchPdf(url) : await fetchPage(url);
  if (!raw) return { id: f.id, ok: false, reason: "pagina niet te lezen" };
  const check = checkQuote({ departure: f.departure, checkout: f.checkout, quote: f.quote }, decodeEntities(pageText([raw])));
  if (!check) return { id: f.id, ok: false, reason: "zin niet letterlijk op de pagina of zonder tijd" };
  const { fields, confirmed } = check;
  const { data: place } = await db.from("places").select("website, departure, sources").eq("id", f.id).single();
  if (!place) return { id: f.id, ok: false, reason: "plek onbekend" };
  const quote = String(fields.times_note);
  let own = false;
  try {
    own = !!place.website && sameSite(new URL(place.website).host, url.host);
  } catch {
    own = false;
  }
  // sources.beheer is een lijst met velden die Beheer heeft vastgezet (oudere rijen: een object)
  const beheer = place.sources?.beheer;
  const managed = Array.isArray(beheer) ? beheer.includes("departure") : !!beheer?.departure;
  // Alleen als de extractor op deze zin dezelfde regel en tijd leest (R18); anders hooguit een inzending
  if (own && confirmed && place.departure === null && !managed) {
    const { error } = await db
      .from("places")
      .update({ ...fields, times_note: `${quote} (bron: ${url.href})`.slice(0, 480) })
      .eq("id", f.id)
      .is("departure", null);
    if (error) throw error;
    return { id: f.id, ok: true, applied: "kandidaat" };
  }
  const { error } = await db.from("submissions").insert({
    kind: "correctie",
    place_id: f.id,
    contact_name: "Zoekagent (automatisch)",
    payload: {
      veld: "vertrektijd",
      voorstel: fields.departure === "vast" ? `vast, uiterlijk ${fields.checkout_until}` : String(fields.departure),
      citaat: quote,
      bron: url.href,
      toelichting: !confirmed
        ? "De zin staat op de pagina, maar de automatische lezer leest er niet dezelfde vertrekregel uit (bijvoorbeeld chalets, receptie of een andere doelgroep). Controleer met de hand."
        : own
        ? "Gevonden op de eigen website, maar de plek heeft al een vertrekregel: vergelijk beide."
        : "Gevonden buiten de eigen website (gids, review of forum). Controleer bij de plek zelf voordat je iets overneemt.",
    },
  });
  if (error) throw error;
  return { id: f.id, ok: true, applied: "inzending" };
}

async function scrapeOne(place: { id: string; website: string; focus?: boolean | null }, signal?: AbortSignal) {
  // Zonder vertrekregel: huisregels, FAQ, reglement en voorwaarden eerst, en meer PDF's (B1, B2)
  const { home, html, subs, pdfs, failed, links, picked } = await collectPages(place.website, !!place.focus, signal);
  const pages = [html];
  // Per pagina het adres, voor de AI-lezer (citaat met bronpagina); `subs` loopt gelijk op met `picked`
  const seen: SeenPage[] = [{ url: home.href, html }];
  subs.forEach((sub, i) => {
    if (!sub) return;
    pages.push(sub);
    seen.push({ url: picked[i] ?? home.href, html: sub });
  });
  const data = await extractAll(pages, home, () => loadPdfs(pdfs.map((href) => () => fetchPdf(new URL(href), signal))), failed.length, links, seen);
  return { data, seen, home };
}

type Data = Record<string, unknown> & { fields?: string[] };

/** Uitlezen zoals de scraper dat doet, ook voor pagina's die de stealth-lezer aanlevert */
async function extractAll(pages: string[], home: URL, pdfs: () => Promise<PdfResult>, failed: number, links: number, seen?: SeenPage[]) {
  let data = extract(pages, home) as Record<string, unknown> & { fields?: string[] };
  // Geen vertrektijd op de pagina's? Dan de PDF's (reglement, tarieven) erbij; dat kost meer rekentijd. Een PDF die
  // mislukt telt als haperende pagina (R21)
  if (data.departure === undefined) {
    const extra = await pdfs();
    failed += extra.failed;
    if (extra.texts.length) {
      pages.push(...extra.texts);
      // Adres van de PDF is hier niet bekend: geen bronlink (beter dan een link naar de verkeerde pagina)
      seen?.push(...extra.texts.map((html) => ({ url: null, html })));
      data = extract(pages, home) as typeof data;
    }
  }
  // Haperende site: apply_scrape wist dan niets wat deze keer ontbreekt
  if (failed) data._pages_failed = failed;
  else if (emptySite(links, data.fields?.length ?? 0)) data._pages_failed = 1;
  data._parser = PARSER;
  if (seen) markSourcePage(data, seen);
  return data;
}

/** 95: leest deze lezing een vertrekregel, dan het adres van de pagina met de bronzin erbij (apply_scrape bewaart het) */
function markSourcePage(data: Data, seen: SeenPage[]) {
  if (data.departure === undefined) return;
  const url = bronPagina(typeof data.times_note === "string" ? data.times_note : null, seen);
  // Langer dan 500 tekens niet (afkappen geeft een kapot adres; apply_scrape weigert het ook)
  if (url && url.length <= 500) data._vertrekzin_url = url;
}

/**
 * Backlog 82: leest deze lezing geen vertrekregel terwijl de plek er een heeft, staat dan de bronzin (tijdnotitie) nog
 * in de gelezen pagina's? Zo niet, dan had deze lezing de pagina met de zin niet en maakt apply_scrape geen voorstel om
 * de regel te wissen (`_vertrekzin_niet_gelezen`). Lukt het opvragen niet, dan zoals voorheen (wel een voorstel).
 *
 * Backlog 95: is bekend op welke pagina de zin stond, dan eerst die pagina. Is hij in deze lezing al gelezen, of haalt
 * `refetch` hem nu gericht op, dan is de pagina gelezen: geen vlag, en bij een gerichte haal een nieuwe uitlezing met
 * die pagina erbij (vindt die de regel weer, dan is er geen voorstel; staat de zin er niet meer, dan wel). Lukt het
 * ophalen niet (ook 404), of is de pagina bijna leeg of gelijk aan een al gelezen pagina, dan de vlag zoals bij 82. De stealth-lezer haalt niets op (die sites weigeren de gewone lezer).
 */
async function markDepartureUnseen(id: string, data: Data, seen: SeenPage[], refetch?: { home: URL; signal?: AbortSignal }): Promise<Data> {
  if (data.departure !== undefined || data._pages_failed) return data;
  const { data: p, error } = await db.from("places").select("departure, times_note, sources").eq("id", id).maybeSingle();
  if (error) {
    await log("warn", `vertrekzin ${id}: ${error.message}`);
    return data;
  }
  if (!p?.departure || vertrekzinGelezen(p.times_note, seen.map((x) => x.html)) !== false) return data;
  const bron = bronAdres(p.sources, p.times_note);
  if (bron && seen.some((x) => zelfdePagina(x.url, bron))) return data;
  if (bron && refetch) {
    const html = await fetchSource(bron, refetch.home, refetch.signal);
    if (html && bruikbareBron(html, seen)) {
      seen.push({ url: bron, html });
      const next = extract(seen.map((x) => x.html), refetch.home) as Data;
      next._parser = PARSER;
      markSourcePage(next, seen);
      return next;
    }
  }
  data._vertrekzin_niet_gelezen = 1;
  return data;
}

/** 95: de pagina (of PDF) met de bronzin, alleen op de eigen site van de plek; mislukt het, dan null */
async function fetchSource(href: string, home: URL, signal?: AbortSignal): Promise<string | null> {
  try {
    const url = new URL(href);
    if (!/^https?:$/.test(url.protocol) || !sameSite(url.host, home.host)) return null;
    return /\.pdf($|\?)/i.test(url.pathname) ? await fetchPdf(url, signal) : await fetchPage(url, "html", 9000, signal);
  } catch {
    if (signal?.aborted) throw signal.reason;
    return null;
  }
}

// ── Stealth-lezer (bronnenbeleid §3a) ──────────────────────────────────────

const homeUrl = (v: unknown) => {
  const u = new URL(String(v));
  if (!/^https?:$/.test(u.protocol)) throw new Error("Alleen http(s)");
  return u;
};

function b64(s: string) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const githubKeys = createRemoteJWKSet(new URL(`${OIDC_ISSUER}/.well-known/jwks`));

/** Komt dit verzoek van de stealth-workflow op main? Handtekening, uitgever, publiek en vervaldatum via jose. */
async function fromWorkflow(token: string | null, file: string) {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, githubKeys, { issuer: OIDC_ISSUER, audience: OIDC_AUDIENCE });
    return workflowClaimsOk(payload as Record<string, unknown>, file);
  } catch {
    return false;
  }
}

async function stealthApply(body: Record<string, unknown>) {
  const id = String(body.id);
  if (body.error) {
    const { error } = await db.rpc("apply_stealth", { p_id: id, p_data: {}, p_error: String(body.error).slice(0, 300) });
    if (error) throw new Error(`apply_stealth: ${error.message}`);
    return { id, ok: false };
  }
  const home = homeUrl(body.home);
  const pages = stealthPages(body.pages);
  if (!pages.length) throw new Error("Geen pagina's");
  // Adres per pagina (lezer.py stuurt `urls` gelijk met `pages`); ontbreekt het, dan de startpagina
  const urls = Array.isArray(body.urls) ? (body.urls as unknown[]).map((u) => (typeof u === "string" && /^https?:\/\//.test(u) ? u : null)) : [];
  const seen: SeenPage[] = pages.map((html, i) => ({ url: urls[i] ?? home.href, html }));
  const pdfs = Array.isArray(body.pdfs) ? (body.pdfs as unknown[]).filter((x): x is string => typeof x === "string").slice(0, FOCUS_PDFS) : [];
  const data = await extractAll(
    pages,
    home,
    () => loadPdfs(pdfs.map((x) => () => pdfHtml(b64(x)))),
    Number(body.failed) || 0,
    Number(body.links) || 0,
    seen,
  );
  if (!stealthMayWipe(pages.length, data.fields?.length ?? 0)) data._pages_failed ??= 1;
  const checked = await markDepartureUnseen(id, data, seen);
  const meta = { robots_disallows: body.robots_disallows === true, pages: pages.length, proxy: body.proxy === true };
  const { error } = await db.rpc("apply_stealth", { p_id: id, p_data: checked, p_error: null, p_meta: meta });
  if (error) throw new Error(`apply_stealth: ${error.message}`);
  await storeText(id, seen, checked, "stealth");
  return { id, ok: true, fields: checked.fields ?? [] };
}

/** Diagnose (alleen lezen): welke pagina's kiest de scraper en welke zinnen over vertrekken staan erop */
// Diagnose per veld: zinnen rond deze woorden, om te zien welke formuleringen de extractor mist
const INSPECT_TERMS: Record<string, RegExp> = {
  lengte: /lengte|meter lang|\d ?m(eter)?\b.{0,20}(camper|lang)|max(imaal|\.)? ?\d/gi,
  plekken: /\d{1,3} (camper|kampeer|stand|staan|plaats|plek)/gi,
  honden: /hond|huisdier/gi,
  water: /water/gi,
  reserveren: /reserve|boek/gi,
  seizoen: /seizoen|geopend|jaarrond|hele jaar|gesloten/gi,
  prijs: /€|euro|tarie|prijs/gi,
};

async function inspect(website: string, field?: string) {
  const c = await collectPages(website);
  const pdfTexts = await Promise.all(c.pdfs.map((href) => fetchPdf(new URL(href)).catch(() => null)));
  const pages = [c.html, ...c.subs.filter((x): x is string => !!x), ...pdfTexts.filter((x): x is string => !!x)];
  const text = pages.join(" ").replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const term = field && INSPECT_TERMS[field] ? INSPECT_TERMS[field].source : "vertrek|uitcheck|check-?out|abreise|per 24 uur|24 uur";
  const snippets = [...text.matchAll(new RegExp(`[^.]{0,90}(${term})[^.]{0,90}`, "gi"))].slice(0, 8).map((m) => m[0].trim());
  const data = extract(pages, c.home) as Record<string, unknown>;
  return {
    links: c.links, viaSitemap: c.viaSitemap, picked: c.picked, fetched: c.subs.map((x) => !!x),
    departure: data.departure ?? null, checkout: data.checkout_until ?? null, pdfs: c.pdfs, snippets,
    ...(field ? { fields: Object.fromEntries(Object.entries(data).filter(([k]) => !["description", "photos", "times_note"].includes(k))) } : {}),
  };
}

/** Straat en postcode aanvullen via PDOK voor plekken zonder adres (zie pdok.ts); ook "niets gevonden" wordt vastgelegd */
async function runAdres(n: number) {
  const { data: batch, error } = await db.rpc("next_pdok_batch", { p_limit: n });
  if (error) throw error;
  const results = await Promise.all(
    (batch ?? []).map(async (p: { id: string; lat: number; lng: number }) => {
      try {
        const res = await fetch(reverseUrl(p.lat, p.lng), { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10_000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const a = addressFrom((await res.json()).response?.docs?.[0]);
        const { error } = await db.rpc("apply_pdok", {
          p_id: p.id,
          p_street: a?.street ?? null,
          p_postcode: a?.postcode ?? null,
          p_afstand: a?.afstand ?? null,
        });
        if (error) throw new Error(`apply_pdok: ${error.message}`);
        return { id: p.id, found: !!a };
      } catch (e) {
        // Niet vastgelegd, dus de volgende ronde probeert het opnieuw
        await log("warn", `PDOK-adres ${p.id}: ${e}`);
        return { id: p.id, error: String(e).slice(0, 120) };
      }
    }),
  );
  return { processed: results.length, found: results.filter((r) => "found" in r && r.found).length };
}

async function runScrape(n: number) {
  const { data: batch, error } = await db.rpc("next_scrape_batch", { p_limit: n });
  if (error) throw error;
  const results = await Promise.all(
    (batch ?? []).map(async (p: { id: string; website: string }) => {
      try {
        // Eén trage of dode site mag de batch niet ophouden (pg_net wacht op de traagste aanroep). Na 45 s stopt ook het
        // ophalen zelf (AbortSignal), zodat er geen verzoeken naar die site blijven doorlopen (DATA-16)
        // 95: ook het gericht ophalen van de pagina met de bronzin valt binnen de 45 s
        const { data, seen } = await withDeadline(async (signal) => {
          const r = await scrapeOne(p, signal);
          return { data: await markDepartureUnseen(p.id, r.data, r.seen, { home: r.home, signal }), seen: r.seen };
        }, 45_000, "Site te traag (45 s)");
        const { error } = await db.rpc("apply_scrape", { p_id: p.id, p_data: data });
        if (error) throw new Error(`apply_scrape: ${error.message}`);
        await storeText(p.id, seen, data, "scrape");
        return { id: p.id, ok: true, fields: data.fields };
      } catch (e) {
        const { error } = await db.rpc("apply_scrape", { p_id: p.id, p_data: {}, p_error: String(e).slice(0, 300) });
        // Ook de foutregistratie mislukt: dan blijft de rij in de wachtrij hangen, dus in elk geval loggen
        if (error) await log("error", `apply_scrape (fout vastleggen) mislukt voor ${p.id}: ${error.message}`, { scrape: String(e).slice(0, 300) });
        return { id: p.id, ok: false, error: String(e).slice(0, 120) };
      }
    }),
  );
  return { processed: results.length, results };
}

// ── AI-lezer (ai.ts) ─────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Ingekorte tekst van een gelukte lezing bewaren voor de AI-lezer. Een haperende site niet: dan zou de AI-lezer een
 * halve site lezen. Mislukt het opslaan, dan alleen een waarschuwing: de lezing zelf is al vastgelegd.
 */
async function storeText(id: string, seen: SeenPage[], data: Record<string, unknown>, source: "scrape" | "stealth") {
  if (data._pages_failed) return;
  try {
    const text = condense(seen);
    if (text.length < 40) return;
    const { error } = await db.rpc("store_page_text", { p_id: id, p_text: text, p_hash: await textHash(text), p_source: source });
    if (error) throw new Error(error.message);
  } catch (e) {
    await log("warn", `store_page_text ${id}: ${e}`);
  }
}

const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") || "gemini-2.5-flash";

class AiLimit extends Error {}

/** Eén aanroep van Gemini met het vaste schema; geeft de ruwe JSON-tekst */
async function gemini(key: string, prompt: string, system: string = SYSTEM): Promise<string> {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 2048,
        responseMimeType: "application/json",
        responseSchema: SCHEMA,
        // 2.5 Flash denkt standaard mee en dat kost uitvoertokens; voor uitlezen is dat niet nodig
        ...(GEMINI_MODEL.startsWith("gemini-2.5-flash") ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      },
    }),
    signal: AbortSignal.timeout(60_000),
  });
  if (res.status === 429) throw new AiLimit("limiet: Gemini 429");
  if (!res.ok) throw new Error(`Gemini antwoordde ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const out = (await res.json()) as { candidates?: { finishReason?: string; content?: { parts?: { text?: string }[] } }[] };
  const c = out.candidates?.[0];
  const text = c?.content?.parts?.[0]?.text ?? "";
  // Geblokkeerd, afgekapt of leeg: geen lezing (anders telt de plek als gelezen en komt hij niet terug)
  if (!text || (c?.finishReason && c.finishReason !== "STOP")) throw new Error(`Gemini gaf geen volledig antwoord (${c?.finishReason ?? "leeg"})`);
  return text;
}

/** Volgende plekken lezen; bij de limiet van Gemini stopt de ronde (de lease van een uur laat de rest wachten) */
/** Zoveel modelaanroepen tegelijk; de sleutel haalde 40 per minuut zonder 429 (20 november 2026) */
const AI_CONCURRENCY = 5;

type AiRow = { id: string; name: string | null; kind: string | null; text: string; hash: string };

/** Fout vastleggen bij de plek; mislukt dat, dan laat de lease van een uur de plek vanzelf terugkomen */
async function aiFailed(q: AiRow, e: unknown) {
  try {
    const { error } = await db.rpc("apply_ai_reading", { p_id: q.id, p_hash: q.hash, p_model: GEMINI_MODEL, p_result: null, p_proposals: null, p_error: String(e).slice(0, 300) });
    if (error) throw new Error(error.message);
  } catch (e2) {
    await log("warn", `AI-lezer: fout vastleggen mislukt voor ${q.id}: ${e2}`);
  }
}

/** Eén plek lezen, controleren en vastleggen */
async function aiReadOne(key: string, p: AiRow) {
  // Opgeslagen vóór de reparatie van 20 november kan nog "&euro;" bevatten; het model en de controle zien dezelfde tekst
  const text = cleanText(p.text);
  const raw = await gemini(key, `Plek: ${p.name ?? "onbekend"} (${p.kind ?? "onbekend"}).\nTekst van de website, per pagina met het adres:\n${text}`);
  const answer = parseAnswer(raw);
  const verdict = verifyAnswer(answer, text);
  const { data: applied, error } = await db.rpc("apply_ai_reading", {
    p_id: p.id,
    p_hash: p.hash,
    p_model: GEMINI_MODEL,
    p_result: { versie: AI_VERSION, antwoord: answer, afgewezen: verdict.rejected },
    p_proposals: verdict.proposals,
    p_closed: verdict.closed,
  });
  if (error) throw new Error(`apply_ai_reading: ${error.message}`);
  return { id: p.id, proposals: (applied as { proposals?: number })?.proposals ?? 0, rejected: verdict.rejected.length };
}

/**
 * Volgende plekken lezen, AI_CONCURRENCY tegelijk. Bij de limiet van Gemini (429) stopt de ronde: de rest krijgt zijn
 * poging terug ("limiet:") en wacht de lease van een uur af.
 */
async function runAi(n: number) {
  if (Deno.env.get("AI_UIT") === "1") return { skipped: "AI_UIT=1: AI staat uit" };
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return { skipped: "GEMINI_API_KEY ontbreekt in de edge-geheimen" };
  const { data: batch, error } = await db.rpc("next_ai_batch", { p_limit: n });
  if (error) throw error;
  const rows = (batch ?? []) as AiRow[];
  const results: Record<string, unknown>[] = [];
  let limited: unknown = null;
  for (let i = 0; i < rows.length; i += AI_CONCURRENCY) {
    const group = rows.slice(i, i + AI_CONCURRENCY);
    if (limited) {
      for (const q of group) await aiFailed(q, limited);
      continue;
    }
    const done = await Promise.allSettled(group.map((p) => aiReadOne(key, p)));
    for (const [j, r] of done.entries()) {
      const p = group[j];
      if (r.status === "fulfilled") {
        results.push(r.value);
        continue;
      }
      await aiFailed(p, r.reason);
      results.push({ id: p.id, error: String(r.reason).slice(0, 120) });
      if (r.reason instanceof AiLimit) limited = r.reason;
      else await log("warn", `AI-lezer ${p.id}: ${r.reason}`);
    }
  }
  return { model: GEMINI_MODEL, processed: results.length, limited: !!limited, results };
}


/**
 * Review-lezer (README 141, bronnenbeleid §3c): reviews van Google die nog niet gelezen zijn. Elke relevante review gaat
 * apart naar het model en door de controles van de AI-lezer; een voorstel komt er pas als twee reviews hetzelfde zeggen.
 */
type ReviewBatchRow = { place_id: string; name: string | null; kind: string | null; google_place_id: string | null; reviews: ReviewRow[] };

async function reviewReadOne(key: string, p: ReviewBatchRow) {
  const gid = p.google_place_id ?? "onbekend";
  const verdicts: ReviewVerdict[] = [];
  const results: Record<string, unknown> = {};
  let i = 0;
  for (const r of p.reviews) {
    i++;
    if (!isRelevant(r)) {
      results[r.ref] = { versie: REVIEW_VERSION, overgeslagen: true };
      continue;
    }
    const page = reviewPage(gid, i, r.body as string);
    const raw = await gemini(key, `Plek: ${p.name ?? "onbekend"} (${p.kind ?? "onbekend"}).\nReview van een bezoeker:\n${r.body}`, REVIEW_SYSTEM);
    const v = checkReview(r.ref, raw, page);
    // Het adres van de pagina bevat het nummer van de review; voor Beheer is de verwijzing naar de plek genoeg
    verdicts.push(v);
    results[r.ref] = { versie: REVIEW_VERSION, antwoord: v.answer, afgewezen: v.rejected };
  }
  const { proposals, conflicts } = corroborate(verdicts);
  const { data, error } = await db.rpc("apply_review_reading", {
    p_id: p.place_id,
    p_refs: p.reviews.map((r) => r.ref),
    p_results: results,
    p_proposals: proposals,
  });
  if (error) throw new Error(`apply_review_reading: ${error.message}`);
  return { id: p.place_id, reviews: p.reviews.length, read: verdicts.length, proposals: (data as { proposals?: number })?.proposals ?? 0, conflicts };
}

async function runReviews(n: number) {
  if (Deno.env.get("AI_UIT") === "1") return { skipped: "AI_UIT=1: AI staat uit" };
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return { skipped: "GEMINI_API_KEY ontbreekt in de edge-geheimen" };
  const { data: batch, error } = await db.rpc("next_review_batch", { p_limit: n });
  if (error) throw error;
  const rows = (batch ?? []) as ReviewBatchRow[];
  const results: Record<string, unknown>[] = [];
  let limited = false;
  for (let i = 0; i < rows.length && !limited; i += AI_CONCURRENCY) {
    const done = await Promise.allSettled(rows.slice(i, i + AI_CONCURRENCY).map((p) => reviewReadOne(key, p)));
    for (const [j, r] of done.entries()) {
      if (r.status === "fulfilled") results.push(r.value);
      else {
        // Niets vastgelegd: de reviews blijven ongelezen en komen terug
        if (r.reason instanceof AiLimit) limited = true;
        else await log("warn", `Review-lezer ${rows[i + j].place_id}: ${r.reason}`);
        results.push({ id: rows[i + j].place_id, error: String(r.reason).slice(0, 120) });
      }
    }
  }
  return { model: GEMINI_MODEL, processed: results.length, limited, results };
}

/**
 * Alleen tekst ophalen voor de AI-lezer (geen extractie, niets in places): plekken waarvan nog geen tekst is opgeslagen.
 * Zelfde paginakeuze als de scraper, met voorrang voor huisregels, FAQ en voorwaarden; PDF's niet (te traag hier).
 */
async function runAiText(n: number) {
  const { data: batch, error } = await db.rpc("next_text_batch", { p_limit: n });
  if (error) throw error;
  const results = await Promise.all(
    ((batch ?? []) as { id: string; website: string }[]).map(async (p) => {
      try {
        const seen = await withDeadline(
          async (signal) => {
            const { home, html, subs, picked } = await collectPages(p.website, true, signal);
            const out: SeenPage[] = [{ url: home.href, html }];
            subs.forEach((sub, i) => {
              if (sub) out.push({ url: picked[i] ?? home.href, html: sub });
            });
            return out;
          },
          45_000,
          "Site te traag (45 s)",
        );
        await storeText(p.id, seen, {}, "scrape");
        await db.rpc("record_text_attempt", { p_id: p.id, p_error: null });
        return { id: p.id, ok: true };
      } catch (e) {
        await db.rpc("record_text_attempt", { p_id: p.id, p_error: String(e).slice(0, 300) });
        return { id: p.id, ok: false };
      }
    }),
  );
  return { processed: results.length, ok: results.filter((r) => r.ok).length };
}

// ── Officiële bekendmakingen (bekendmakingen.ts) ─────────────────────────────────────────────────────────────────────

async function runBekendmakingen() {
  let start = 1;
  let total = 0;
  const stored = { nieuw: 0, bekend: 0 };
  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await fetch(pageUrl(start), { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`Bekendmakingen: HTTP ${res.status} bij ${start}`);
    const { items, next, total: t } = parsePage(await res.text());
    total = t;
    if (items.length) {
      const { data, error } = await db.rpc("store_discovery_candidates", { p_items: items });
      if (error) throw new Error(`store_discovery_candidates: ${error.message}`);
      stored.nieuw += (data as typeof stored).nieuw ?? 0;
      stored.bekend += (data as typeof stored).bekend ?? 0;
    }
    if (!next || next <= start) break;
    start = next;
  }
  if (stored.nieuw) await log("info", `Bekendmakingen: ${stored.nieuw} nieuwe kandidaten, ${stored.bekend} bij een bekende plek`, { totaal: total });
  return { total, ...stored };
}

Deno.serve(async (req) => {
  const body = await req.json().catch(() => ({}));
  const key = req.headers.get("x-pipeline-key");
  const { data: secret } = key ? await db.from("internal_secrets").select("value").eq("name", "pipeline_key").single() : { data: null };
  const byKey = !!key && !!secret && key === secret.value;
  const workflow = workflowForAction(body.action);
  const byWorkflow = !byKey && workflow !== null && (await fromWorkflow(req.headers.get("x-github-oidc"), workflow));
  if (!byKey && !byWorkflow) return new Response("Forbidden", { status: 403 });

  try {
    let result: unknown;
    if (body.action === "osm") result = await runOsm(String(body.region));
    else if (body.action === "parse") result = await runParse(String(body.region), reqId(body.places_req), reqId(body.points_req));
    else if (body.action === "scrape" && body.background) {
      // Meteen antwoorden en op de achtergrond doorwerken: pg_net wacht dan niet op de traagste site van de batch, zodat
      // de workers het tempo bepalen. Fouten komen via apply_scrape in de wachtrij en via log() in app_logs.
      EdgeRuntime.waitUntil(runScrape(Math.min(8, Number(body.n) || 4)).catch((e) => log("error", `Pipeline-fout (scrape): ${e}`)));
      return Response.json({ started: true }, { status: 202 });
    } else if (body.action === "scrape") result = await runScrape(Math.min(8, Number(body.n) || 4));
    else if (body.action === "adres" && body.background) {
      EdgeRuntime.waitUntil(runAdres(Math.min(50, Number(body.n) || 20)).catch((e) => log("error", `Pipeline-fout (adres): ${e}`)));
      return Response.json({ started: true }, { status: 202 });
    } else if (body.action === "adres") result = await runAdres(Math.min(50, Number(body.n) || 20));
    else if (body.action === "probe")
      result = await overpass('[out:json][timeout:25];node["tourism"="caravan_site"](52.0,5.0,52.2,5.3);out 3;').then(
        (e) => ({ ok: true, count: e.length }),
        (e) => ({ ok: false, error: String(e) }),
      );
    else if (body.action === "stealth_batch") {
      // Meerdere lezers tegelijk: elk een vast deel van de hosts (shard), zodat er per host maar één lezer is
      const shards = Math.min(10, Math.max(1, Number(body.shards) || 1));
      const limit = Math.min(20, Number(body.n) || 5);
      const { data, error } = shards > 1
        ? await db.rpc("next_stealth_batch", { p_limit: limit, p_shard: Math.min(shards - 1, Math.max(0, Number(body.shard) || 0)), p_shards: shards })
        : await db.rpc("next_stealth_batch", { p_limit: limit });
      if (error) throw error;
      result = data;
    } else if (body.action === "stealth_plan")
      result = stealthPlan(homeUrl(body.home), String(body.html ?? ""), Array.isArray(body.sitemaps) ? body.sitemaps.map(String) : [], body.focus === true);
    else if (body.action === "stealth_deeper")
      result = stealthDeeper(homeUrl(body.home), stealthPages(body.pages), Array.isArray(body.seen) ? body.seen.map(String) : [], body.focus === true);
    else if (body.action === "stealth_apply") result = await stealthApply(body);
    else if (body.action === "inspect") result = await inspect(String(body.url), body.field ? String(body.field) : undefined);
    else if (body.action === "verify")
      result = await Promise.all(
        (body.items as Finding[]).slice(0, 25).map((f) => verifyFinding(f).catch((e) => ({ id: f.id, ok: false, reason: String(e).slice(0, 120) }))),
      );
    else if (body.action === "merge_master") {
      if (!Array.isArray(body.lists) || !body.lists.every(Array.isArray)) return new Response("lists: lijst van lijsten", { status: 400 });
      result = await runMergeMaster(db as unknown as MasterDb, body.lists, { dryRun: body.dry_run === true });
    } else if (body.action === "promote") {
      // Veilig standaard: alleen met "dry_run": false wordt er echt in places geschreven
      const { data, error } = await db.rpc("promote_geo_master", {
        p_dry_run: body.dry_run !== false,
        p_limit: Math.min(5000, Math.max(1, Number(body.n) || 500)),
      });
      if (error) throw new Error(`promote_geo_master: ${error.message}`);
      result = data;
    } else if (body.action === "ai" && body.background) {
      EdgeRuntime.waitUntil(runAi(Math.min(30, Number(body.n) || 2)).catch((e) => log("error", `Pipeline-fout (ai): ${e}`)));
      return Response.json({ started: true }, { status: 202 });
    } else if (body.action === "ai") result = await runAi(Math.min(30, Number(body.n) || 2));
    else if (body.action === "ai_text" && body.background) {
      EdgeRuntime.waitUntil(runAiText(Math.min(12, Number(body.n) || 4)).catch((e) => log("error", `Pipeline-fout (ai_text): ${e}`)));
      return Response.json({ started: true }, { status: 202 });
    } else if (body.action === "ai_text") result = await runAiText(Math.min(12, Number(body.n) || 4));
    else if (body.action === "reviews" && body.background) {
      EdgeRuntime.waitUntil(runReviews(Math.min(20, Number(body.n) || 3)).catch((e) => log("error", `Pipeline-fout (reviews): ${e}`)));
      return Response.json({ started: true }, { status: 202 });
    } else if (body.action === "reviews") result = await runReviews(Math.min(20, Number(body.n) || 3));
    else if (body.action === "bekendmakingen" && body.background) {
      EdgeRuntime.waitUntil(runBekendmakingen().catch((e) => log("error", `Pipeline-fout (bekendmakingen): ${e}`)));
      return Response.json({ started: true }, { status: 202 });
    } else if (body.action === "bekendmakingen") result = await runBekendmakingen();
    else if (body.action === "enqueue") {
      const { data, error } = await db.rpc("enqueue_scrape", { p_only_missing: body.all !== true });
      if (error) throw error;
      result = data;
    }
    else return new Response("Onbekende actie", { status: 400 });
    return Response.json(result);
  } catch (e) {
    await log("error", `Pipeline-fout (${body.action}): ${e}`);
    return Response.json({ error: String(e) }, { status: 500 });
  }
});
