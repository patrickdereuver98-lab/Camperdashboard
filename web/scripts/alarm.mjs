#!/usr/bin/env node
// D2 rest (backlog 48): alarm per mail. De bewaker-run draait dit elk uur. Het kijkt naar dezelfde dingen als de
// workflow Bewaking (public.health() met web/scripts/check-health.mjs, waaronder een stil leeskanaal), naar de laatste
// drie sitecontroles van private.ops_probe (elke 10 minuten), naar de laatste run van de wekelijkse back-up en naar het
// geschatte dataverkeer uit Supabase (egress, web/scripts/egress.mjs: alarm boven 4 GB per 30 dagen). Alleen bij
// iets nieuws of iets dat opgelost is gaat er één mail uit, via Resend (de bestaande koppeling: in de bewaker-omgeving
// zet de proxy de sleutel in het verzoek, buiten die omgeving RESEND_API_KEY). Elke run komt in private.alarm_run.
//
//   node web/scripts/alarm.mjs                      controleren, zo nodig mailen, vastleggen
//   ALARM_DRY=1 node web/scripts/alarm.mjs          alleen tonen: niets mailen, niets vastleggen
//   node web/scripts/alarm.mjs --proef <adres>      één proefmail met [PROEF] in het onderwerp, niets vastleggen
//
// Het adres staat in private.alarm_instelling (nooit in de repo); leeg = geen mail en de run telt als "geen_adres", zodat
// de alarmen na het zetten van het adres alsnog gemeld worden. ALARM_TO en ALARM_FROM overschrijven adres en afzender.
// Nooit een verzonnen waarde: wat niet op te halen is, wordt geen alarm maar een notitie in de uitvoer.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { literal } from "./autopilot-log.mjs";
import { evaluate } from "./check-health.mjs";
import { egressAlarm, haalSchatting, regel as egressRegel } from "./egress.mjs";
import { REPO, schoon } from "./github-stand.mjs";

export const SUPABASE_URL = "https://qkrmthrhwmmmwswmfgwc.supabase.co";
// Publieke sleutel (staat ook in .github/workflows/monitor.yml); health() is voor iedereen leesbaar
const PUBLIEKE_SLEUTEL = "sb_publishable_EGEUx5L3Df4w18_DgmtbHw_6RUoglht";
// Zonder eigen domein bij Resend kan alleen de testafzender; die mailt alleen naar het adres van het Resend-account
export const AFZENDER = "VrijStaan bewaking <onboarding@resend.dev>";
export const BEHEER_URL = "https://camperdashboard.vercel.app/admin/mission-control";
const SITE_TELT = 3;
const SITE_MAX_LEEFTIJD_MS = 60 * 60_000;

/** @typedef {{ sleutel: string, bericht: string }} Alarm */

/**
 * Vaste naam van een alarm: de tekst zonder getallen, zodat "47 uur" en "48 uur" hetzelfde alarm blijven.
 * @param {string} bericht
 */
export function sleutelVan(bericht) {
  return bericht.replace(/\d+([.,]\d+)?/g, "#").replace(/\s+/g, " ").trim().slice(0, 150);
}

/** Een daling ten opzichte van de vorige run is één moment: de volgende run vergelijkt met de nieuwe stand */
export function eenmalig(a) {
  return / daalde van /.test(a.bericht);
}

/**
 * Site onbereikbaar als de laatste drie afgeronde controles alle drie mislukten (±30 minuten). Is de nieuwste controle
 * ouder dan een uur (of is er geen), dan draait de controle zelf niet: ook een alarm, want dan ziet niemand de site.
 * @param {{ at: string, status: string, bericht: string | null }[]} site nieuwste eerst
 * @param {Date} [nu]
 * @returns {Alarm | null}
 */
