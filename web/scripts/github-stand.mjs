#!/usr/bin/env node
// A5 (backlog 28, besluit Patrick 11 december 2026): momentopname van GitHub voor de Updates-zone van het beheer.
// Haalt alleen lezend met `gh api` de open PR's (nummer, titel, CI-stand, merge-stand, regels), de laatste deploys naar
// productie en de Dependabot-meldingen op en schrijft ze als één rij naar private.github_stand (via web/scripts/sql.sh).
// De bewaker-run roept dit elk uur aan; er staat geen token in de database of in een Edge Function.
//
//   node web/scripts/github-stand.mjs            ophalen en wegschrijven
//   GITHUB_STAND_DRY=1 node web/scripts/github-stand.mjs   alleen de JSON tonen
//
// Nooit een verzonnen waarde: wat niet op te halen is, blijft null met de reden in `fouten`. Geen GitHub-namen (geen
// persoonsgegevens); e-mailadressen en sleutelvormen in titels en branches worden weggelaten.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { literal } from "./autopilot-log.mjs";

export const REPO = process.env.GITHUB_STAND_REPO || "patrickdereuver98-lab/camperdashboard";
const MAX_PRS = 40;
const MAX_DEPLOYS = 5;
const ROOD = new Set(["failure", "timed_out", "cancelled", "action_required", "startup_failure", "stale"]);

/**
 * CI-stand van één commit uit check-runs en commit-statussen: rood wint, dan bezig, dan groen; zonder checks "geen".
 * @param {{ status: string, conclusion: string | null }[]} runs
 * @param {{ state: string }[]} statussen
 */
export function ciStand(runs, statussen) {
  const tel = { groen: 0, rood: 0, bezig: 0 };
  for (const r of runs) {
    if (r.status !== "completed") tel.bezig++;
    else if (ROOD.has(r.conclusion ?? "")) tel.rood++;
    else tel.groen++;
  }
  for (const s of statussen) {
    if (s.state === "pending") tel.bezig++;
    else if (s.state === "success") tel.groen++;
    else tel.rood++;
  }
  const ci = tel.rood ? "rood" : tel.bezig ? "bezig" : tel.groen ? "groen" : "geen";
  return { ci, checks: tel };
}

// Zelfde vormen als de check github_stand_geen_geheimen in de database: één vreemde PR-titel of branch mag de hele
// momentopname niet laten weigeren
const SLEUTEL = /(sbp_|sb_secret_|sb_publishable_|ghp_|gho_|ghs_|ghu_|ghr_|github_pat_|glpat-)[A-Za-z0-9_-]*|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9_-]{16,}|eyJ[A-Za-z0-9_-]{16,}/g;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

/** Tekst van GitHub zonder stuur- en richtingstekens, e-mailadressen en sleutelvormen, hoogstens `max` tekens */
export function schoon(s, max = 200) {
  if (s === null || s === undefined) return null;
  const t = String(s)
    .replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, " ")
    .replace(EMAIL, "[e-mailadres]")
    .replace(SLEUTEL, "[weggelaten]");
  return [...t].length > max ? [...t].slice(0, max - 1).join("") + "…" : t;
}

/** Eén PR uit de lijst plus de details (merge-stand, regels) en de CI-stand van de laatste commit */
export function pullRegel(p, detail, ci) {
  return {
    nummer: p.number,
    titel: schoon(p.title) ?? "",
    branch: schoon(p.head?.ref),
    basis: schoon(p.base?.ref, 100),
    concept: Boolean(p.draft),
    dependabot: p.user?.login === "dependabot[bot]",
    aangemaakt: p.created_at,
    ci: ci?.ci ?? null,
    checks: ci?.checks ?? null,
    mergeable: detail?.mergeable_state ?? null,
    toegevoegd: detail?.additions ?? null,
    verwijderd: detail?.deletions ?? null,
  };
}

/** Open Dependabot-meldingen per ernst; alleen wat GitHub teruggeeft */
export function dependabotTelling(alerts) {
  const tel = { open: alerts.length, kritiek: 0, hoog: 0, middel: 0, laag: 0 };
  const naar = { critical: "kritiek", high: "hoog", medium: "middel", low: "laag" };
  for (const a of alerts) {
    const k = naar[a.security_advisory?.severity ?? a.security_vulnerability?.severity];
    if (k) tel[k]++;
  }
  return tel;
}

