// D2 rest (backlog 48): alarm per mail. Alleen mailen bij iets nieuws of opgelost, de site pas na drie mislukte
// controles, elke mislukte back-up één keer, zonder adres geen mail (en later alsnog), Resend-fouten zonder adres.
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { backupAlarm, buildSql, controleer, eenmalig, maakMail, schoonAlarm, siteAlarm, sleutelVan, verschil, verstuur } from "../scripts/alarm.mjs";

type Alarm = { sleutel: string; bericht: string };
const nu = new Date("2026-12-12T05:00:00Z");
const gezond = {
  published: 2507,
  with_departure: 1722,
  with_price: 1533,
  last_scrape: "2026-12-12T04:30:00Z",
  web_ready: 0,
  stealth_ready: 0,
  net_calls_24h: 80,
  net_failed_24h: 0,
};
const stil = { ...gezond, stealth_ready: 4, stealth_ready_since: "2026-12-10T05:00:00Z", stealth_last: "2026-12-10T04:00:00Z", stealth_open: 4 };
const ok = (min: number) => ({ at: `2026-12-12T04:${min}:00Z`, status: "ok", bericht: "HTTP 200" });
const fout = (min: number, bericht = "HTTP 500") => ({ at: `2026-12-12T04:${min}:00Z`, status: "failed", bericht });
const run = (id: number, conclusion: string) => ({ id, conclusion, created_at: "2026-12-06T10:50:56Z" });

test("sleutelVan: getallen tellen niet, zodat hetzelfde alarm hetzelfde blijft", () => {
  assert.equal(sleutelVan("Stealth-lezer pakt werk niet op: 4 plekken staan al 47 uur klaar"), sleutelVan("Stealth-lezer pakt werk niet op: 5 plekken staan al 48 uur klaar"));
  assert.notEqual(sleutelVan("Gewone lezer pakt werk niet op: 4 plekken"), sleutelVan("Stealth-lezer pakt werk niet op: 4 plekken"));
  assert.equal(sleutelVan("Maar 900 plekken (minimaal 1.000 verwacht)"), "Maar # plekken (minimaal # verwacht)");
});

test("een lange sleutel blijft na het bewaren gelijk (code-review: anders elk uur een mail)", () => {
  const lang = "Gewone lezer pakt werk niet op: 12 plekken staan al 5 uur klaar (meer dan 3 uur; cron scrape, edge function pipeline). De taken scrape en scrape-refresh staan uit zonder melding van de herlees-rem";
  const a = { sleutel: `health:${sleutelVan(lang)}`, bericht: lang };
  assert.ok(a.sleutel.length <= 200);
  assert.equal(schoonAlarm(a).sleutel, a.sleutel);
  assert.equal(schoonAlarm({ sleutel: "x", bericht: "sleutel re_AbCdEfGh1234567890abcdefXYZ en score_location" }).bericht, "sleutel [weggelaten] en score_location");
});

test("siteAlarm: pas bij drie mislukte controles op rij, met de reden zonder adressen; een stille controle is ook een alarm", () => {
  assert.equal(siteAlarm([fout(50), fout(40), ok(30)], nu), null);
  assert.equal(siteAlarm([fout(50), fout(40)], nu), null);
  assert.equal(siteAlarm([], nu)?.sleutel, "site:controle");
  assert.equal(siteAlarm([ok(50), ok(40), ok(30)], new Date("2026-12-12T06:00:00Z"))?.sleutel, "site:controle");
  const a = siteAlarm([fout(50, "time-out bij iemand@voorbeeld.nl"), fout(40), fout(30)], nu);
  assert.equal(a?.sleutel, "site");
  assert.match(a?.bericht ?? "", /laatste 3 controles/);
  assert.match(a?.bericht ?? "", /\[e-mailadres\]/);
});

test("backupAlarm: elke mislukte run een eigen alarm; geannuleerd telt niet; geslaagd of onbekend geeft niets", () => {
  assert.deepEqual(backupAlarm([run(44, "cancelled"), run(42, "failure")]), {
    sleutel: "backup:42",
    bericht: "De wekelijkse back-up van 2026-12-06 is mislukt (GitHub Actions, workflow backup)",
  });
  assert.equal(backupAlarm([run(43, "success"), run(42, "failure")]), null);
  assert.equal(backupAlarm([run(44, "skipped")]), null);
  assert.equal(backupAlarm(null), null);
});

