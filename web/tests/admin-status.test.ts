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
      alarm: { adres_ingesteld: true, laatste_run: { at: iso(20), mail: "niets_nieuw", nieuw: 0, opgelost: 0 }, laatste_mail: iso(2 * DAG) },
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

test("alles vers en geslaagd: zes groene lampjes, elk met een reden", () => {
  const lampen = statusbalk(bron(), NOW);
  assert.deepEqual(lampen.map((l) => l.key), ["site", "lezing", "backup", "deploy", "fouten", "alarm"]);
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

// D2: de stand van 10 december. De stealth-lezer las 5 uur geleden en hield web_last jong; de gewone lezer zelf las
// het laatst op 8 december. Werk dat klaarstaat en blijft liggen maakt het kanaal stil, welk kanaal ook net las.
test("lezing: een kanaal dat klaarstaand werk laat liggen is oranje of rood, ook als het andere net las", () => {
  // Gewone lezer las 5 uur geleden zelf, de stealth-lezer 30 uur geleden: de laatste lezing alleen is groen
  const vers = { web_last: iso(5 * UUR), stealth_last: iso(30 * UUR) };
  // Gewone lezer: na 1 uur oranje, na 3 uur rood (gelijk aan check-health.mjs)
  const oranje = lamp(bron({}, { ...vers, web_ready: 40, web_ready_since: iso(2 * UUR) }), "lezing");
  assert.equal(oranje.toon, "warn");
  assert.equal(oranje.waarde, "Loopt achter");
  assert.equal(oranje.reden, "De gewone lezer laat 40 plekken liggen die al 2 uur klaarstaan (meer dan 1 uur)");
  const rood = lamp(bron({}, { ...vers, web_ready: 1, web_ready_since: iso(4 * UUR) }), "lezing");
  assert.equal(rood.toon, "bad");
  assert.equal(rood.waarde, "Kanaal stil");
  assert.equal(rood.reden, "De gewone lezer laat 1 plek liggen die al 4 uur klaarstaat (meer dan 3 uur)");
  // Even klaar is normaal: groen
  assert.equal(lamp(bron({}, { ...vers, web_ready: 40, web_ready_since: iso(20) }), "lezing").toon, "ok");
  // Stealth-lezer: een gat van 14 uur is normaal (GitHub), na 16 uur oranje, na 24 uur rood
  assert.equal(lamp(bron({}, { ...vers, stealth_ready: 5, stealth_ready_since: iso(14 * UUR) }), "lezing").toon, "ok");
  assert.equal(lamp(bron({}, { ...vers, stealth_ready: 5, stealth_ready_since: iso(17 * UUR) }), "lezing").toon, "warn");
  const st = lamp(bron({}, { ...vers, stealth_ready: 5, stealth_ready_since: iso(25 * UUR) }), "lezing");
  assert.equal(st.toon, "bad");
  assert.match(st.reden, /^De stealth-lezer laat 5 plekken liggen die al 25 uur klaarstaan/);
  // Rood wint van oranje, ongeacht het kanaal
  const beide = lamp(
    bron({}, { ...vers, web_ready: 3, web_ready_since: iso(2 * UUR), stealth_ready: 5, stealth_ready_since: iso(30 * UUR) }),
    "lezing",
  );
  assert.equal(beide.toon, "bad");
  assert.match(beide.reden, /stealth-lezer/);
  // Een oude laatste lezing (rood) blijft rood naast een oranje achterstand
  assert.equal(lamp(bron({}, { web_last: iso(49 * UUR), stealth_last: null, web_ready: 2, web_ready_since: iso(2 * UUR) }), "lezing").toon, "bad");
  // De scraper uit blijft de reden als die uitstaat
  assert.equal(lamp(bron({}, { ...vers, scrape_paused: true, web_ready: 2, web_ready_since: iso(5 * UUR) }), "lezing").waarde, "Scraper uit");
  // Zonder de nieuwe velden (oude RPC) gedraagt de lamp zich als voorheen
  assert.equal(lamp(bron({}, vers), "lezing").toon, "ok");
  // Een opstoot die gestaag wordt weggewerkt is geen stil kanaal: het oudste staat lang klaar, maar het kanaal las net
  assert.equal(lamp(bron({}, { ...vers, stealth_last: iso(10), stealth_ready: 300, stealth_ready_since: iso(30 * UUR) }), "lezing").toon, "ok");
  assert.equal(lamp(bron({}, { ...vers, web_last: iso(10), web_ready: 900, web_ready_since: iso(5 * UUR) }), "lezing").toon, "ok");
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

test("alarmmail: zonder adres geen mail, nooit groen, en het adres zelf komt nergens voor", () => {
  const alarm = (a: Partial<NonNullable<NonNullable<StatusBron["status"]>["alarm"]>>) =>
    lamp(bron({}, { alarm: { ...bron().status!.alarm!, ...a } }), "alarm");
  const geen = alarm({ adres_ingesteld: false });
  assert.equal(geen.toon, "warn");
  assert.equal(geen.reden, "Geen adres ingesteld: er gaat geen alarmmail uit");
  // De run zegt zelf ook dat er geen adres was (zoals nu live): ook dan oranje
  assert.equal(alarm({ laatste_run: { at: iso(20), mail: "geen_adres", nieuw: 1, opgelost: 0 } }).toon, "warn");
  assert.equal(alarm({ laatste_run: null }).toon, "off");
  assert.equal(alarm({ laatste_run: { at: iso(20), mail: "mislukt", nieuw: 1, opgelost: 0 } }).toon, "bad");
  assert.equal(alarm({ laatste_run: { at: iso(4 * UUR), mail: "niets_nieuw", nieuw: 0, opgelost: 0 } }).toon, "warn");
  assert.equal(alarm({ laatste_run: { at: iso(13 * UUR), mail: "niets_nieuw", nieuw: 0, opgelost: 0 } }).toon, "bad");
  const goed = alarm({});
  assert.equal(goed.toon, "ok");
  assert.match(goed.reden, /laatste mail 2 dagen geleden/);
  assert.match(alarm({ laatste_mail: null }).reden, /nog geen mail verstuurd/);
  // Oude RPC zonder alarm: grijs, niet groen
  assert.equal(lamp(bron({}, { alarm: undefined }), "alarm").toon, "off");
  assert.doesNotMatch(JSON.stringify(statusbalk(bron(), NOW)), /@/);
});
