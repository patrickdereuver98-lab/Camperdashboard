// A2: statusbalk op de beheer-startpagina. Elke kleur volgt uit de bron, zonder bron grijs (nooit groen), en de
// termijnen zijn gelijk aan de bewaking (lezing 48 uur) en het rooster van de back-up (wekelijks).
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { TERMIJN, ago, jobOffReason, statusSamenvatting, statusbalk, type StatusBron } from "../src/lib/admin-status.ts";

const NOW = Date.parse("2026-12-08T23:00:00Z");
const iso = (minAgo: number) => new Date(NOW - minAgo * 60_000).toISOString();
const UUR = 60;
const DAG = 24 * UUR;

function bron(over: Partial<StatusBron> = {}, status: Partial<NonNullable<StatusBron["status"]>> = {}): StatusBron {
  return {
    generated_at: iso(0),
    apis: [{ source: "site", status: "ok", at: iso(5), ms: 312, message: null, failed_24h: 0, total_24h: 144 }],
    errors: { by_source: [] },
    jobs: [{ name: "scrape", active: true, failed_24h: 0 }],
    status: {
      web_last: iso(2 * UUR),
      stealth_last: iso(3 * UUR),
      scrape_paused: false,
      rem_paused_at: null,
      backup: { at: iso(2 * DAG), status: "ok", message: null },
      deploy: { at: iso(5 * UUR), status: "ok", message: "Productie bijgewerkt" },
      ...status,
    },
    ...over,
  };
}
const lamp = (b: StatusBron, key: string) => {
  const l = statusbalk(b, NOW).find((x) => x.key === key);
  assert.ok(l, key);
  return l;
};

test("alles vers en geslaagd: vijf groene lampjes, elk met een reden", () => {
  const lampen = statusbalk(bron(), NOW);
  assert.deepEqual(lampen.map((l) => l.key), ["site", "lezing", "backup", "deploy", "fouten"]);
  for (const l of lampen) {
    assert.equal(l.toon, "ok", `${l.key}: ${l.reden}`);
    assert.ok(l.reden.length > 0);
  }
  assert.deepEqual(statusSamenvatting(lampen), { toon: "ok", tekst: "Alles in orde" });
  assert.equal(lamp(bron(), "site").reden, "Gemeten 5 min geleden, 312 ms");
});

test("site: storing, wisselend, oude meting en geen meting", () => {
  const met = (a: Partial<StatusBron["apis"][number]>) => bron({ apis: [{ ...bron().apis[0], ...a }] });
  assert.equal(lamp(met({ status: "failed", message: "HTTP 500" }), "site").toon, "bad");
  assert.match(lamp(met({ status: "failed", message: "HTTP 500" }), "site").reden, /HTTP 500/);
  assert.equal(lamp(met({ failed_24h: 3 }), "site").toon, "warn");
  assert.equal(lamp(met({ failed_24h: 3 }), "site").reden, "3 van 144 metingen mislukten in 24 uur");
  assert.equal(lamp(met({ at: iso(TERMIJN.siteMeetMin + 5) }), "site").toon, "warn");
  // Geen meting in 24 uur of helemaal geen bron: grijs, niet groen
  assert.equal(lamp(met({ total_24h: 0 }), "site").toon, "off");
  assert.equal(lamp(bron({ apis: [] }), "site").toon, "off");
});

test("lezing: termijnen gelijk aan de bewaking, nieuwste kanaal telt", () => {
  assert.equal(lamp(bron({}, { web_last: iso(25 * UUR), stealth_last: null }), "lezing").toon, "warn");
  assert.equal(lamp(bron({}, { web_last: iso(49 * UUR), stealth_last: null }), "lezing").toon, "bad");
  assert.match(lamp(bron({}, { web_last: iso(49 * UUR), stealth_last: null }), "lezing").reden, /meer dan 48 uur/);
  // De stealth-lezer las recenter: die telt
  const l = lamp(bron({}, { web_last: iso(60 * UUR), stealth_last: iso(1 * UUR) }), "lezing");
  assert.equal(l.toon, "ok");
  assert.match(l.reden, /stealth-lezer/);
  assert.equal(lamp(bron({}, { web_last: null, stealth_last: null }), "lezing").toon, "off");
});

test("lezing: scraper uit is rood, met de datum van de herlees-rem als die er is", () => {
  const uit = lamp(bron({}, { scrape_paused: true, rem_paused_at: "2026-11-20T22:19:00Z" }), "lezing");
  assert.equal(uit.toon, "bad");
  assert.equal(uit.waarde, "Scraper uit");
  assert.match(uit.reden, /herlees-rem greep in op 20 november/);
  assert.doesNotMatch(lamp(bron({}, { scrape_paused: true }), "lezing").reden, /herlees-rem/);
});