test("verschil: nieuw, nog open en opgelost; een daling meldt zich niet als opgelost", () => {
  const site: Alarm = { sleutel: "site", bericht: "De site antwoordt niet" };
  const daling: Alarm = { sleutel: "health:x", bericht: "plekken met prijs daalde van 1533 naar 1400 (meer dan 2%)" };
  const backup: Alarm = { sleutel: "backup:1", bericht: "back-up mislukt" };
  assert.ok(eenmalig(daling));
  const v = verschil([site, daling], [backup, site]);
  assert.deepEqual(v.nieuw, [backup]);
  assert.deepEqual(v.open, [site]);
  assert.deepEqual(v.opgelost, []);
  assert.deepEqual(verschil(null, [site]).nieuw, [site]);
  assert.deepEqual(verschil([site], []).opgelost, [site]);
});

test("maakMail: niets te melden geeft geen mail; onderwerp telt nieuw, open en opgelost", () => {
  assert.equal(maakMail({ nieuw: [], open: [{ sleutel: "a", bericht: "a" }], opgelost: [] }, []), null);
  const m = maakMail({ nieuw: [{ sleutel: "a", bericht: "Stealth-lezer stil" }], open: [{ sleutel: "b", bericht: "Site plat" }], opgelost: [] }, ["gepubliceerde plekken: 2507"]);
  assert.equal(m?.subject, "VrijStaan: nieuw alarm (1 staan nog open)");
  assert.match(m?.text ?? "", /^Nieuw:\n- Stealth-lezer stil\n\nNog open:\n- Site plat\n\nStand nu:\n- gepubliceerde plekken: 2507/);
  assert.doesNotMatch(m?.text ?? "", /—/);
  assert.equal(maakMail({ nieuw: [], open: [], opgelost: [{ sleutel: "a", bericht: "a" }, { sleutel: "b", bericht: "b" }] }, [])?.subject, "VrijStaan: 2 alarmen opgelost");
});

test("verstuur: Resend-id bij succes; bij een fout de soort, nooit de melding met het adres van het account", async () => {
  let gezien: { url: string; init: RequestInit } | null = null;
  const goed = (async (url: string, init: RequestInit) => {
    gezien = { url, init };
    return new Response(JSON.stringify({ id: "abc" }), { status: 200 });
  }) as typeof fetch;
  const m = { apiKey: "re_proxy", from: "VrijStaan bewaking <onboarding@resend.dev>", to: "alarm@example.nl", subject: "s", text: "t", idempotencyKey: "alarm-1" };
  assert.deepEqual(await verstuur(goed, m), { kind: "sent", id: "abc" });
  assert.equal(gezien!.url, "https://api.resend.com/emails");
  assert.equal((gezien!.init.headers as Record<string, string>)["Idempotency-Key"], "alarm-1");
  assert.deepEqual(JSON.parse(String(gezien!.init.body)).to, ["alarm@example.nl"]);

  const test403 = (async () =>
    new Response(JSON.stringify({ message: "You can only send testing emails to your own email address (eigenaar@voorbeeld.nl)." }), { status: 403 })) as unknown as typeof fetch;
  const r = await verstuur(test403, m);
  assert.equal(r.kind, "mislukt");
  assert.equal("reden" in r && r.reden, "Resend gaf HTTP 403: zonder eigen domein mailt Resend alleen naar het adres van het account");
  const weg = (async () => {
    throw new TypeError("fetch failed");
  }) as unknown as typeof fetch;
  assert.deepEqual(await verstuur(weg, m), { kind: "mislukt", reden: "Resend niet bereikbaar" });
});

