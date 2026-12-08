// A10: logboek van de autopilot. Het meldscript (SQL veilig opbouwen, geen vrije invoer) en de stand van een run.
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { buildSql, literal, parseArgs } from "../scripts/autopilot-log.mjs";
import { STIL_NA_MIN, autopilotSummary, duur, prUrl, runStand, type AutopilotRun } from "../src/lib/autopilot.ts";

test("literal verdubbelt aanhalingstekens en maakt van leeg null", () => {
  assert.equal(literal("it's"), "'it''s'");
  assert.equal(literal("'); drop table x; --"), "'''); drop table x; --'");
  assert.equal(literal(""), "null");
  assert.equal(literal(null), "null");
  assert.throws(() => literal("a\0b"), /Nul-teken/);
});

test("parseArgs: rol, stap, bericht en opties; branch is de standaard-run", () => {
  const m = parseArgs(["bouwer", "start", "A10 begonnen", "--taak", "A10 autopilot", "--pr", "#245"], "claude/bouwer-20261208-20-autopilot");
  assert.deepEqual(m, {
    run: "claude/bouwer-20261208-20-autopilot",
    rol: "bouwer",
    stap: "start",
    bericht: "A10 begonnen",
    taak: "A10 autopilot",
    branch: "claude/bouwer-20261208-20-autopilot",
    pr: 245,
  });
  assert.equal(parseArgs(["bewaker", "klaar", "", "--run", "bewaker-20261208-21"], null).run, "bewaker-20261208-21");
  assert.equal(parseArgs(["bewaker", "klaar", ""], "x").bericht, null);
});

test("parseArgs weigert onbekende rollen, stappen, opties, PR-nummers en runnamen", () => {
  assert.throws(() => parseArgs(["hacker", "start", "x"], "b"), /Onbekende rol/);
  assert.throws(() => parseArgs(["bouwer", "bezig", "x"], "b"), /Onbekende stap/);
  assert.throws(() => parseArgs(["bouwer", "start", "x", "--kleur", "rood"], "b"), /Onbekende optie/);
  assert.throws(() => parseArgs(["bouwer", "start", "x", "--pr"], "b"), /Onbekende optie/);
  assert.throws(() => parseArgs(["bouwer", "start", "x", "--pr", "0"], "b"), /PR-nummer/);
  assert.throws(() => parseArgs(["bouwer", "start", "x", "--pr", "1; drop"], "b"), /PR-nummer/);
  assert.throws(() => parseArgs(["bouwer", "start", "x", "--pr", "0x10"], "b"), /PR-nummer/);
  assert.throws(() => parseArgs(["bouwer", "start", "x", "--constructor", "y"], "b"), /Onbekende optie/);
  assert.throws(() => parseArgs(["bouwer", "start", "x"], null), /--run/);
  assert.throws(() => parseArgs(["bouwer", "start", "x", "--run", "a b'"], null), /--run/);
  assert.throws(() => parseArgs(["bouwer", "start", "x".repeat(501)], "b"), /500/);
});

test("buildSql roept alleen private.autopilot_meld aan, met elke waarde als literal", () => {
  const sql = buildSql(parseArgs(["bouwer", "mijlpaal", "PR geopend, CI 'groen'", "--pr", "12"], "claude/x"));
  assert.equal(
    sql,
    "select private.autopilot_meld('claude/x', 'bouwer', 'mijlpaal', 'PR geopend, CI ''groen''', null, 'claude/x', 12::integer);",
  );
  assert.match(buildSql(parseArgs(["planner", "start", ""], "p")), /null, null, 'p', null::integer\);$/);
});

const NOW = new Date("2026-12-08T20:30:00Z").getTime();
const run = (o: Partial<AutopilotRun>): AutopilotRun => ({
  run: "r",
  rol: "bouwer",
  taak: null,
  branch: null,
  pr: null,
  started_at: "2026-12-08T20:00:00Z",
  last_at: "2026-12-08T20:20:00Z",
  last_stap: "mijlpaal",
  last_bericht: null,
  uitkomst: null,
  stappen: [],
  ...o,
});

test("runStand: uitkomst wint; zonder uitkomst bezig tot STIL_NA_MIN minuten stilte", () => {
  assert.equal(runStand(run({}), NOW), "bezig");
  assert.equal(runStand(run({ uitkomst: "klaar" }), NOW), "klaar");
  assert.equal(runStand(run({ uitkomst: "vastgelopen", last_at: "2026-12-01T00:00:00Z" }), NOW), "vastgelopen");
  const grens = new Date(NOW - STIL_NA_MIN * 60000).toISOString();
  assert.equal(runStand(run({ last_at: grens }), NOW), "bezig");
  assert.equal(runStand(run({ last_at: new Date(NOW - (STIL_NA_MIN + 1) * 60000).toISOString() }), NOW), "stil");
});

test("autopilotSummary telt alleen de uitkomsten van vandaag", () => {
  const s = autopilotSummary(
    [
      run({ run: "a" }),
      run({ run: "b", uitkomst: "klaar" }),
      run({ run: "c", uitkomst: "klaar", last_at: "2026-12-07T23:00:00Z" }),
      run({ run: "d", uitkomst: "vastgelopen" }),
      run({ run: "e", last_at: "2026-12-08T10:00:00Z" }),
    ],
    NOW,
  );
  assert.deepEqual(s, { bezig: 1, stil: 1, klaarVandaag: 1, vastVandaag: 1 });
  assert.deepEqual(autopilotSummary([], NOW), { bezig: 0, stil: 0, klaarVandaag: 0, vastVandaag: 0 });
});

test("duur en prUrl", () => {
  assert.equal(duur("2026-12-08T20:18:00Z", NOW), "12 min");
  assert.equal(duur("2026-12-08T19:25:00Z", NOW), "1 u 05 min");
  assert.equal(duur("2026-12-08T21:00:00Z", NOW), "0 min");
  assert.equal(prUrl(245), "https://github.com/patrickdereuver98-lab/camperdashboard/pull/245");
});