test("zonder status (migratie nog niet live) zijn lezing, back-up en deploy grijs", () => {
  const b = bron();
  delete b.status;
  for (const key of ["lezing", "backup", "deploy"]) assert.equal(lamp(b, key).toon, "off", key);
  assert.equal(lamp(b, "site").toon, "ok");
});

test("back-up: wekelijks, na 8 dagen oranje en na 15 dagen rood; mislukt is rood; geen melding grijs", () => {
  const met = (at: number, status = "ok", message: string | null = null) => bron({}, { backup: { at: iso(at), status, message } });
  assert.equal(lamp(met(7 * DAG), "backup").toon, "ok");
  assert.equal(lamp(met(9 * DAG), "backup").toon, "warn");
  assert.match(lamp(met(9 * DAG), "backup").reden, /elke week/);
  assert.equal(lamp(met(16 * DAG), "backup").toon, "bad");
  assert.equal(lamp(met(1 * DAG, "failed", "hersteltest: 3 rijen verschil"), "backup").toon, "bad");
  assert.match(lamp(met(1 * DAG, "failed", "hersteltest: 3 rijen verschil"), "backup").reden, /3 rijen verschil/);
  const geen = lamp(bron({}, { backup: null }), "backup");
  assert.equal(geen.toon, "off");
  assert.equal(geen.waarde, "Geen gegevens");
});

test("onbekende status of ongeldige tijd is nooit groen", () => {
  assert.equal(lamp(bron({}, { backup: { at: iso(DAG), status: "raar", message: null } }), "backup").toon, "off");
  assert.equal(lamp(bron({}, { deploy: { at: iso(DAG), status: "raar", message: null } }), "deploy").toon, "off");
  assert.equal(ago("geen-datum", NOW), "onbekend");
  // Verschillende notatie van dezelfde soort tijd: de echt nieuwste telt
  const l = lamp(bron({}, { web_last: "2026-12-08T20:00:00+00:00", stealth_last: "2026-12-08T21:00:00Z" }), "lezing");
  assert.match(l.reden, /stealth-lezer/);
});

test("deploy: geen melding grijs, mislukt rood, oud is geen probleem", () => {
  assert.equal(lamp(bron({}, { deploy: null }), "deploy").toon, "off");
  assert.equal(lamp(bron({}, { deploy: { at: iso(DAG), status: "failed", message: null } }), "deploy").toon, "bad");
  assert.equal(lamp(bron({}, { deploy: { at: iso(30 * DAG), status: "ok", message: null } }), "deploy").toon, "ok");
});

test("fouten: logboekfouten en mislukte actieve taken tellen; uitgezette taken niet", () => {
  const b = bron({
    errors: { by_source: [{ source: "pipeline", level: "error", count: 4 }, { source: "pipeline", level: "warn", count: 9 }] },
    jobs: [{ name: "scrape", active: true, failed_24h: 2 }, { name: "ai-lezer", active: false, failed_24h: 5 }],
  });
  const l = lamp(b, "fouten");
  assert.equal(l.toon, "warn");
  assert.equal(l.waarde, "4 fouten");
  const alleenTaak = lamp(bron({ jobs: [{ name: "scrape", active: true, failed_24h: 1 }] }), "fouten");
  assert.equal(alleenTaak.waarde, "1 taak mislukt");
  assert.equal(alleenTaak.toon, "warn");
  assert.equal(l.reden, "4 in de logboeken, 1 geplande taak met mislukte runs");
});

test("samenvatting: rood wint van oranje, grijs telt niet", () => {
  const b = bron({ apis: [] }, { backup: null, deploy: null, web_last: iso(30 * UUR), stealth_last: null });
  assert.deepEqual(statusSamenvatting(statusbalk(b, NOW)), { toon: "warn", tekst: "1 aandachtspunt" });
  const r = bron({}, { scrape_paused: true, backup: { at: iso(DAG), status: "failed", message: null } });
  assert.deepEqual(statusSamenvatting(statusbalk(r, NOW)), { toon: "bad", tekst: "2 storingen" });
});

test("jobOffReason: geen verouderde pauze-reden meer; herlees-rem alleen uit de database", () => {
  assert.equal(jobOffReason("scrape", null), null);
  assert.match(jobOffReason("scrape", "2026-12-01T10:00:00Z") ?? "", /herlees-rem.*1 december/);
  assert.match(jobOffReason("ai-lezer", null) ?? "", /Gemini/);
  assert.equal(jobOffReason("osm-collect", "2026-12-01T10:00:00Z"), null);
});

test("ago blijft gelijk aan de oude versie uit dashboard-parts", () => {
  assert.equal(ago(null, NOW), "nooit");
  assert.equal(ago(iso(1), NOW), "zojuist");
  assert.equal(ago(iso(12), NOW), "12 min geleden");
  assert.equal(ago(iso(5 * UUR), NOW), "5 uur geleden");
  assert.equal(ago(iso(3 * DAG), NOW), "3 dagen geleden");
});