test("buildSql: één veilige tekst, alarmen en reden zonder e-mailadres", () => {
  const sql = buildSql({ health: null, alarmen: [{ sleutel: "site", bericht: "it's plat bij x@voorbeeld.nl" }], mail: "mislukt", nieuw: 1, opgelost: 0, reden: null });
  assert.equal(
    sql,
    `select private.alarm_schrijf('{"health":null,"alarmen":[{"sleutel":"site","bericht":"it''s plat bij [e-mailadres]"}],"mail":"mislukt","nieuw":1,"opgelost":0,"reden":null}'::jsonb);`,
  );
});

/** Nep-buitenwereld voor controleer */
function wereld(o: { gemeld?: Alarm[] | null; health?: object | Error; site?: ReturnType<typeof ok>[]; backup?: unknown; adres?: string | null; stuur?: "goed" | "fout" }) {
  const gestuurd: { to: string; subject: string; text: string; key: string }[] = [];
  const geschreven: { mail: string; nieuw: number; opgelost: number; alarmen: Alarm[]; reden?: string | null }[] = [];
  const deps = {
    lees: async () => ({ vorige_health: gezond, gemeld: o.gemeld ?? null, site: o.site ?? [ok(50), ok(40), ok(30)], adres: o.adres === undefined ? "alarm@example.nl" : o.adres }),
    health: async () => {
      if (o.health instanceof Error) throw o.health;
      return (o.health ?? gezond) as Record<string, unknown>;
    },
    backup: async () => {
      if (o.backup instanceof Error) throw o.backup;
      return (o.backup ?? null) as { id: number; conclusion: string | null; created_at: string }[] | null;
    },
    stuur: async (to: string, mail: { subject: string; text: string }, key: string) => {
      gestuurd.push({ to, ...mail, key });
      return o.stuur === "fout" ? { kind: "mislukt" as const, reden: "Resend gaf HTTP 500: fout bij Resend" } : { kind: "sent" as const, id: "x" };
    },
    schrijf: async (run: (typeof geschreven)[number]) => void geschreven.push(run),
    nu,
  };
  return { deps, gestuurd, geschreven };
}

test("controleer: alles gezond geeft geen mail, wel een vastgelegde run", async () => {
  const w = wereld({});
  const uit = await controleer(w.deps);
  assert.equal(uit.mail, "niets_nieuw");
  assert.equal(w.gestuurd.length, 0);
  assert.deepEqual(w.geschreven.map((r) => r.mail), ["niets_nieuw"]);
});

test("controleer: een stil kanaal mailt één keer; de volgende run met hetzelfde alarm niet meer; daarna 'opgelost'", async () => {
  const eerste = wereld({ health: stil });
  const uit = await controleer(eerste.deps);
  assert.equal(uit.mail, "verstuurd");
  assert.equal(eerste.gestuurd.length, 1);
  assert.match(eerste.gestuurd[0].subject, /nieuw alarm/);
  assert.match(eerste.gestuurd[0].text, /Stealth-lezer pakt werk niet op/);

  const tweede = wereld({ health: { ...stil, stealth_ready: 5 }, gemeld: uit.alarmen });
  assert.equal((await controleer(tweede.deps)).mail, "niets_nieuw");
  assert.equal(tweede.gestuurd.length, 0);

  const derde = wereld({ gemeld: uit.alarmen });
  const weg = await controleer(derde.deps);
  assert.equal(weg.mail, "verstuurd");
  assert.equal(weg.opgelost, 1);
  assert.match(derde.gestuurd[0].subject, /alarm opgelost/);
});

test("controleer: site, back-up en health() onbereikbaar worden alarmen; een back-up die niet na te kijken is niet", async () => {
  const w = wereld({ health: new Error("health() antwoordde met HTTP 503"), site: [fout(50), fout(40), fout(30)], backup: [run(7, "failure")] });
  const uit = await controleer(w.deps);
  assert.deepEqual(uit.alarmen.map((a: Alarm) => a.sleutel), ["health:onbereikbaar", "site", "backup:7"]);
  assert.match(w.gestuurd[0].subject, /3 nieuwe alarmen/);

  const x = wereld({ backup: new Error("gh: Not Found (HTTP 404)") });
  const r = await controleer(x.deps);
  assert.equal(r.alarmen.length, 0);
  assert.equal(r.notities.length, 1);
});

