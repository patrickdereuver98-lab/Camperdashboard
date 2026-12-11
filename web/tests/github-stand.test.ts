// A5: momentopname van GitHub. Het script (CI-stand, titels zonder e-mailadres, fouten als reden, SQL veilig) en de
// leeftijd in de zone (oud na drie uur, nooit een verzonnen waarde).
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { buildSql, ciStand, dependabotTelling, haalStand, nietsOpgehaald, reden, schoon } from "../scripts/github-stand.mjs";
import { OUD_NA_MIN, regels, standLeeftijd } from "../src/lib/github-stand.ts";

const klaar = (conclusion: string | null) => ({ status: "completed", conclusion });

test("ciStand: rood wint, dan bezig, dan groen; zonder checks 'geen'", () => {
  assert.deepEqual(ciStand([klaar("success"), klaar("skipped")], [{ state: "success" }]), { ci: "groen", checks: { groen: 3, rood: 0, bezig: 0 } });
  assert.equal(ciStand([klaar("success"), { status: "in_progress", conclusion: null }], []).ci, "bezig");
  assert.equal(ciStand([klaar("failure"), { status: "queued", conclusion: null }], []).ci, "rood");
  assert.equal(ciStand([klaar("success")], [{ state: "error" }]).ci, "rood");
  assert.equal(ciStand([klaar("timed_out")], []).ci, "rood");
  assert.equal(ciStand([], [{ state: "pending" }]).ci, "bezig");
  assert.deepEqual(ciStand([], []), { ci: "geen", checks: { groen: 0, rood: 0, bezig: 0 } });
});

test("schoon haalt e-mailadressen, sleutelvormen, stuur- en richtingstekens weg en kort af", () => {
  assert.equal(schoon("Fix voor iemand@voorbeeld.nl"), "Fix voor [e-mailadres]");
  assert.equal(schoon("token ghp_abcdefghijklmnop en sk-ABCDEFGHIJKLMNOPQRSTUV"), "token [weggelaten] en [weggelaten]");
  assert.equal(schoon("claude/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9"), "claude/[weggelaten]");
  assert.equal(schoon("a\u0000b\nc\u202Ed"), "a b c d");
  assert.equal([...(schoon("x".repeat(300)) ?? "")].length, 200);
  assert.equal(schoon(null), null);
  assert.equal(schoon("claude/bouwer-20261211-14-a5-updateszone"), "claude/bouwer-20261211-14-a5-updateszone");
  assert.equal(schoon("desk-research en risk-assessment"), "desk-research en risk-assessment");
});

test("reden: Dependabot uit, HTTP-codes en geen verbinding in gewone woorden", () => {
  assert.equal(reden({ stderr: "gh: Dependabot alerts are disabled for this repository. (HTTP 403)" }), "Dependabot-meldingen staan uit in de repo");
  assert.equal(reden({ stderr: "gh: Not Found (HTTP 404)" }), "Niet gevonden op GitHub (HTTP 404)");
  assert.equal(reden({ stderr: "gh: Server Error (HTTP 502)" }), "GitHub gaf HTTP 502");
  assert.equal(reden(new Error("connect ECONNREFUSED")), "GitHub niet bereikbaar");
});

test("dependabotTelling telt per ernst, alleen wat GitHub gaf", () => {
  const a = [{ security_advisory: { severity: "high" } }, { security_vulnerability: { severity: "critical" } }, { security_advisory: { severity: "?" } }];
  assert.deepEqual(dependabotTelling(a), { open: 3, kritiek: 1, hoog: 1, middel: 0, laag: 0 });
});

test("buildSql zet de JSON als één veilige tekst in de aanroep", () => {
  const sql = buildSql({ pulls: [{ titel: "it's'); drop table x; --" }] });
  assert.equal(sql, `select private.github_stand_schrijf('{"pulls":[{"titel":"it''s''); drop table x; --"}]}'::jsonb);`);
});

/** Nep-GitHub: een pad geeft data of gooit zoals `gh api` */
function nepApi(routes: Record<string, unknown>) {
  const gevraagd: string[] = [];
  const api = (pad: string) => {
    gevraagd.push(pad);
    const hit = Object.entries(routes).find(([k]) => pad.includes(k));
    if (!hit) throw Object.assign(new Error("fout"), { stderr: "gh: Not Found (HTTP 404)" });
    const v = hit[1];
    if (v instanceof Error) throw v;
    return typeof v === "function" ? v() : v;
  };
  return { api, gevraagd };
}

