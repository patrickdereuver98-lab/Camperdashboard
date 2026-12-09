// Wanneer stoppen de Google-jobs (`scripts/google-ratings.mjs`, `scripts/google-discover.mjs`) en met welke exitcode
// (backlog taak 23, 9 december 2026). Een vol quotum (429) is geen storing: de job stopt meteen, meldt het in de
// samenvatting en eindigt groen. Een geweigerde sleutel (401, 403) is wel een storing: meteen stoppen en rood.
// Andere fouten (time-out, 5xx) tellen op; drie achter elkaar is rood, zoals voorheen.
import { GoogleHttpError } from "./google-rating.ts";

export type GoogleStop = "quotum" | "sleutel" | "reeks";

/** Moet de job stoppen na deze fout? `streak` is het aantal fouten achter elkaar, deze meegeteld */
export function googleStop(err: unknown, streak: number): GoogleStop | null {
  if (err instanceof GoogleHttpError) {
    if (err.status === 429) return "quotum";
    if (err.status === 401 || err.status === 403) return "sleutel";
  }
  return streak >= 3 ? "reeks" : null;
}

/** Exitcode van de job: alleen een geweigerde sleutel of drie fouten achter elkaar maken de run rood */
export function googleExitCode(stop: GoogleStop | null): 0 | 1 {
  return stop === "sleutel" || stop === "reeks" ? 1 : 0;
}

/** Eén regel voor het logboek en de samenvatting van de run, of null als er niets te melden is */
export function googleStopLine(stop: GoogleStop | null, saved: number): string | null {
  const bewaard = saved === 0 ? "niets geschreven" : `${saved} ${saved === 1 ? "resultaat" : "resultaten"} van vóór de stop bewaard`;
  if (stop === "quotum") return `Google-quotum op (429): gestopt, ${bewaard}. Morgen draait de job opnieuw.`;
  if (stop === "sleutel") return `Google weigert de sleutel (401 of 403): gestopt, ${bewaard}. Controleer GOOGLE_PLACES_API_KEY.`;
  if (stop === "reeks") return `Drie fouten achter elkaar: gestopt, ${bewaard}.`;
  return null;
}
