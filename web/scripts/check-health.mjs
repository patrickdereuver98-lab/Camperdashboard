// Beoordeelt de uitkomst van public.health() voor de bewaking (.github/workflows/monitor.yml).
//
// Gebruik: node scripts/check-health.mjs <health.json> [vorige-health.json]
//   Faalt (exit 1) als er te weinig plekken online staan, als het aantal plekken, met vertrekregel of met prijs meer
//   dan 2% daalde ten opzichte van de vorige run, als meer dan 20% van de pg_net-aanroepen mislukte, als de
//   laatste scrape te oud is, of als een leeskanaal klaarstaand werk niet oppakt en zelf niets las (D2: gewone lezer
//   3 uur, stealth-lezer 24 uur). Fouten in app_logs en een bewuste pauze door de herlees-rem geven een waarschuwing.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const DEFAULTS = {
  minPublished: 1000,
  maxDrop: 0.02,
  maxNetFailRate: 0.2,
  minNetCalls: 20,
  maxScrapeAgeHours: 48,
  // R64: per kanaal. De stealth-lezer draait elk uur zolang er werk is; 24 uur stil met open werk is een storing
  maxStealthAgeHours: 24,
  // D2: hoe lang werk mag klaarstaan voordat het kanaal als stil telt. De gewone lezer pakt elke 15 seconden op (cron
  // scrape); de stealth-lezer start elk uur, maar GitHub start hem in de praktijk elke 8 tot 14 uur (december 2026)
  maxWebReadyHours: 3,
  maxStealthReadyHours: 24,
  // R62: zoveel gewiste kernvelden in 24 uur wijst op een parser of site die leegtrekt
  maxWipedCore: 50,
};

const LABELS = { published: "gepubliceerde plekken", with_departure: "plekken met vertrekregel", with_price: "plekken met prijs" };

/**
 * @param {Record<string, unknown> | null} prev vorige uitkomst van health() (of null bij de eerste run)
 * @param {Record<string, unknown>} cur huidige uitkomst van health()
 * @returns {{ errors: string[], warnings: string[], lines: string[] }}
 */
