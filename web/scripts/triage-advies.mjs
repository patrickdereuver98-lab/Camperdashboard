#!/usr/bin/env node
// Triage-advies voor de wachtende voorstellen in de Triage Inbox (backlog 60). Alleen lezen: het script wijzigt niets
// en keurt niets goed of af. De regels staan in web/src/lib/triage-advies.mjs (ook voor de Triage Inbox zelf).
//
//   node web/scripts/triage-advies.mjs            samenvatting (tellingen per veld en per advies)
//   node web/scripts/triage-advies.mjs --per-voorstel   Markdown-tabel per voorstel
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ADVIES, advies, rond, schoon } from "../src/lib/triage-advies.mjs";

export { ADVIES, advies, rond, schoon };

function sql(q) {
  const sh = fileURLToPath(new URL("./sql.sh", import.meta.url));
  return JSON.parse(execFileSync(sh, [q], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const rijen = sql(`select u.id, p.slug, u.source, u.field_changed as field, u.old_value as oud, u.new_value as nieuw, u.quote,
      u.created_at::date::text as dag, t.text as tekst
    from public.updates_queue u join public.places p on p.id = u.place_id
    left join private.page_texts t on t.place_id = u.place_id
    where u.status = 'pending' order by u.field_changed, u.created_at`);
  const uit = rijen.map((r) => ({ ...r, ...advies({ field: r.field, nieuw: r.nieuw, oud: r.oud, quote: r.quote, tekst: r.tekst }) }));
  if (process.argv.includes("--per-voorstel")) {
    console.log("| Plek | Veld | Oud | Nieuw | Advies | Reden en bewijs |\n|---|---|---|---|---|---|");
    for (const r of uit) {
      const w = (x) => (x === null || x === undefined ? "leeg" : String(x).slice(0, 40).replace(/\|/g, "/"));
      console.log(`| \`${r.slug}\` | ${r.field} | ${w(r.oud)} | ${r.nieuw === null ? "**wissen**" : w(r.nieuw)} | ${r.advies} | ${r.reden}${r.bewijs ? `: "${r.bewijs.replace(/\|/g, "/")}"` : ""} |`);
    }
  } else {
    const per = new Map();
    for (const r of uit) {
      const k = `${r.field}${r.nieuw === null ? " (wissen)" : ""}`;
      const e = per.get(k) ?? { totaal: 0, [ADVIES.afwijzen]: 0, [ADVIES.goedkeuren]: 0, [ADVIES.nakijken]: 0 };
      e.totaal++; e[r.advies]++; per.set(k, e);
    }
    console.log(`Voorstellen pending: ${uit.length}, ouder dan 7 dagen: ${uit.filter((r) => Date.now() - Date.parse(r.dag) > 7 * 864e5).length}`);
    console.log("| Veld | Totaal | Afwijzen | Goedkeuren na blik | Nakijken |\n|---|---|---|---|---|");
    for (const [k, e] of [...per].sort((a, b) => b[1].totaal - a[1].totaal)) console.log(`| ${k} | ${e.totaal} | ${e[ADVIES.afwijzen]} | ${e[ADVIES.goedkeuren]} | ${e[ADVIES.nakijken]} |`);
    const tot = (a) => uit.filter((r) => r.advies === a).length;
    console.log(`\nTotaal: afwijzen ${tot(ADVIES.afwijzen)}, goedkeuren na blik ${tot(ADVIES.goedkeuren)}, nakijken ${tot(ADVIES.nakijken)}`);
  }
}