test("controleer: een controle die niet lukt is geen 'opgelost' (code-review): de vorige alarmen van die bron blijven", async () => {
  const eerst = await controleer(wereld({ health: stil, backup: [run(7, "failure")] }).deps);
  const w = wereld({ health: new Error("health() antwoordde met HTTP 503"), backup: new Error("gh: Server Error (HTTP 502)"), gemeld: eerst.alarmen });
  const uit = await controleer(w.deps);
  assert.equal(uit.opgelost, 0);
  assert.deepEqual(uit.verschil.nieuw.map((a: Alarm) => a.sleutel), ["health:onbereikbaar"]);
  assert.ok(uit.alarmen.some((a: Alarm) => a.sleutel === "backup:7"));
  assert.ok(uit.alarmen.some((a: Alarm) => a.sleutel.startsWith("health:Stealth-lezer")));
  // Daarna weer gezond met hetzelfde stille kanaal: alleen "health() onbereikbaar" is opgelost, geen nieuwe mail over het kanaal
  const terug = await controleer(wereld({ health: stil, backup: [run(7, "failure")], gemeld: uit.alarmen }).deps);
  assert.equal(terug.nieuw, 0);
  assert.equal(terug.opgelost, 1);
});

test("controleer: zonder adres geen mail, en na het zetten van het adres alsnog gemeld; een mislukte mail ook", async () => {
  const zonder = wereld({ health: stil, adres: null });
  const uit = await controleer(zonder.deps);
  assert.equal(uit.mail, "geen_adres");
  assert.equal(zonder.gestuurd.length, 0);
  // alarm_lees geeft als gemeld alleen een run met verstuurd of niets_nieuw: hier dus nog null
  const met = wereld({ health: stil, gemeld: null });
  assert.equal((await controleer(met.deps)).mail, "verstuurd");

  const mislukt = wereld({ health: stil, stuur: "fout" });
  const m = await controleer(mislukt.deps);
  assert.equal(m.mail, "mislukt");
  assert.equal(m.reden, "Resend gaf HTTP 500: fout bij Resend");
});

test("controleer: droog mailt en schrijft niets; ALARM_TO wint van het adres in de database", async () => {
  const droog = wereld({ health: stil });
  const d = await controleer({ ...droog.deps, droog: true });
  assert.equal(droog.gestuurd.length + droog.geschreven.length, 0);
  assert.equal(d.zouMailen, true);
  const anders = wereld({ health: stil });
  await controleer({ ...anders.deps, adres: "ander@example.nl" });
  assert.equal(anders.gestuurd[0].to, "ander@example.nl");
});

test("controleer: geschatte egress boven 4 GB per 30 dagen is een alarm en staat als regel in de mail", async () => {
  const w = wereld({});
  const hoog = await controleer({ ...w.deps, egress: async () => ({ verzoeken: 5000, bytes: 200e6 }) });
  assert.ok(hoog.alarmen.some((a) => a.sleutel === "egress" && /6,0 GB/.test(a.bericht)));
  assert.ok(hoog.regels.some((r) => r.startsWith("Supabase-egress") && /200 MB/.test(r)));
  assert.match(w.gestuurd[0].text, /Supabase-egress/);

  const laag = await controleer({ ...wereld({}).deps, egress: async () => ({ verzoeken: 3000, bytes: 40e6 }) });
  assert.ok(!laag.alarmen.some((a) => a.sleutel === "egress"));
});

test("controleer: egress niet te schatten houdt een open egress-alarm open en is een notitie", async () => {
  const open_: Alarm = { sleutel: "egress", bericht: "Supabase-egress op koers voor ±8,0 GB" };
  const w = wereld({ gemeld: [open_] });
  const uit = await controleer({ ...w.deps, egress: async () => { throw new Error("logs antwoordden met HTTP 429"); } });
  assert.ok(uit.alarmen.some((a) => a.sleutel === "egress"));
  assert.equal(uit.verschil.opgelost.length, 0);
  assert.ok(uit.notities.some((n) => /egress niet geschat: logs antwoordden met HTTP 429/.test(n)));
});