export function siteAlarm(site, nu = new Date()) {
  const nieuwste = Array.isArray(site) && site[0] ? Date.parse(site[0].at) : NaN;
  if (!Number.isFinite(nieuwste) || nu.getTime() - nieuwste > SITE_MAX_LEEFTIJD_MS)
    return { sleutel: "site:controle", bericht: "De sitecontrole (ops_probe, elke 10 minuten) gaf al meer dan een uur geen uitkomst" };
  if (site.length < SITE_TELT || !site.slice(0, SITE_TELT).every((s) => s.status === "failed")) return null;
  const reden = schoon(site[0].bericht, 120);
  return { sleutel: "site", bericht: `De site antwoordt niet: de laatste ${SITE_TELT} controles (elke 10 minuten) mislukten${reden ? ` (${reden})` : ""}` };
}

const BACKUP_MIS = ["failure", "timed_out", "startup_failure"];

/**
 * Laatste run van de wekelijkse back-up met een echte uitkomst (geslaagd of mislukt); een geannuleerde of overgeslagen
 * run zegt niets en wordt overgeslagen. Mislukt = alarm, per run één keer.
 * @param {{ id: number, conclusion: string | null, created_at: string }[] | null} runs nieuwste eerst
 * @returns {Alarm | null}
 */
export function backupAlarm(runs) {
  const run = (runs ?? []).find((x) => x.conclusion === "success" || BACKUP_MIS.includes(x.conclusion ?? ""));
  if (!run || run.conclusion === "success") return null;
  return { sleutel: `backup:${run.id}`, bericht: `De wekelijkse back-up van ${run.created_at.slice(0, 10)} is mislukt (GitHub Actions, workflow backup)` };
}

/**
 * Wat is nieuw, wat staat nog open en wat is opgelost ten opzichte van de laatste gemelde run.
 * @param {Alarm[] | null} gemeld
 * @param {Alarm[]} alarmen
 */
export function verschil(gemeld, alarmen) {
  const was = new Map((gemeld ?? []).map((a) => [a.sleutel, a]));
  const nu = new Set(alarmen.map((a) => a.sleutel));
  return {
    nieuw: alarmen.filter((a) => !was.has(a.sleutel)),
    open: alarmen.filter((a) => was.has(a.sleutel)),
    opgelost: [...was.values()].filter((a) => !nu.has(a.sleutel) && !eenmalig(a)),
  };
}

/**
 * Onderwerp en tekst van de mail; null als er niets te melden is.
 * @param {ReturnType<typeof verschil>} v
 * @param {string[]} regels kerncijfers uit health()
 */
export function maakMail(v, regels) {
  if (!v.nieuw.length && !v.opgelost.length) return null;
  const n = v.nieuw.length;
  const subject = n
    ? `VrijStaan: ${n === 1 ? "nieuw alarm" : `${n} nieuwe alarmen`}${v.open.length ? ` (${v.open.length} staan nog open)` : ""}`
    : `VrijStaan: ${v.opgelost.length === 1 ? "alarm opgelost" : `${v.opgelost.length} alarmen opgelost`}${v.open.length ? `, ${v.open.length} nog open` : ""}`;
  const blok = (kop, lijst) => (lijst.length ? [kop, ...lijst.map((a) => `- ${a.bericht}`), ""] : []);
  const text = [
    ...blok("Nieuw:", v.nieuw),
    ...blok("Nog open:", v.open),
    ...blok("Opgelost:", v.opgelost),
    ...(regels.length ? ["Stand nu:", ...regels.map((r) => `- ${r}`), ""] : []),
    `Meer in het beheer: ${BEHEER_URL}`,
    "",
    "Deze mail komt van de bewaking van VrijStaan (web/scripts/alarm.mjs). Je krijgt alleen een mail als er iets nieuw is of opgelost.",
  ].join("\n");
  return { subject, text };
}

/**
 * Verstuur via Resend. Geeft het id of een reden in gewone woorden; gooit nooit.
 * @param {typeof fetch} doeFetch
 * @param {{ apiKey: string, from: string, to: string, subject: string, text: string, idempotencyKey: string }} m
 * @returns {Promise<{ kind: "sent", id: string | null } | { kind: "mislukt", reden: string }>}
 */