test("haalStand: PR met CI, merge-stand na een tweede vraag, deploys; Dependabot uit blijft null", () => {
  let n = 0;
  const { api } = nepApi({
    "pulls?state=open": [{ number: 317, title: "T6", draft: true, head: { ref: "claude/b", sha: "abc" }, base: { ref: "acceptatie" }, user: { login: "x" }, created_at: "2026-12-11T13:13:19Z" }],
    "pulls/317": () => ({ mergeable_state: n++ ? "clean" : "unknown", additions: 484, deletions: 4 }),
    "commits/abc/check-runs": { check_runs: [klaar("success")] },
    "commits/abc/status": { statuses: [] },
    "deployments?environment=Production": [{ id: 9, sha: "2094b38e9ec3", environment: "Production", created_at: "2026-12-10T21:40:55Z" }],
    "deployments/9/statuses": [{ state: "success" }],
    "dependabot/alerts": Object.assign(new Error("403"), { stderr: "gh: Dependabot alerts are disabled for this repository. (HTTP 403)" }),
  });
  let gewacht = 0;
  const s = haalStand(api, (ms) => (gewacht += ms));
  assert.equal(gewacht, 3000);
  assert.deepEqual(s.pulls?.[0], {
    nummer: 317, titel: "T6", branch: "claude/b", basis: "acceptatie", concept: true, dependabot: false,
    aangemaakt: "2026-12-11T13:13:19Z", ci: "groen", checks: { groen: 1, rood: 0, bezig: 0 }, mergeable: "clean", toegevoegd: 484, verwijderd: 4,
  });
  assert.deepEqual(s.deploys, [{ omgeving: "Production", sha: "2094b38", at: "2026-12-10T21:40:55Z", stand: "success" }]);
  assert.deepEqual(s.dependabot, { meldingen: null, reden: "Dependabot-meldingen staan uit in de repo" });
  assert.deepEqual(s.fouten, []);
  assert.ok(!JSON.stringify(s).includes('"x"'), "geen GitHub-namen in de momentopname");
});

test("haalStand: wat mislukt blijft null met de reden, de rest gaat door", () => {
  const { api } = nepApi({
    "pulls?state=open": [{ number: 5, title: "a", head: { sha: "s" }, created_at: "2026-12-11T00:00:00Z" }],
    "dependabot/alerts": [],
  });
  const s = haalStand(api);
  assert.equal(s.deploys, null);
  assert.equal(s.pulls?.[0].mergeable, null);
  assert.equal(s.pulls?.[0].ci, null);
  assert.equal(s.pulls?.[0].toegevoegd, null);
  assert.deepEqual(s.dependabot?.meldingen, { open: 0, kritiek: 0, hoog: 0, middel: 0, laag: 0 });
  assert.deepEqual(s.fouten.map((f) => f.bron), ["pull 5", "ci 5", "deploys"]);
  assert.ok(s.fouten.every((f) => f.reden === "Niet gevonden op GitHub (HTTP 404)"));
  assert.equal(nietsOpgehaald(s), false);
  // GitHub helemaal weg: niets wegschrijven
  assert.equal(nietsOpgehaald(haalStand(nepApi({}).api)), true);
  // 40 of meer open PR's: afgekapt, en dat staat erbij
  const veel = Array.from({ length: 40 }, (_, i) => ({ number: i + 1, title: "p", head: { sha: "s" } }));
  assert.ok(haalStand(nepApi({ "pulls?state=open": veel }).api).fouten.some((f) => f.reden.includes("afgekapt")));
});

test("standLeeftijd: leesbare leeftijd, oud na drie uur", () => {
  const nu = Date.parse("2026-12-11T15:00:00Z");
  const min = (m: number) => new Date(nu - m * 60000).toISOString();
  assert.deepEqual(standLeeftijd(min(0), nu), { tekst: "bijgewerkt zojuist", oud: false });
  assert.deepEqual(standLeeftijd(min(1), nu), { tekst: "bijgewerkt 1 minuut geleden", oud: false });
  assert.deepEqual(standLeeftijd(min(12), nu), { tekst: "bijgewerkt 12 minuten geleden", oud: false });
  assert.deepEqual(standLeeftijd(min(OUD_NA_MIN), nu), { tekst: "bijgewerkt 3 uur geleden", oud: false });
  assert.deepEqual(standLeeftijd(min(OUD_NA_MIN + 1), nu), { tekst: "bijgewerkt 3 uur geleden", oud: true });
  assert.deepEqual(standLeeftijd(min(60 * 72), nu), { tekst: "bijgewerkt 3 dagen geleden", oud: true });
  // klok van de browser iets voor: nooit "over x minuten"
  assert.equal(standLeeftijd(new Date(nu + 60000).toISOString(), nu).tekst, "bijgewerkt zojuist");
});

test("regels: toegevoegd plus verwijderd, onbekend blijft null", () => {
  assert.equal(regels({ toegevoegd: 660, verwijderd: 478 }), 1138);
  assert.equal(regels({ toegevoegd: null, verwijderd: 4 }), null);
});
