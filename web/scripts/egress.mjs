#!/usr/bin/env node
// Backlog 98: geschat dataverkeer uit Supabase (egress) van de laatste 24 uur, en een alarm als dat per cyclus van 30
// dagen boven de 4 GB uitkomt (het Gratis-plan geeft 5 GB). De Management API heeft geen egress-teller; wel de logs van
// de API-gateway (`edge_logs`) met per verzoek het aantal rijen (`content-range`). Schatting = rijen maal de gemeten
// gzip-grootte per rij van die kolomset, plus de kop van elk verzoek. Gemeten 17 december 2026 met curl op dezelfde
// PostgREST-adressen (Node en de site vragen gzip; Supabase antwoordt met gzip):
//   volledige plekrij (plekpagina, 52 kolommen)       124.038 B voor 200 rijen   = ±620 B per rij
//   samenvatting (kaarten, zoeken, 35 kolommen)         98.726 B voor 506 rijen   = ±195 B per rij
//   kleine kolomsets (id, lat, lng, sitemap, overig)    33.988 B voor 1.000 rijen = ±34 B; we rekenen 40 B
//   kop van een antwoord                                 ±950 B
// Het blijft een schatting: opslag (foto's) en realtime tellen niet mee (op 17 december 0 verzoeken), en de echte
// teller staat alleen in het dashboard (Settings, Usage, Egress).
//
//   node web/scripts/egress.mjs        laatste 24 uur: verzoeken, geschatte egress, prognose per 30 dagen
//
// Nodig: SUPABASE_ACCESS_TOKEN (zoals web/scripts/sql.sh). alarm.mjs gebruikt `haalSchatting` en `egressAlarm`.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

export const PROJECT = "qkrmthrhwmmmwswmfgwc";
export const BYTES = { volledig: 620, samenvatting: 195, klein: 40, kop: 950 };
/** Alarm boven deze prognose per cyclus van 30 dagen (Gratis-plan: 5 GB) */
export const GRENS_GB = 4;
/** Een open alarm is pas opgelost onder deze prognose, zodat een waarde rond 4 GB niet elk uur een mail geeft */
export const OPGELOST_GB = 3.5;
export const DAGEN_PER_CYCLUS = 30;
const GB = 1e9;

/**
 * Verzoeken en rijen per soort, uit de gateway-logs. `content-range` is "0-505/*" (506 rijen), "*\/*" (geen rijen) of
 * leeg (RPC met één antwoord): dan telt het als één kleine rij.
 */
export const LOGS_SQL = `select
  multiIf(log_attributes['request.url'] like '%price_extras%' and log_attributes['request.url'] like '%description%', 'volledig',
          log_attributes['request.path'] = '/rest/v1/places'
            and (log_attributes['request.url'] not like '%select=%' or log_attributes['request.url'] like '%select=*%'), 'volledig',
          log_attributes['request.url'] like '%price_extras%', 'samenvatting', 'klein') soort,
  count(*) verzoeken,
  sum(if(match(log_attributes['response.headers.content_range'], '^[0-9]+-[0-9]+'),
         toUInt64OrZero(extract(log_attributes['response.headers.content_range'], '^[0-9]+-([0-9]+)'))
           + 1 - toUInt64OrZero(extract(log_attributes['response.headers.content_range'], '^([0-9]+)-')),
         if(log_attributes['response.headers.content_range'] like '*%', 0, 1))) rijen
from logs
where source = 'edge_logs' and log_attributes['request.path'] like '/rest/v1/%'
group by soort`;

/**
 * @param {{ soort: string, verzoeken: number | string, rijen: number | string }[]} groepen
 * @returns {{ verzoeken: number, bytes: number, perSoort: Record<string, { verzoeken: number, rijen: number }> }}
 */
