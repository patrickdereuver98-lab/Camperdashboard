#!/usr/bin/env node
// A10: een melding van de autopilot in private.autopilot_log, zichtbaar op de beheer-startpagina ("Wat doen de
// bouwers"). Schrijft via web/scripts/sql.sh (Management API, SUPABASE_ACCESS_TOKEN uit de omgeving).
//
//   node web/scripts/autopilot-log.mjs <rol> <stap> "<bericht>" [--taak "…"] [--pr 245] [--branch …] [--run …]
//
//   rol:  bouwer | bewaker | planner | kwaliteit | briefing | orchestrator
//   stap: start | mijlpaal | klaar | vastgelopen
//   --branch en --run vallen terug op de huidige git-branch; --run houdt alle meldingen van één sessie bij elkaar.
//   AUTOPILOT_DRY=1 toont alleen de SQL.
//
// Geen persoonsgegevens en geen geheimen in taak of bericht: de database weigert e-mailadressen en sleutelvormen.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

export const ROLLEN = ["bouwer", "bewaker", "planner", "kwaliteit", "briefing", "orchestrator"];
export const STAPPEN = ["start", "mijlpaal", "klaar", "vastgelopen"];
const NAAM = /^[A-Za-z0-9._/-]{1,120}$/;

/** SQL-tekst met enkele aanhalingstekens; null blijft null. */
export function literal(v) {
  if (v === null || v === undefined || v === "") return "null";
  const s = String(v);
  if (s.includes("\0")) throw new Error("Nul-teken in de tekst");
  return `'${s.replaceAll("'", "''")}'`;
}

/**
 * Argumenten → velden van de melding; gooit bij een fout met een leesbare reden.
 * @param {string[]} argv
 * @param {string | null} [fallbackBranch]
 */
export function parseArgs(argv, fallbackBranch = null) {
  const [rol, stap, bericht, ...rest] = argv;
  if (!ROLLEN.includes(rol)) throw new Error(`Onbekende rol "${rol ?? ""}" (${ROLLEN.join(", ")})`);
  if (!STAPPEN.includes(stap)) throw new Error(`Onbekende stap "${stap ?? ""}" (${STAPPEN.join(", ")})`);
  /** @type {{ taak: string | null, pr: string | null, branch: string | null, run: string | null }} */
  const opt = { taak: null, pr: null, branch: fallbackBranch, run: null };
  for (let i = 0; i < rest.length; i += 2) {
    const k = rest[i]?.replace(/^--/, "");
    const v = rest[i + 1];
    if (!rest[i]?.startsWith("--") || !Object.hasOwn(opt, k) || v === undefined) throw new Error(`Onbekende optie "${rest[i]}"`);
    opt[/** @type {keyof typeof opt} */ (k)] = v;
  }
  let pr = null;
  if (opt.pr !== null) {
    const digits = String(opt.pr).replace(/^#/, "");
    pr = /^\d{1,9}$/.test(digits) ? Number(digits) : 0;
    if (pr <= 0) throw new Error(`Geen geldig PR-nummer: ${opt.pr}`);
  }
  const run = opt.run ?? opt.branch;
  if (!run || !NAAM.test(run)) throw new Error("Geen geldige --run (of --branch): alleen letters, cijfers en . _ / -");
  if (opt.branch && !NAAM.test(opt.branch)) throw new Error(`Geen geldige branch: ${opt.branch}`);
  if ([...(bericht ?? "")].length > 500) throw new Error("Bericht langer dan 500 tekens");
  if ([...(opt.taak ?? "")].length > 200) throw new Error("Taak langer dan 200 tekens");
  return { run, rol, stap, bericht: bericht || null, taak: opt.taak, branch: opt.branch, pr };
}

export function buildSql(m) {
  return `select private.autopilot_meld(${literal(m.run)}, ${literal(m.rol)}, ${literal(m.stap)}, ${literal(m.bericht)}, ${literal(m.taak)}, ${literal(m.branch)}, ${m.pr ?? "null"}::integer);`;
}

function currentBranch() {
  try {
    const b = execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { encoding: "utf8" }).trim();
    return b && b !== "HEAD" ? b : null;
  } catch {
    return null;
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  let sql;
  try {
    sql = buildSql(parseArgs(process.argv.slice(2), currentBranch()));
  } catch (e) {
    console.error(`autopilot-log: ${e instanceof Error ? e.message : e}`);
    process.exit(2);
  }
  if (process.env.AUTOPILOT_DRY) {
    console.log(sql);
  } else {
    const sh = path.join(path.dirname(fileURLToPath(import.meta.url)), "sql.sh");
    try {
      execFileSync(sh, [sql], { stdio: "inherit" });
    } catch (e) {
      // sql.sh heeft de fout van de database al getoond; geen stacktrace erachteraan
      process.exit(/** @type {{ status?: number }} */ (e).status || 1);
    }
  }
}
