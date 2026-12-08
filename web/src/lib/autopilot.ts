/**
 * A10: de autopilot live in het beheerdashboard. Typen en de regels voor de stand van een run, los van React zodat ze
 * te testen zijn. Bron: public.admin_autopilot() (migratie 20261208200000_autopilot_log).
 */

export type AutopilotStap = "start" | "mijlpaal" | "klaar" | "vastgelopen";
export type AutopilotRun = {
  run: string;
  rol: string;
  taak: string | null;
  branch: string | null;
  pr: number | null;
  started_at: string;
  last_at: string;
  last_stap: AutopilotStap;
  last_bericht: string | null;
  uitkomst: "klaar" | "vastgelopen" | null;
  stappen: { at: string; stap: AutopilotStap; bericht: string | null }[];
};
export type AutopilotData = { generated_at: string; runs: AutopilotRun[] };

export type RunStand = "bezig" | "stil" | "klaar" | "vastgelopen";

/** Zonder melding langer dan dit is een run zonder uitkomst "stil": waarschijnlijk afgebroken of vastgelopen. */
export const STIL_NA_MIN = 90;

export const REPO_URL = "https://github.com/patrickdereuver98-lab/camperdashboard";

/** De stand van een run op moment `now` (ms). Een uitkomst wint altijd; anders telt de tijd sinds de laatste melding. */
export function runStand(r: Pick<AutopilotRun, "uitkomst" | "last_at">, now: number): RunStand {
  if (r.uitkomst) return r.uitkomst;
  const min = (now - new Date(r.last_at).getTime()) / 60000;
  return min > STIL_NA_MIN ? "stil" : "bezig";
}

/** Tellingen voor de kop van de zone: wat loopt er nu, wat is vandaag (UTC-dag van `now`) klaar of vastgelopen. */
export function autopilotSummary(runs: AutopilotRun[], now: number) {
  const today = new Date(now).toISOString().slice(0, 10);
  let bezig = 0, stil = 0, klaarVandaag = 0, vastVandaag = 0;
  for (const r of runs) {
    const s = runStand(r, now);
    if (s === "bezig") bezig++;
    else if (s === "stil") stil++;
    else if (new Date(r.last_at).toISOString().slice(0, 10) === today) {
      if (s === "klaar") klaarVandaag++;
      else vastVandaag++;
    }
  }
  return { bezig, stil, klaarVandaag, vastVandaag };
}

/** Duur als "12 min" of "1 u 05 min" */
export function duur(fromIso: string, toMs: number): string {
  const min = Math.max(0, Math.round((toMs - new Date(fromIso).getTime()) / 60000));
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} u ${String(min % 60).padStart(2, "0")} min`;
}

export function prUrl(pr: number): string {
  return `${REPO_URL}/pull/${pr}`;
}