export function schatEgress(groepen) {
  let verzoeken = 0;
  let bytes = 0;
  /** @type {Record<string, { verzoeken: number, rijen: number }>} */
  const perSoort = {};
  for (const g of groepen ?? []) {
    const n = Number(g.verzoeken) || 0;
    const r = Number(g.rijen) || 0;
    const perRij = BYTES[/** @type {"volledig" | "samenvatting" | "klein"} */ (g.soort)] ?? BYTES.klein;
    verzoeken += n;
    bytes += n * BYTES.kop + r * perRij;
    perSoort[g.soort] = { verzoeken: n, rijen: r };
  }
  return { verzoeken, bytes, perSoort };
}

/** Prognose per cyclus uit 24 uur, in GB */
export const perCyclusGB = (bytes24u) => (bytes24u * DAGEN_PER_CYCLUS) / GB;

/** "1,2 GB" of "35 MB", Nederlands */
export function grootte(bytes) {
  return bytes >= GB ? `${(bytes / GB).toFixed(1).replace(".", ",")} GB` : `${Math.round(bytes / 1e6)} MB`;
}

/** @param {{ verzoeken: number, bytes: number }} s */
export function regel(s) {
  return `Supabase-egress (schatting, 24 uur): ${s.verzoeken} REST-verzoeken, ±${grootte(s.bytes)}; prognose ±${grootte(perCyclusGB(s.bytes) * GB)} per ${DAGEN_PER_CYCLUS} dagen (grens Gratis-plan 5 GB)`;
}

/**
 * @param {{ verzoeken: number, bytes: number }} s
 * @returns {{ sleutel: string, bericht: string } | null}
 */
export function egressAlarm(s, alOpen = false, grensGB = GRENS_GB) {
  const gb = perCyclusGB(s.bytes);
  if (!(gb > (alOpen ? OPGELOST_GB : grensGB))) return null;
  return {
    sleutel: "egress",
    bericht: `Supabase-egress op koers voor ±${gb.toFixed(1).replace(".", ",")} GB per ${DAGEN_PER_CYCLUS} dagen (boven ${grensGB} GB; Gratis-plan 5 GB): ±${grootte(s.bytes)} in de laatste 24 uur. Zie backlog 98`,
  };
}

/**
 * Schatting van de laatste 24 uur via de Management API (logs, hooguit 24 uur per vraag).
 * @param {typeof fetch} doeFetch
 * @param {string} token
 * @param {Date} [nu]
 */
export async function haalSchatting(doeFetch, token, nu = new Date()) {
  if (!token) throw new Error("SUPABASE_ACCESS_TOKEN ontbreekt");
  const eind = new Date(nu.getTime() - 60_000);
  const start = new Date(eind.getTime() - 24 * 3600_000 + 60_000);
  const q = new URLSearchParams({ sql: LOGS_SQL, iso_timestamp_start: start.toISOString(), iso_timestamp_end: eind.toISOString() });
  const res = await doeFetch(`https://api.supabase.com/v1/projects/${PROJECT}/analytics/endpoints/logs?${q}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`logs antwoordden met HTTP ${res.status}`);
  const body = /** @type {{ result?: { soort: string, verzoeken: number, rijen: number }[], error?: unknown }} */ (await res.json());
  if (!Array.isArray(body.result)) throw new Error(`logs gaven geen resultaat: ${JSON.stringify(body.error ?? body).slice(0, 120)}`);
  return schatEgress(body.result);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  // Zoals alarm.mjs: de fetch van Node volgt HTTPS_PROXY alleen met NODE_USE_ENV_PROXY=1
  if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
    const r = spawnSync(process.execPath, ["--no-warnings", ...process.argv.slice(1)], { stdio: "inherit", env: { ...process.env, NODE_USE_ENV_PROXY: "1" } });
    process.exit(r.status ?? 1);
  }
  try {
    const s = await haalSchatting(fetch, process.env.SUPABASE_ACCESS_TOKEN ?? "");
    console.log(regel(s));
    for (const [soort, v] of Object.entries(s.perSoort)) console.log(`  ${soort}: ${v.verzoeken} verzoeken, ${v.rijen} rijen`);
    const a = egressAlarm(s);
    if (a) console.log(`  ALARM: ${a.bericht}`);
  } catch (e) {
    console.error(`egress: niet te schatten: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  }
}