export function evaluate(prev, cur, opts = {}, now = new Date()) {
  const o = { ...DEFAULTS, ...opts };
  const errors = [];
  const warnings = [];
  const lines = [];
  const num = (v) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);

  const published = num(cur?.published);
  if (!Number.isFinite(published)) {
    errors.push("health() gaf geen aantal plekken terug");
    return { errors, warnings, lines };
  }
  if (published < o.minPublished) errors.push(`Maar ${published} gepubliceerde plekken (minimaal ${o.minPublished} verwacht)`);

  for (const key of Object.keys(LABELS)) {
    const now_ = num(cur[key]);
    const was = num(prev?.[key]);
    lines.push(`${LABELS[key]}: ${Number.isFinite(now_) ? now_ : "?"}${Number.isFinite(was) ? ` (vorige run ${was})` : ""}`);
    if (Number.isFinite(now_) && Number.isFinite(was) && was > 0 && (was - now_) / was > o.maxDrop)
      errors.push(`${LABELS[key]} daalde van ${was} naar ${now_} (meer dan ${Math.round(o.maxDrop * 100)}%)`);
  }

  const calls = num(cur.net_calls_24h);
  const failed = num(cur.net_failed_24h);
  if (Number.isFinite(calls) && Number.isFinite(failed)) {
    lines.push(`aanroepen via pg_net: ${failed} van ${calls} mislukt`);
    if (calls >= o.minNetCalls && failed / calls > o.maxNetFailRate)
      errors.push(`${failed} van ${calls} aanroepen via pg_net mislukten (meer dan ${Math.round(o.maxNetFailRate * 100)}%)`);
  }

  if (typeof cur.last_scrape === "string") {
    const ageH = (now.getTime() - Date.parse(cur.last_scrape)) / 3_600_000;
    lines.push(`laatste scrape: ${cur.last_scrape}`);
    if (Number.isFinite(ageH) && ageH > o.maxScrapeAgeHours) {
      const msg = `Laatste scrape is ${Math.round(ageH)} uur oud (meer dan ${o.maxScrapeAgeHours} uur)`;
      // README 155: pauzeerde de herlees-rem de scraper na de laatste lezing, dan is de stilstand bewust (waarschuwing).
      // Staan de taken uit zonder rem, of draaien ze maar komt er niets binnen, dan blijft het een fout.
      const remAt = typeof cur.rem_paused_at === "string" ? Date.parse(cur.rem_paused_at) : NaN;
      const byRem = cur.scrape_paused === true && Number.isFinite(remAt) && remAt >= Date.parse(cur.last_scrape) - 3_600_000;
      if (byRem)
        warnings.push(`${msg}: de herlees-rem pauzeerde de scraper op ${cur.rem_paused_at}. Zet scrape en scrape-refresh weer aan na controle (Mission Control → Logboeken, bron herlees-rem)`);
      else if (cur.scrape_paused === true)
        errors.push(`${msg}; de taken scrape en scrape-refresh staan uit zonder melding van de herlees-rem`);
      else errors.push(msg);
    }
  } else {
    warnings.push("Geen laatste scrape bekend");
  }

  // Per kanaal (R64): alleen als health() de velden al levert
  const stealthOpen = num(cur.stealth_open);
  const stealthReady = num(cur.stealth_ready);
  if (Number.isFinite(stealthOpen)) {
    lines.push(`stealth-lezer: ${stealthOpen} open${Number.isFinite(stealthReady) ? `, ${stealthReady} klaar` : ""}, laatste lezing ${cur.stealth_last ?? "onbekend"}`);
    // Zonder de D2-velden (oude health()): open werk en de laatste lezing, zoals voorheen
    if (!Number.isFinite(stealthReady) && stealthOpen > 0 && typeof cur.stealth_last === "string") {
      const ageH = (now.getTime() - Date.parse(cur.stealth_last)) / 3_600_000;
      if (Number.isFinite(ageH) && ageH > o.maxStealthAgeHours)
        errors.push(`Stealth-lezer las ${Math.round(ageH)} uur niets terwijl ${stealthOpen} plekken wachten (workflow Stealth-lezer)`);
    }
  }
  if (Number.isFinite(num(cur.scrape_open))) lines.push(`gewone lezer: ${num(cur.scrape_open)} open${Number.isFinite(num(cur.web_ready)) ? `, ${num(cur.web_ready)} klaar` : ""}, laatste eigen lezing ${cur.web_last ?? "onbekend"}`);

  // D2: een kanaal is stil als werk langer klaarstaat dan de drempel (zelfde voorwaarde als het oppakken) én het
  // kanaal binnen die drempel zelf niets las. Dat ziet ook de uitval van één kanaal terwijl het andere doorleest, wat
  // last_scrape (het maximum) niet ziet; een grote opstoot werk die gestaag wordt weggewerkt telt niet (code-review).
  const wacht = (readyKey, sinceKey, lastKey, maxH) => {
    const n = num(cur[readyKey]);
    const since = typeof cur[sinceKey] === "string" ? Date.parse(cur[sinceKey]) : NaN;
    if (!(n > 0) || !Number.isFinite(since)) return null;
    const uur = (now.getTime() - since) / 3_600_000;
    const last = typeof cur[lastKey] === "string" ? Date.parse(cur[lastKey]) : NaN;
    const leest = Number.isFinite(last) && (now.getTime() - last) / 3_600_000 <= maxH;
    return uur > maxH && !leest ? { n, uur } : null;
  };
  const web = wacht("web_ready", "web_ready_since", "web_last", o.maxWebReadyHours);
  if (web) {
    const msg = `Gewone lezer pakt werk niet op: ${web.n} plekken staan al ${Math.round(web.uur)} uur klaar (meer dan ${o.maxWebReadyHours} uur; cron scrape, edge function pipeline)`;
    const remAt = typeof cur.rem_paused_at === "string" ? Date.parse(cur.rem_paused_at) : NaN;
    if (cur.scrape_paused === true && Number.isFinite(remAt))
      warnings.push(`${msg}. De taken scrape en scrape-refresh staan uit; de herlees-rem greep in op ${cur.rem_paused_at}`);
    else if (cur.scrape_paused === true) errors.push(`${msg}. De taken scrape en scrape-refresh staan uit zonder melding van de herlees-rem`);
    else errors.push(msg);
  }
  // Drie keer opgepakt maar nooit afgerond (vastgelopen lezer zonder foutmelding): telt niet als klaar, dus apart
  // melden. Een waarschuwing, geen fout: één losse rij is geen storing (database-review)
  for (const [key, naam] of [["web_stuck", "gewone lezer"], ["stealth_stuck", "stealth-lezer"]]) {
    const n = num(cur[key]);
    if (n > 0) warnings.push(`${n} ${n === 1 ? "plek staat" : "plekken staan"} vast in de wachtrij van de ${naam}: drie keer opgepakt, nooit afgerond`);
  }
  const stealth = wacht("stealth_ready", "stealth_ready_since", "stealth_last", o.maxStealthReadyHours);
  if (stealth)
    errors.push(`Stealth-lezer pakt werk niet op: ${stealth.n} plekken staan al ${Math.round(stealth.uur)} uur klaar (meer dan ${o.maxStealthReadyHours} uur; workflow Stealth-lezer)`);
  const wiped = num(cur.core_wiped_24h);
  if (Number.isFinite(wiped)) {
    lines.push(`kernvelden gewijzigd (24 uur): ${num(cur.core_changed_24h)}, gewist: ${wiped}`);
    if (wiped > o.maxWipedCore)
      errors.push(`${wiped} kernvelden gewist in 24 uur (meer dan ${o.maxWipedCore}); zie private.field_log`);
  }

  const appErrors = num(cur.app_errors_24h);
  if (Number.isFinite(appErrors)) {
    lines.push(`fouten in app_logs (24 uur): ${appErrors}`);
    if (appErrors > 0) warnings.push(`${appErrors} fouten in app_logs in de afgelopen 24 uur (Mission Control → Logboeken)`);
  }
  const bytes = num(cur.db_bytes);
  if (Number.isFinite(bytes)) lines.push(`database: ${(bytes / 1024 / 1024).toFixed(0)} MB`);

  return { errors, warnings, lines };
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [curPath, prevPath] = process.argv.slice(2);
  const cur = readJson(curPath);
  const prev = prevPath ? readJson(prevPath) : null;
  const min = Number(process.env.MIN_PLEKKEN);
  const { errors, warnings, lines } = evaluate(prev, cur ?? {}, Number.isFinite(min) && min > 0 ? { minPublished: min } : {});
  for (const l of lines) console.log(l);
  for (const w of warnings) console.log(`::warning::${w}`);
  for (const e of errors) console.log(`::error::${e}`);
  process.exit(errors.length ? 1 : 0);
}