export async function verstuur(doeFetch, m) {
  try {
    const res = await doeFetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${m.apiKey}`, "Content-Type": "application/json", "Idempotency-Key": m.idempotencyKey },
      body: JSON.stringify({ from: m.from, to: [m.to], subject: m.subject, text: m.text }),
      signal: AbortSignal.timeout(15_000),
    });
    const body = /** @type {{ id?: string, message?: string }} */ (await res.json().catch(() => ({})));
    if (res.ok) return { kind: "sent", id: typeof body.id === "string" ? body.id : null };
    // De melding van Resend kan het adres van het account noemen: alleen de status en de soort fout bewaren
    const soort =
      res.status === 403 && /testing emails|verify a domain/i.test(body.message ?? "")
        ? "zonder eigen domein mailt Resend alleen naar het adres van het account"
        : res.status === 401 || res.status === 403
          ? "sleutel ontbreekt of is geweigerd"
          : res.status === 422
            ? "adres of afzender geweigerd"
            : res.status === 429
              ? "te veel verzoeken"
              : "fout bij Resend";
    return { kind: "mislukt", reden: `Resend gaf HTTP ${res.status}: ${soort}` };
  } catch (e) {
    return { kind: "mislukt", reden: /timeout|abort/i.test(String(e)) ? "Resend antwoordde niet binnen 15 seconden" : "Resend niet bereikbaar" };
  }
}

/** Zelfde vorm als de check alarm_run_geen_geheimen: een vreemde foutmelding mag de run niet laten weigeren */
const RESEND_SLEUTEL = /(?<![A-Za-z0-9_])re_[A-Za-z0-9]{20,}/g;
const schoonTekst = (t, max) => (schoon(t, max) ?? "").replace(RESEND_SLEUTEL, "[weggelaten]");
/** @param {Alarm} a */
export const schoonAlarm = (a) => ({ sleutel: schoonTekst(a.sleutel, 200), bericht: schoonTekst(a.bericht, 300) });

/** @param {{ health: object | null, alarmen: Alarm[], mail: string, nieuw: number, opgelost: number, reden?: string | null }} run */
export function buildSql(run) {
  return `select private.alarm_schrijf(${literal(JSON.stringify({ ...run, alarmen: run.alarmen.map(schoonAlarm), reden: run.reden ? schoonTekst(run.reden, 300) : null }))}::jsonb);`;
}

/**
 * Eén run. Alles van buiten komt via `deps`, zodat de tests zonder netwerk draaien.
 * @param {{
 *   lees: () => Promise<{ vorige_health: object | null, gemeld: Alarm[] | null, site: { at: string, status: string, bericht: string | null }[], adres: string | null }>,
 *   health: () => Promise<Record<string, unknown>>,
 *   backup: () => Promise<{ id: number, conclusion: string | null, created_at: string }[] | null>,
 *   egress?: () => Promise<{ verzoeken: number, bytes: number }>,
 *   stuur: (to: string, mail: { subject: string, text: string }, idempotencyKey: string) => Promise<{ kind: "sent", id: string | null } | { kind: "mislukt", reden: string }>,
 *   schrijf: (run: Parameters<typeof buildSql>[0]) => Promise<void>,
 *   adres?: string | null,
 *   droog?: boolean,
 *   nu?: Date,
 * }} deps
 */
export async function controleer(deps) {
  const nu = deps.nu ?? new Date();
  const lees = await deps.lees();
  const notities = [];
  /** @type {Alarm[]} */
  const alarmen = [];

  let health = null;
  let regels = [];
  try {
    health = await deps.health();
    const uit = evaluate(lees.vorige_health, health, {}, nu);
    regels = uit.lines;
    for (const e of uit.errors) alarmen.push({ sleutel: `health:${sleutelVan(e)}`, bericht: e });
  } catch (e) {
    // De vorige health-alarmen blijven staan: niet nagekeken is niet opgelost
    alarmen.push(...(lees.gemeld ?? []).filter((a) => a.sleutel.startsWith("health:") && a.sleutel !== "health:onbereikbaar"));
    alarmen.push({ sleutel: "health:onbereikbaar", bericht: `health() is niet op te halen: ${schoon(e instanceof Error ? e.message : String(e), 120)}` });
  }

  const site = siteAlarm(lees.site, nu);
  if (site) alarmen.push(site);

  try {
    const b = backupAlarm(await deps.backup());
    if (b) alarmen.push(b);
  } catch (e) {
    alarmen.push(...(lees.gemeld ?? []).filter((a) => a.sleutel.startsWith("backup:")));
    notities.push(`back-up niet nagekeken: ${schoon(e instanceof Error ? e.message : String(e), 120)}`);
  }

  // Backlog 98: geschatte egress van de laatste 24 uur; als regel in de mail en een alarm boven 4 GB per 30 dagen
  if (deps.egress) {
    try {
      const s = await deps.egress();
      regels = [...regels, egressRegel(s)];
      const a = egressAlarm(s, (lees.gemeld ?? []).some((g) => g.sleutel === "egress"));
      if (a) alarmen.push(a);
    } catch (e) {
      // Niet geschat is niet opgelost: een open egress-alarm blijft staan
      alarmen.push(...(lees.gemeld ?? []).filter((a) => a.sleutel === "egress"));
      notities.push(`egress niet geschat: ${schoon(e instanceof Error ? e.message : String(e), 120)}`);
    }
  }

  // Zelfde vorm als wat in alarm_run komt, zodat een sleutel van nu gelijk is aan die van de vorige run
  const schoon_ = alarmen.map(schoonAlarm);
  alarmen.length = 0;
  alarmen.push(...schoon_);
  const v = verschil(lees.gemeld, alarmen);
  const mail = maakMail(v, regels);
  const adres = deps.adres || lees.adres;
  /** @type {{ mail: "verstuurd" | "niets_nieuw" | "geen_adres" | "mislukt", reden: string | null }} */
  let uitkomst = { mail: "niets_nieuw", reden: null };
  if (mail && !adres) uitkomst = { mail: "geen_adres", reden: "Geen adres in private.alarm_instelling (vraag P24)" };
  else if (mail && !deps.droog) {
    const sleutel = createHash("sha256").update(`${[...alarmen.map((a) => a.sleutel)].sort().join("|")}#${v.opgelost.map((a) => a.sleutel).sort().join("|")}#${nu.toISOString().slice(0, 13)}`).digest("hex").slice(0, 32);
    const r = await deps.stuur(adres, mail, `alarm-${sleutel}`);
    uitkomst = r.kind === "sent" ? { mail: "verstuurd", reden: null } : { mail: "mislukt", reden: r.reden };
  }

  const run = { health, alarmen, mail: uitkomst.mail, nieuw: v.nieuw.length, opgelost: v.opgelost.length, reden: uitkomst.reden };
  if (!deps.droog) await deps.schrijf(run);
  return { ...run, verschil: v, onderwerp: mail?.subject ?? null, zouMailen: !!mail && !!deps.droog && !!adres, notities, regels };
}

