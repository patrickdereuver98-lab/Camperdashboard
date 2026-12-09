// Meldt waarom een Google-job stopte: in het log, als waarschuwing of fout in GitHub Actions en als regel in de
// samenvatting van de run (`GITHUB_STEP_SUMMARY`). Gedeeld door google-ratings.mjs en google-discover.mjs.
import { appendFileSync } from "node:fs";
import { googleStopLine } from "../src/lib/google-stop.ts";

export function meldStop(stop, saved) {
  const line = googleStopLine(stop, saved);
  if (!line) return;
  console.error(line);
  if (process.env.GITHUB_ACTIONS === "true") console.log(`::${stop === "quotum" ? "warning" : "error"} title=Google-cijfers::${line}`);
  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (summary) {
    try {
      appendFileSync(summary, `${line}\n\n`);
    } catch (err) {
      console.error(`Samenvatting niet geschreven: ${err.message}`);
    }
  }
}
