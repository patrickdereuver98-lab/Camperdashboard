// A4: termijn van meldingen via Meld inhoud ("uiterlijk binnen 5 werkdagen"). Werkdagen in Nederlandse tijd, weekend
// telt niet, een melding met antwoord is nooit te laat, en andere tickets krijgen geen termijn.
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { SUPPORT_SOORTEN, feestdagen, isMelding, isTeLaat, meldingStand, nlDatum, uitersteDatum, type MeldingTicket } from "../src/lib/admin-termijn.ts";

const t = (iso: string) => Date.parse(iso);

test("datum in Nederlandse tijd, ook rond middernacht UTC", () => {
  assert.equal(nlDatum(t("2026-12-09T22:59:00Z")), "2026-12-09");
  assert.equal(nlDatum(t("2026-12-09T23:00:00Z")), "2026-12-10");
  assert.equal(nlDatum(t("2026-07-01T22:30:00Z")), "2026-07-02"); // zomertijd, UTC+2
});

test("uiterste dag is de vijfde werkdag na de dag van binnenkomst", () => {
  // maandag 7 december → maandag 14 december
  assert.equal(uitersteDatum(t("2026-12-07T09:00:00Z")), "2026-12-14");
  // woensdag 9 december → woensdag 16 december
  assert.equal(uitersteDatum(t("2026-12-09T15:00:00Z")), "2026-12-16");
  // vrijdag 11 december → vrijdag 18 december
  assert.equal(uitersteDatum(t("2026-12-11T10:00:00Z")), "2026-12-18");
  // zaterdag 12 en zondag 13 december → vrijdag 18 december
  assert.equal(uitersteDatum(t("2026-12-12T10:00:00Z")), "2026-12-18");
  assert.equal(uitersteDatum(t("2026-12-13T10:00:00Z")), "2026-12-18");
  // zondag 23:30 UTC is al maandag in Amsterdam → maandag erna
  assert.equal(uitersteDatum(t("2026-12-13T23:30:00Z")), "2026-12-21");
  // over de jaargrens: 1 januari telt niet → donderdag 7 januari
  assert.equal(uitersteDatum(t("2026-12-30T10:00:00Z")), "2027-01-07");
  // rond Kerst: binnen woensdag 23 december; vrijdag 25 december telt niet (24, 28, 29, 30, 31) → donderdag 31 december
  assert.equal(uitersteDatum(t("2026-12-23T10:00:00Z")), "2026-12-31");
});

test("feestdagen: Nieuwjaar, tweede paasdag, Koningsdag, Hemelvaart, tweede pinksterdag en Kerst", () => {
  // Pasen 2027 is 28 maart
  assert.deepEqual([...feestdagen(2027)].sort(), ["2027-01-01", "2027-03-29", "2027-04-27", "2027-05-06", "2027-05-17", "2027-12-25", "2027-12-26"]);
  // Pasen 2026 is 5 april; Koningsdag 2025 viel op zondag → 26 april
  assert.ok(feestdagen(2026).has("2026-04-06"));
  assert.ok(feestdagen(2026).has("2026-05-14"));
  assert.ok(feestdagen(2025).has("2025-04-26"));
});

test("te laat pas de dag na de uiterste dag, en nooit met antwoord", () => {
  const binnen = t("2026-12-07T09:00:00Z"); // uiterste dag 14 december
  assert.equal(isTeLaat(binnen, t("2026-12-14T22:59:00Z"), false), false); // 23:59 op de 14e
  assert.equal(isTeLaat(binnen, t("2026-12-14T23:00:00Z"), false), true); // 00:00 op de 15e
  assert.equal(isTeLaat(binnen, t("2026-12-20T12:00:00Z"), true), false);
  assert.equal(isTeLaat(Number.NaN, t("2026-12-20T12:00:00Z"), false), false);
});

test("alleen het onderwerp van het formulier Meld inhoud telt als melding", () => {
  assert.equal(isMelding("Melding over privacy: https://vrijstaan.nl/plek/x"), true);
  assert.equal(isMelding("Vraag over een plek"), false);
  assert.equal(isMelding("melding over iets"), false);
  assert.equal(isMelding(null), false);
});

test("stand van de meldingen: open, zonder antwoord, te laat en de oudste", () => {
  const now = t("2026-12-16T10:00:00Z"); // woensdag
  const tickets: MeldingTicket[] = [
    // te laat: binnen 7 december, uiterste dag 14 december, geen antwoord
    { created_at: "2026-12-07T09:00:00Z", subject: "Melding over privacy: /plek/a", status: "open", ticket_messages: [] },
    // beantwoord, dus niet te laat ondanks de leeftijd
    { created_at: "2026-12-01T09:00:00Z", subject: "Melding over auteursrecht: /plek/b", status: "wacht-op-klant", ticket_messages: [{ author: "support", internal: false }] },
    // alleen een interne notitie: nog geen antwoord, binnen de termijn (uiterste dag 17 december)
    { created_at: "2026-12-10T09:00:00Z", subject: "Melding over anders: /plek/c", status: "in-behandeling", ticket_messages: [{ author: "support", internal: true }, { author: "klant", internal: false }] },
    // gesloten en geen melding: tellen niet mee
    { created_at: "2026-11-01T09:00:00Z", subject: "Melding over illegale inhoud: /plek/d", status: "gesloten", ticket_messages: [] },
    { created_at: "2026-11-01T09:00:00Z", subject: "Vraag", status: "open", ticket_messages: null },
  ];
  assert.deepEqual(meldingStand(tickets, now), { open: 3, onbeantwoord: 2, teLaat: 1, oudsteOnbeantwoord: "2026-12-07T09:00:00Z" });
  assert.deepEqual(meldingStand([], now), { open: 0, onbeantwoord: 0, teLaat: 0, oudsteOnbeantwoord: null });
});

test("de zone toont vijf soorten met een wachtrij uit admin_dashboard en een beheerscherm", () => {
  assert.deepEqual(
    SUPPORT_SOORTEN.map((s) => s.key),
    ["support", "inzendingen", "reviews", "fotos", "triage"],
  );
  for (const s of SUPPORT_SOORTEN) assert.match(s.href, /^\/admin\//);
});