/** SQL via web/scripts/sql.sh; geeft de rijen van de laatste uitvoer terug */
function sql(query) {
  const sh = path.join(path.dirname(fileURLToPath(import.meta.url)), "sql.sh");
  const uit = execFileSync(sh, [query], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], timeout: 60_000 });
  return JSON.parse(uit.trim());
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  // De fetch van Node volgt HTTPS_PROXY alleen met NODE_USE_ENV_PROXY=1; zonder proxy zet niemand de Resend-sleutel in
  // het verzoek (HTTP 401). Dan één keer opnieuw starten met die vlag.
  if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
    const r = spawnSync(process.execPath, ["--no-warnings", ...process.argv.slice(1)], { stdio: "inherit", env: { ...process.env, NODE_USE_ENV_PROXY: "1" } });
    process.exit(r.status ?? 1);
  }
  const DROOG = !!process.env.ALARM_DRY && process.env.ALARM_DRY !== "0";
  const apiKey = process.env.RESEND_API_KEY || "re_proxy"; // in de bewaker-omgeving vervangt de proxy deze waarde
  const from = process.env.ALARM_FROM || AFZENDER;
  const stuur = (to, mail, idempotencyKey) => verstuur(fetch, { apiKey, from, to, ...mail, idempotencyKey });

  const i = process.argv.indexOf("--proef");
  if (i > 0) {
    const to = process.argv[i + 1] ?? "";
    if (!/^[^@\s]{1,64}@[^@\s]+\.[^@\s]{2,}$/.test(to)) {
      console.error("Gebruik: node web/scripts/alarm.mjs --proef <adres>");
      process.exit(2);
    }
    const r = await stuur(to, { subject: "[PROEF] VrijStaan: alarmmail", text: "Dit is een proef van de alarmmail van de bewaking. Er is niets aan de hand." }, `alarm-proef-${Date.now()}`);
    console.log(r.kind === "sent" ? `alarm: proefmail verstuurd (id ${r.id ?? "onbekend"})` : `alarm: proefmail mislukt: ${r.reden}`);
    process.exit(r.kind === "sent" ? 0 : 1);
  }

  try {
    const uit = await controleer({
      lees: async () => {
        try {
          return sql("select private.alarm_lees() as l")[0].l;
        } catch (e) {
          // Droog kan ook vóór de migratie live staat: dan zonder vorige run en zonder sitecontroles
          if (!DROOG) throw e;
          console.error("alarm (droog): private.alarm_lees() niet te lezen, verder zonder vorige run");
          return { vorige_health: null, gemeld: null, site: [], adres: null };
        }
      },
      health: async () => {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/health`, {
          method: "POST",
          headers: { apikey: PUBLIEKE_SLEUTEL, Authorization: `Bearer ${PUBLIEKE_SLEUTEL}`, "Content-Type": "application/json" },
          body: "{}",
          signal: AbortSignal.timeout(30_000),
        });
        if (!res.ok) throw new Error(`health() antwoordde met HTTP ${res.status}`);
        return /** @type {Record<string, unknown>} */ (await res.json());
      },
      backup: async () => {
        const uit = execFileSync("gh", ["api", `repos/${REPO}/actions/workflows/backup.yml/runs?status=completed&per_page=10`], { encoding: "utf8", timeout: 30_000 });
        return JSON.parse(uit).workflow_runs ?? [];
      },
      egress: () => haalSchatting(fetch, process.env.SUPABASE_ACCESS_TOKEN ?? ""),
      stuur,
      schrijf: async (run) => void sql(buildSql(run)),
      adres: process.env.ALARM_TO || null,
      droog: DROOG,
    });
    const v = uit.verschil;
    console.log(
      `alarm${DROOG ? " (droog)" : ""}: ${uit.alarmen.length} open (${v.nieuw.length} nieuw, ${v.open.length} al gemeld), ${v.opgelost.length} opgelost; mail: ${uit.zouMailen ? `zou versturen: ${uit.onderwerp}` : uit.mail}${uit.reden ? ` (${uit.reden})` : ""}`,
    );
    for (const a of uit.alarmen) console.log(`  ${v.nieuw.includes(a) ? "nieuw" : "open "}  ${a.bericht}`);
    for (const a of v.opgelost) console.log(`  weg    ${a.bericht}`);
    for (const n of uit.notities) console.log(`  let op: ${n}`);
    for (const r of uit.regels.filter((r) => r.startsWith("Supabase-egress"))) console.log(`  ${r}`);
    process.exit(uit.mail === "mislukt" ? 1 : 0);
  } catch (e) {
    console.error(`alarm: run mislukt: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  }
}
