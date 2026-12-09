#!/usr/bin/env node
// A6 (sprintplan werkstroom A, backlog taak 25): de lanceerzone van de beheer-startpagina uit één bron.
//
//   node web/scripts/lancering-json.mjs [--zacht]     (of: cd web && npm run lancering)
//       Leest de tekens ✅, 🔄 en ⬜ per fase uit docs/LANCERING.md en de open besluiten (P-punten) uit de tabel
//       "Wacht op Patrick" in docs/backlog.md, en schrijft web/src/data/lancering.json. De zone toont alleen wat
//       daarin staat: niets handgetypt in de UI. De JSON staat niet in git: predev, prebuild en typecheck maken hem
//       (met --zacht), dus hij past altijd bij de docs van die versie en twee takken botsen er nooit op.
//       --zacht: een bron die niet te lezen is breekt de build niet; de JSON krijgt dan `fout` en lege lijsten, en de
//       zone toont een lege staat met de reden. Zonder --zacht stopt het script met een fout (tests en handmatig).
//
// Regels:
// - Een fase is een kop "## ..." met een tabel waarvan een kolom "Status" of "Stand" heet. Het eerste teken in die
//   kolom telt: ✅ klaar, 🔄 (of 🟡) bezig, ⬜ open. Een rij zonder een van die tekens is een fout (geen gok);
//   tests/lancering-json.test.ts draait de strenge versie op de echte docs, zodat CI zo'n rij meteen meldt.
// - Een besluit is een rij "| P<n> | vraag | waarom | voor |" onder "## Wacht op Patrick". De vraag wordt platte
//   tekst (zonder opmaak) en ingekort tot het eerste vraagteken; de volledige tekst blijft in de backlog.
// - Ontbreekt een bronbestand, dan komt het in `ontbreekt` en blijft het deel leeg (de zone toont dan een lege staat).
// - Geen datum van het moment van draaien in de JSON: dezelfde bron geeft altijd dezelfde JSON.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

export const BRON_LANCERING = "docs/LANCERING.md";
export const BRON_BACKLOG = "docs/backlog.md";
export const UITVOER = "web/src/data/lancering.json";
/** Hoogstens zoveel tekens voor de korte vraag op het dashboard */
export const VRAAG_MAX = 180;

const TEKEN = { "✅": "klaar", "🔄": "bezig", "🟡": "bezig", "⬜": "open" };

/** Splits een tabelrij "| a | b |" in cellen; `null` als het geen tabelrij is of een scheidingsregel. */
export function cellen(regel) {
  const r = regel.trim();
  if (!r.startsWith("|")) return null;
  // Een "\|" in de tekst is een teken, geen kolomgrens
  const c = r.replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map((x) => x.trim());
  if (c.every((x) => /^:?-{3,}:?$/.test(x))) return null;
  return c;
}

/** "Fase 0: veilig en zichtbaar (6 tot en met 13 november)" → titel en periode tussen haakjes aan het eind */
export function kopDelen(kop) {
  const m = kop.match(/^(.*?)\s*\(([^()]*\d[^()]*)\)\s*$/);
  return m ? { titel: m[1], periode: m[2] } : { titel: kop, periode: null };
}

/**
 * Fasen uit LANCERING.md: per kop met een status-tabel het aantal klaar, bezig en open.
 * @param {string} md
 */
