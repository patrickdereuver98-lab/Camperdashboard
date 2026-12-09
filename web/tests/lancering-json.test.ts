// A6 (backlog taak 25): de lanceerzone komt uit één bron. De JSON moet passen bij docs/LANCERING.md en docs/backlog.md.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import {
  ROOT,
  UITVOER,
  alsTekst,
  besluitenUit,
  cellen,
  fasenUit,
  korteVraag,
  lanceringJson,
  leesBronnen,
  platteTekst,
} from "../scripts/lancering-json.mjs";

test("src/data/lancering.json past bij LANCERING.md en backlog.md (anders: cd web && npm run lancering)", () => {
  const verwacht = alsTekst(lanceringJson(leesBronnen(ROOT)));
  const nu = readFileSync(path.join(ROOT, UITVOER), "utf8");
  assert.equal(nu, verwacht, "lancering.json is verouderd: draai `cd web && npm run lancering` en commit de JSON mee");
});

test("de echte bronnen: fasen en besluiten gevonden, niets ontbreekt", () => {
  const j = lanceringJson(leesBronnen(ROOT));
  assert.deepEqual(j.ontbreekt, []);
  assert.ok(j.fasen.length >= 5, "minstens fase 0 tot en met 3 en de lanceervoorwaarden");
  assert.ok(j.fasen.some((f) => f.titel.startsWith("Fase 3")));
  assert.ok(j.besluiten.length > 0);
  for (const b of j.besluiten) assert.match(b.id, /^P\d+$/);
  for (const id of j.eerst) assert.ok(j.besluiten.some((b) => b.id === id), `${id} staat vooraan maar niet in de tabel`);
});

const LANCERING = `# Lancering

Tekens: ✅ klaar, 🔄 bezig, ⬜ nog niet.

## Stand 3 december 2026: klaar?

| # | Blokkade | Stand 3 december | Wie |
|---|---|---|---|
| 1 | **Domein** | ✅ Opgelost | Patrick |

## Besluiten die op Patrick wachten

| # | Besluit | Waarom |
|---|---|---|
| 1 | Domein | ⬜ hoort niet mee te tellen |

## Lanceervoorwaarden (PRD)

| Voorwaarde | Stand | Wat ontbreekt |
|---|---|---|
| 1. Juridisch | 🔄 Teksten klaar | Bedrijfsgegevens |
| 2. Kernbelofte | ✅ | Niets |

## Fase 0: veilig en zichtbaar (6 tot en met 13 november)

| Werkpakket | Status | Eigenaar |
|---|---|---|
| 0.1 Bereikbaar | 🔄 | Patrick |
| 0.2 Besluiten | 🟡 | Patrick |
| 0.3 Juridisch | ⬜ | Patrick |
| 0.4 Datalek | ✅ | Agent |

Losse tekst na de tabel.

| Andere tabel | Kolom |
|---|---|
| telt niet | ✅ |

## Spelregels

- Geen tabel.
`;

test("fasenUit: alleen tabellen met een kolom Status of Stand, het eerste teken telt, 🟡 is bezig", () => {
  assert.deepEqual(fasenUit(LANCERING), [
    { titel: "Lanceervoorwaarden (PRD)", periode: null, klaar: 1, bezig: 1, open: 0 },
    { titel: "Fase 0: veilig en zichtbaar", periode: "6 tot en met 13 november", klaar: 1, bezig: 2, open: 1 },
  ]);
});

test("fasenUit: een rij zonder ✅, 🔄 of ⬜ is een fout, geen gok", () => {
  const md = "## Fase 9 (1 januari)\n\n| Werkpakket | Status |\n|---|---|\n| 9.1 Iets | klaar |\n";
  assert.throws(() => fasenUit(md), /geen ✅, 🔄 of ⬜ in de kolom Status bij "9.1 Iets"/);
});

test("cellen: een \\| in de tekst is geen kolomgrens; scheidingsregels en gewone tekst zijn geen rij", () => {
  assert.deepEqual(cellen("| P1 | Toont \"Niet bereikbaar \\| JouwWeb\" (403) | Waarom | 19 dec |"), ["P1", 'Toont "Niet bereikbaar \\| JouwWeb" (403)', "Waarom", "19 dec"]);
  assert.equal(cellen("|---|:---:|"), null);
  assert.equal(cellen("Gewone tekst"), null);
});

test("platteTekst en korteVraag: opmaak weg, tot en met het eerste vraagteken, anders de eerste zin, ingekort op een woord", () => {
  assert.equal(platteTekst("Is `vrijstaan.nl` van **jou**, zie [plan](plan.md) \\| ja"), "Is vrijstaan.nl van jou, zie plan | ja");
  assert.equal(korteVraag("De lezer omzeilt weringen. Houden we dat? Pas dan kan er een pagina komen."), "De lezer omzeilt weringen. Houden we dat?");
  assert.equal(korteVraag("Eigen SMTP en OAuth-sleutels in Supabase Auth"), "Eigen SMTP en OAuth-sleutels in Supabase Auth");
  assert.equal(korteVraag("Geen vraag. Tweede zin."), "Geen vraag.");
  const lang = korteVraag(`${"woord ".repeat(40)}einde?`, 40);
  assert.ok(lang.length <= 40, lang);
  assert.match(lang, /^woord( woord)*…$/);
});

const BACKLOG = `# Backlog

## Wacht op Patrick

Heb je maar vijf minuten: **P2, P9 en P1**. Die houden de livegang op.

| # | Vraag (concreet) | Waarom het blokkeert | Voor |
|---|---|---|---|
| P1 | Is \`vrijstaan.nl\` van jou? Daarna meer. | Canonicals | 19 dec |
| P2 | Zet je de **geheimen**? | Back-up | na 19 dec |

## De volgende taken

| # | Taak |
|---|---|
| P3 | Hoort hier niet bij |
`;

test("besluitenUit: alleen rijen onder Wacht op Patrick, in tabelvolgorde; vooraan alleen punten die in de tabel staan", () => {
  assert.deepEqual(besluitenUit(BACKLOG), {
    besluiten: [
      { id: "P1", vraag: "Is vrijstaan.nl van jou?", voor: "19 dec" },
      { id: "P2", vraag: "Zet je de geheimen?", voor: "na 19 dec" },
    ],
    eerst: ["P2", "P1"],
  });
});

test("lanceringJson: een ontbrekende bron geeft een lege lijst en staat in ontbreekt", () => {
  assert.deepEqual(lanceringJson({ lancering: null, backlog: null }), {
    bron: ["docs/LANCERING.md", "docs/backlog.md"],
    ontbreekt: ["docs/LANCERING.md", "docs/backlog.md"],
    fasen: [],
    besluiten: [],
    eerst: [],
  });
  const half = lanceringJson({ lancering: LANCERING, backlog: null });
  assert.equal(half.fasen.length, 2);
  assert.deepEqual(half.ontbreekt, ["docs/backlog.md"]);
});