/** Leesbare reden bij een mislukte `gh api` (zonder de opdracht zelf, die niets geheims bevat maar wel lang is) */
export function reden(e) {
  const t = String(e?.stderr ?? e?.message ?? e);
  if (/Dependabot alerts are disabled/i.test(t)) return "Dependabot-meldingen staan uit in de repo";
  const http = t.match(/HTTP (\d{3})/)?.[1];
  if (http === "403") return "GitHub weigert de toegang (HTTP 403)";
  if (http === "404") return "Niet gevonden op GitHub (HTTP 404)";
  if (http) return `GitHub gaf HTTP ${http}`;
  return "GitHub niet bereikbaar";
}

/** Kwam er niets door (GitHub weg, token verlopen), dan niets wegschrijven: de oude stand wordt vanzelf grijs */
export const nietsOpgehaald = (d) => d.pulls === null && d.deploys === null && d.dependabot?.meldingen === null;

export function buildSql(data) {
  return `select private.github_stand_schrijf(${literal(JSON.stringify(data))}::jsonb);`;
}

/**
 * @param {(pad: string) => any} api
 * @param {(ms: number) => void} [wacht]
 */
export function haalStand(api, wacht = () => {}) {
  /** @type {{ bron: string, reden: string }[]} */
  const fouten = [];
  const probeer = (bron, f) => {
    try {
      return f();
    } catch (e) {
      fouten.push({ bron, reden: reden(e) });
      return null;
    }
  };

  const pulls = probeer("pulls", () => {
    const lijst = api(`repos/${REPO}/pulls?state=open&per_page=${MAX_PRS}`);
    if (lijst.length >= MAX_PRS) fouten.push({ bron: "pulls", reden: `${MAX_PRS} of meer open PR's: lijst afgekapt` });
    const details = lijst.map((p) => probeer(`pull ${p.number}`, () => api(`repos/${REPO}/pulls/${p.number}`)));
    // GitHub rekent de merge-stand pas uit na de eerste vraag: even wachten en die PR's één keer opnieuw vragen
    if (details.some((d) => d?.mergeable_state === "unknown")) wacht(3000);
    lijst.forEach((p, i) => {
      if (details[i]?.mergeable_state === "unknown") details[i] = probeer(`pull ${p.number}`, () => api(`repos/${REPO}/pulls/${p.number}`)) ?? details[i];
    });
    return lijst.map((p, i) => {
      const sha = p.head?.sha;
      const ci = probeer(`ci ${p.number}`, () =>
        ciStand(api(`repos/${REPO}/commits/${sha}/check-runs?per_page=100`).check_runs ?? [], api(`repos/${REPO}/commits/${sha}/status`).statuses ?? []),
      );
      return pullRegel(p, details[i], ci);
    });
  });

  const deploys = probeer("deploys", () =>
    api(`repos/${REPO}/deployments?environment=Production&per_page=${MAX_DEPLOYS}`).map((d) => {
      const st = probeer(`deploy ${d.sha?.slice(0, 7)}`, () => api(`repos/${REPO}/deployments/${d.id}/statuses?per_page=1`));
      return { omgeving: schoon(d.environment, 50), sha: String(d.sha ?? "").replace(/[^0-9a-f]/g, "").slice(0, 7), at: d.created_at, stand: st?.[0]?.state ?? null };
    }),
  );

  let dependabot;
  try {
    dependabot = { meldingen: dependabotTelling(api(`repos/${REPO}/dependabot/alerts?state=open&per_page=100`)), reden: null };
  } catch (e) {
    dependabot = { meldingen: null, reden: reden(e) };
  }

  return { versie: 1, repo: REPO, pulls, deploys, dependabot, fouten };
}

function ghApi(pad) {
  const uit = execFileSync("gh", ["api", "-H", "Accept: application/vnd.github+json", pad], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 16 * 1024 * 1024,
  });
  return JSON.parse(uit);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const data = haalStand(ghApi, (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms));
  const kort = `${data.pulls?.length ?? "?"} open PR's, ${data.deploys?.length ?? "?"} deploys, ${data.fouten.length} fouten`;
  if (nietsOpgehaald(data)) {
    console.error(`github-stand: niets opgehaald, niet weggeschreven: ${data.fouten.map((f) => `${f.bron}: ${f.reden}`).join("; ")}`);
    process.exit(1);
  } else if (process.env.GITHUB_STAND_DRY) {
    console.log(JSON.stringify(data, null, 2));
    console.error(`github-stand (droog): ${kort}`);
  } else {
    const sh = path.join(path.dirname(fileURLToPath(import.meta.url)), "sql.sh");
    try {
      execFileSync(sh, [buildSql(data)], { stdio: "inherit" });
      console.log(`github-stand: weggeschreven (${kort})`);
    } catch (e) {
      process.exit(/** @type {{ status?: number }} */ (e).status || 1);
    }
  }
}