export function fasenUit(md) {
  /** @type {{ titel: string, periode: string | null, klaar: number, bezig: number, open: number }[]} */
  const fasen = [];
  let kop = null;
  let kolom = -1;
  let fase = null;
  let inTabel = false;
  for (const regel of md.split("\n")) {
    const h = regel.match(/^## (.+)$/);
    if (h) {
      kop = h[1].trim();
      kolom = -1;
      fase = null;
      inTabel = false;
      continue;
    }
    const c = cellen(regel);
    if (!c) {
      // Een scheidingsregel hoort bij de tabel; een andere regel sluit hem af
      if (!/^\s*\|/.test(regel)) {
        inTabel = false;
        kolom = -1;
      }
      continue;
    }
    if (!inTabel) {
      // Kopregel van een nieuwe tabel
      inTabel = true;
      kolom = c.findIndex((x) => x === "Status" || x === "Stand");
      if (kolom >= 0 && kop && !fase) {
        fase = { ...kopDelen(kop), klaar: 0, bezig: 0, open: 0 };
        fasen.push(fase);
      }
      continue;
    }
    if (kolom < 0 || !fase) continue;
    const cel = c[kolom] ?? "";
    const teken = Object.keys(TEKEN).find((t) => cel.startsWith(t));
    if (!teken) throw new Error(`${BRON_LANCERING}, "${fase.titel}": geen ✅, 🔄 of ⬜ in de kolom Status bij "${c[0]}"`);
    fase[TEKEN[teken]] += 1;
  }
  return fasen.filter((f) => f.klaar + f.bezig + f.open > 0);
}

/** Markdown naar platte tekst: links, vet, cursief en code weg, spaties samen */
export function platteTekst(s) {
  return s
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/(^|\s)_([^_]+)_(?=\s|$)/g, "$1$2")
    .replace(/\\\|/g, "|")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * De vraag tot en met het eerste "?" (zonder "?" de eerste zin), hoogstens `max` tekens; langer wordt op een
 * woordgrens ingekort met "…". Zo blijft een inleidende zin vóór de vraag staan ("De lezer doet X. Houden we dat?").
 */
export function korteVraag(s, max = VRAAG_MAX) {
  const t = platteTekst(s);
  const m = t.match(/^.*?\?(?=\s|$)/) ?? t.match(/^.*?\.(?=\s|$)/);
  const zin = m ? m[0] : t;
  if (zin.length <= max) return zin;
  const knip = zin.slice(0, max - 1);
  const spatie = knip.lastIndexOf(" ");
  return `${(spatie > max / 2 ? knip.slice(0, spatie) : knip).replace(/[\s,;:(]+$/, "")}…`;
}

/**
 * Open besluiten uit backlog.md: de rijen P<n> onder "## Wacht op Patrick", in de volgorde van de tabel, en de punten
 * die de backlog als eerste noemt ("Heb je maar vijf minuten: **P1, P2 ...**").
 * @param {string} md
 */
export function besluitenUit(md) {
  /** @type {{ id: string, vraag: string, voor: string | null }[]} */
  const besluiten = [];
  let eerst = [];
  let binnen = false;
  for (const regel of md.split("\n")) {
    const h = regel.match(/^## (.+)$/);
    if (h) {
      binnen = h[1].trim() === "Wacht op Patrick";
      continue;
    }
    if (!binnen) continue;
    const vijf = regel.match(/Heb je maar vijf minuten: \*\*([^*]+)\*\*/);
    if (vijf) eerst = vijf[1].match(/P\d+/g) ?? [];
    const c = cellen(regel);
    if (!c || !/^P\d+$/.test(c[0])) continue;
    besluiten.push({ id: c[0], vraag: korteVraag(c[1] ?? ""), voor: c[3] ? platteTekst(c[3]) || null : null });
  }
  const ids = new Set(besluiten.map((b) => b.id));
  return { besluiten, eerst: eerst.filter((id) => ids.has(id)) };
}

/**
 * De hele JSON uit de twee teksten; `null` voor een bron die ontbreekt.
 * @param {{ lancering: string | null, backlog: string | null }} bron
 */
export function lanceringJson({ lancering, backlog }) {
  const ontbreekt = [];
  if (lancering === null) ontbreekt.push(BRON_LANCERING);
  if (backlog === null) ontbreekt.push(BRON_BACKLOG);
  const { besluiten, eerst } = backlog === null ? { besluiten: [], eerst: [] } : besluitenUit(backlog);
  return {
    bron: [BRON_LANCERING, BRON_BACKLOG],
    ontbreekt,
    fout: null,
    fasen: lancering === null ? [] : fasenUit(lancering),
    besluiten,
    eerst,
  };
}

/** Als lanceringJson, maar een fout in de bron wordt `fout` met lege lijsten in plaats van een uitzondering (build) */
export function lanceringJsonZacht(bron) {
  try {
    return lanceringJson(bron);
  } catch (e) {
    return { bron: [BRON_LANCERING, BRON_BACKLOG], ontbreekt: [], fout: e instanceof Error ? e.message : String(e), fasen: [], besluiten: [], eerst: [] };
  }
}

/** Leest de bronnen vanaf de root van de repo; een ontbrekend bestand wordt `null` */
export function leesBronnen(root) {
  const lees = (p) => (existsSync(path.join(root, p)) ? readFileSync(path.join(root, p), "utf8") : null);
  return { lancering: lees(BRON_LANCERING), backlog: lees(BRON_BACKLOG) };
}

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** De tekst zoals het script hem wegschrijft (twee spaties, regeleinde aan het eind) */
export function alsTekst(json) {
  return `${JSON.stringify(json, null, 2)}\n`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const zacht = process.argv.includes("--zacht");
  const json = (zacht ? lanceringJsonZacht : lanceringJson)(leesBronnen(ROOT));
  writeFileSync(path.join(ROOT, UITVOER), alsTekst(json));
  if (json.fout) console.warn(`waarschuwing: ${json.fout}; de lanceerzone toont een lege staat`);
  const t = (k) => json.fasen.reduce((a, f) => a + f[k], 0);
  console.log(
    `${UITVOER}: ${json.fasen.length} fasen (${t("klaar")} klaar, ${t("bezig")} bezig, ${t("open")} open), ${json.besluiten.length} besluiten` +
      (json.ontbreekt.length ? `; ontbreekt: ${json.ontbreekt.join(", ")}` : ""),
  );
}
