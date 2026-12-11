// A1: de beheer-startpagina heeft één kop (begroeting, datum, stand) en zeven zones in vaste volgorde, elk met een h2
// en een anker in de zonenavigatie. Geen axe-meldingen, en op 390 px geen zijwaarts scrollen.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";
import { signInAdmin, SUPABASE } from "./session";
import lancering from "../src/data/lancering.json" with { type: "json" };

const now = Date.now();
const iso = (minAgo: number) => new Date(now - minAgo * 60_000).toISOString();

const DASHBOARD = {
  generated_at: iso(0),
  core: { published: 2500, departure: 1717, free: 640, price: 1491, goal: 0.9 },
  drafts: 1076,
  queues: [
    { key: "triage", count: 12, oldest: iso(600) },
    { key: "support", count: 2, oldest: iso(12 * 24 * 60) },
    { key: "reviews", count: 0, oldest: null },
    { key: "inzendingen", count: 3, oldest: iso(3 * 24 * 60) },
  ],
  triage_sources: {},
  incoming: [{ kind: "support", at: iso(90), title: "Vraag over een plek", detail: "nieuw", source: "contact" }],
  apis: [{ source: "site", status: "ok", at: iso(4), http: 200, ms: 312, message: null, failed_24h: 0, total_24h: 144 }],
  jobs: [{ name: "ops-probe", active: true, schedule: "*/10 * * * *", last: iso(4), last_status: "succeeded", failed_24h: 0 }],
  errors: { by_source: [], latest: [] },
  decided_24h: { approved: 4, rejected: 1 },
  activity: [],
  updates: [],
  status: {
    web_last: iso(60),
    stealth_last: null,
    scrape_paused: false,
    rem_paused_at: null,
    backup: { at: iso(2 * 24 * 60), status: "ok", message: null },
    deploy: { at: iso(120), status: "ok", message: "Productie bijgewerkt" },
  },
};

// A3 deel 2: één eerdere dagstand (8 december) en het getal van nu; 1 t/m 7 december zijn niet gemeten (gat)
const telling = { gepubliceerd: 2502, concept: 1073, met_vertrekregel: 1722, zonder_prijs: 1012, verdachte_prijs: 0, dubbelen: 65 };
const PLEKKEN = {
  generated_at: iso(0),
  vandaag: "2026-12-09",
  nu: telling,
  nieuw_vandaag: 3,
  nieuw_week: 47,
  nieuw_per_dag: [
    { dag: "2026-12-04", n: 44 },
    { dag: "2026-12-09", n: 3 },
  ],
  dagstand: [{ dag: "2026-12-08", ...telling, gepubliceerd: 2490, verdachte_prijs: 70, concept: 1073 }],
  eerste_meting: "2026-12-08",
};

// A4: twee open meldingen via Meld inhoud; de oudste (10 dagen, zonder antwoord) is over de termijn van 5 werkdagen
const TICKETS = [
  { created_at: iso(10 * 24 * 60), subject: "Melding over privacy: /plek/a", status: "open", ticket_messages: [] },
  { created_at: iso(12 * 24 * 60), subject: "Melding over anders: /plek/b", status: "wacht-op-klant", ticket_messages: [{ author: "support", internal: false }] },
];

// A7: vorm van admin_groei op live (10 december, droge proef). 30 dagen begint vóór de eerste meting: geen vergelijking
const leeg = { bezoeken: 0, weergaven: 0, zoekopdrachten: 0, websites: 0, gebeld: 0, routes: 0 };
const GROEI = {
  7: {
    generated_at: iso(0), dagen: 7, grens: "2026-12-03T02:07:05Z", van: "2026-11-26T02:07:05Z",
    eerste_meting: "2026-10-12T05:39:39Z",
    nu: { ...leeg, bezoeken: 192, weergaven: 662 }, vorige: { ...leeg, bezoeken: 51, weergaven: 261 },
    toestemming: { keuzes: 1, statistieken: 1 },
  },
  30: {
    generated_at: iso(0), dagen: 30, grens: "2026-11-10T02:07:05Z", van: "2026-10-11T02:07:05Z",
    eerste_meting: "2026-10-12T05:39:39Z",
    nu: { ...leeg, bezoeken: 246, weergaven: 972, routes: 2 }, vorige: { ...leeg, bezoeken: 26, weergaven: 116, zoekopdrachten: 2, routes: 1 },
    toestemming: { keuzes: 14, statistieken: 4 },
  },
} as const;

// A5: vorm van admin_github_stand (droge proef van web/scripts/github-stand.mjs op 11 december, ingekort)
const pull = { branch: "claude/bouwer-x", basis: "acceptatie", concept: false, dependabot: false, aangemaakt: iso(120), checks: { groen: 9, rood: 0, bezig: 0 } };
const GITHUB = (minOud: number) => ({
  generated_at: iso(0),
  opgehaald_at: iso(minOud),
  stand: {
    pulls: [
      { ...pull, nummer: 317, titel: "T6 (backlog 55): herlees-portie 3", concept: true, ci: "groen", mergeable: "clean", toegevoegd: 484, verwijderd: 4 },
      { ...pull, nummer: 305, titel: "T3: opsplitsen", ci: "rood", mergeable: "dirty", toegevoegd: 660, verwijderd: 478 },
      { ...pull, nummer: 226, titel: "Bump actions/setup-node", dependabot: true, ci: "bezig", mergeable: null, toegevoegd: null, verwijderd: null },
    ],
    deploys: [{ omgeving: "Production", sha: "2094b38", at: iso(400), stand: "success" }],
    dependabot: { meldingen: null, reden: "Dependabot-meldingen staan uit in de repo" },
    fouten: [],
  },
});

const ZONES = ["Vandaag te doen", "Gezondheid", "Plekken", "Support", "Groei", "Updates", "Lancering"];

test.describe("beheer: kop en zones", () => {
  test.beforeEach(async ({ page }) => {
    await signInAdmin(page);
    await page.route(`${SUPABASE}/rest/v1/rpc/is_admin**`, (r) => r.fulfill({ json: true }));
    await page.route(`${SUPABASE}/rest/v1/user_trips**`, (r) => r.fulfill({ json: null }));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_dashboard**`, (r) => r.fulfill({ json: DASHBOARD }));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_autopilot**`, (r) => r.fulfill({ json: { generated_at: iso(0), runs: [] } }));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_github_stand**`, (r) => r.fulfill({ json: GITHUB(12) }));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_plekken_zone**`, (r) => r.fulfill({ json: PLEKKEN }));
    await page.route(`${SUPABASE}/rest/v1/tickets**`, (r) => r.fulfill({ json: TICKETS }));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_groei**`, (r) => r.fulfill({ json: GROEI[(r.request().postDataJSON()?.p_days ?? 7) as 7 | 30] }));
  });

  test("kop met begroeting, datum en stand; zeven zones in vaste volgorde", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Goede(morgen|middag|navond|nacht)$/);
    await expect(page.getByText(/^[A-Z][a-z]+dag \d{1,2} [a-z]+ \d{4}, bijgewerkt om \d{2}:\d{2}$/)).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Alles in orde" })).toBeVisible();

    await expect(page.getByRole("heading", { level: 2, name: /^(?!Status:)/ })).toHaveText(ZONES);
    const nav = page.getByRole("navigation", { name: "Zones op deze pagina" });
    await expect(nav.getByRole("link")).toHaveCount(7);
    // Teller op "Vandaag te doen" is het open werk (12 + 2 + 3)
    await expect(nav.getByRole("link", { name: /Vandaag te doen/ })).toContainText("17");
    await nav.getByRole("link", { name: "Lancering" }).click();
    await expect(page).toHaveURL(/#lancering$/);
    await expect(page.getByRole("region", { name: "Lancering" })).toContainText(/dagen tot de livegang|gaat de site live|Live sinds/);

    // Het werk staat in "Vandaag te doen", wat binnenkwam in "Support"
    await expect(page.getByRole("region", { name: "Vandaag te doen" }).getByRole("link", { name: /Voorstellen/ })).toBeVisible();
    await expect(page.getByRole("region", { name: "Support" })).toContainText("Vraag over een plek");
    await expect(page.getByRole("region", { name: "Updates" }).getByRole("heading", { name: "Wat doen de bouwers" })).toBeVisible();
  });

  test("geen axe-meldingen", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("region", { name: "Lancering" })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });

  test("past op 390 px zonder zijwaarts scrollen", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/admin");
    await expect(page.getByRole("region", { name: "Lancering" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Support" })).toContainText("te laat");
    const breed = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(breed).toBeLessThanOrEqual(0);
  });

  test("Plekken-zone: zes getallen met trend, eerlijk zonder trend, nieuw per dag", async ({ page }) => {
    let aanroepen = 0;
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_plekken_zone**`, (r) => (aanroepen++, r.fulfill({ json: PLEKKEN })));
    await page.goto("/admin");
    const zone = page.getByRole("region", { name: "Plekken" });
    const tegels = zone.getByRole("list", { name: "Plekken in getallen" }).getByRole("link");
    await expect(tegels).toHaveCount(6);
    await expect(tegels.nth(0)).toContainText("Gepubliceerd");
    await expect(tegels.nth(0)).toContainText("2.502");
    // Meer gepubliceerd is goed, minder verdachte prijzen ook; concept is geen oordeel
    await expect(tegels.nth(0)).toContainText("+12 sinds 8 december");
    await expect(tegels.nth(4)).toContainText("\u221270 sinds 8 december");
    await expect(tegels.nth(1)).toContainText("Gelijk sinds 8 december");
    await expect(tegels.nth(2)).toContainText("68,8% van gepubliceerd, doel 90%; 640 zonder vertrektijd");
    await expect(tegels.nth(0)).toContainText("2 van 14 dagen gemeten");
    await expect(zone).toContainText("3 vandaag, 47 deze week");
    await expect(zone).toContainText("47 in 14 dagen, sinds 26 november");
    // Eén aanroep per paginalading: de RPC rekent de dubbelen elke keer opnieuw
    await page.waitForTimeout(500);
    expect(aanroepen).toBe(1);
  });

  test("Plekken-zone: zonder tweede meting staat er 'Nog geen trend'", async ({ page }) => {
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_plekken_zone**`, (r) =>
      r.fulfill({ json: { ...PLEKKEN, dagstand: [{ dag: "2026-12-09", ...telling }], eerste_meting: "2026-12-09" } }),
    );
    await page.goto("/admin");
    const tegels = page.getByRole("list", { name: "Plekken in getallen" }).getByRole("link");
    await expect(tegels.first()).toContainText("Nog geen trend: eerste meting 9 december");
    await expect(tegels.first()).toContainText("1 van 14 dagen gemeten");
  });

  test("Plekken-zone: een tegel opent de gefilterde lijst", async ({ page }) => {
    await page.route(`${SUPABASE}/rest/v1/places**`, (r) => r.fulfill({ json: [], headers: { "content-range": "0-0/0" } }));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_manual_review**`, (r) => r.fulfill({ json: [] }));
    await page.goto("/admin");
    await page.getByRole("list", { name: "Plekken in getallen" }).getByRole("link", { name: /Verdachte prijzen/ }).click();
    await expect(page).toHaveURL(/\/admin\/plekken\?weergave=prijzen$/);
    await expect(page.getByRole("group", { name: "Weergave" }).getByRole("button", { name: /Verdachte prijzen/ })).toHaveAttribute("aria-pressed", "true");

    await page.goto("/admin/plekken?status=published&prijs=onbekend");
    await expect(page.getByRole("group", { name: "Status" }).getByRole("button", { name: "Online" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByLabel("Nachtprijs")).toHaveValue("onbekend");
  });

  test("Plekken-zone: lukt de trend niet, dan de kerncijfers met een melding", async ({ page }) => {
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_plekken_zone**`, (r) =>
      r.fulfill({ status: 404, json: { code: "PGRST202", message: "Could not find the function public.admin_plekken_zone without parameters" } }),
    );
    await page.goto("/admin");
    const zone = page.getByRole("region", { name: "Plekken" });
    await expect(zone).toContainText("De trend van de plekken is nog niet live in de database");
    await expect(zone).toContainText("Vertrekregel bekend");
    await expect(zone.getByRole("list", { name: "Plekken in getallen" })).toHaveCount(0);
  });

  test("Groei-zone: vijf getallen met de vorige periode, eerlijk zonder vergelijking", async ({ page }) => {
    const dagen: number[] = [];
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_groei**`, (r) => {
      const d = r.request().postDataJSON()?.p_days as 7 | 30;
      dagen.push(d);
      return r.fulfill({ json: GROEI[d] });
    });
    await page.goto("/admin");
    const zone = page.getByRole("region", { name: "Groei" });
    const tegels = zone.getByRole("list", { name: "Groei over de laatste 7 dagen" }).getByRole("link");
    await expect(tegels).toHaveCount(5);
    await expect(tegels.nth(0)).toContainText("Bezoeken");
    await expect(tegels.nth(0)).toContainText("192");
    await expect(tegels.nth(0)).toContainText("+141 (+276%) tegen de vorige 7 dagen (51)");
    await expect(tegels.nth(3)).toContainText("Doorkliks");
    await expect(tegels.nth(3)).toContainText("Gelijk aan de vorige 7 dagen");
    await expect(zone).toContainText("Cookiebalk in deze periode: 1 van 1 keuze met statistieken aan.");
    expect(dagen).toEqual([7]);

    // 30 dagen: de vorige periode begint vóór de eerste meting, dus geen vergelijking (nooit een verzonnen 0)
    await zone.getByRole("group", { name: "Periode voor de groeicijfers" }).getByRole("button", { name: "30 dagen" }).click();
    const tegels30 = zone.getByRole("list", { name: "Groei over de laatste 30 dagen" }).getByRole("link");
    await expect(tegels30.nth(0)).toContainText("246");
    await expect(tegels30.nth(0)).toContainText("Geen vergelijking: gemeten sinds 12 oktober");
    await expect(tegels30.nth(3)).toContainText("Geen vergelijking: gemeten sinds 7 november");
    expect(dagen).toEqual([7, 30]);
    await tegels30.nth(0).click();
    await expect(page).toHaveURL(/\/admin\/statistieken$/);
  });

  test("Groei-zone: zonder bezoek een lege staat, zonder RPC de reden en de links", async ({ page }) => {
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_groei**`, (r) => r.fulfill({ json: { ...GROEI[7], nu: leeg, vorige: leeg, toestemming: { keuzes: 0, statistieken: 0 } } }));
    await page.goto("/admin");
    const zone = page.getByRole("region", { name: "Groei" });
    await expect(zone).toContainText("Nog geen bezoek gemeten");
    await expect(zone).toContainText("In de laatste 14 dagen is niets geteld.");
    await expect(zone.getByRole("list", { name: /Groei over/ })).toHaveCount(0);

    await page.route(`${SUPABASE}/rest/v1/rpc/admin_groei**`, (r) =>
      r.fulfill({ status: 404, json: { code: "PGRST202", message: "Could not find the function public.admin_groei(p_days) in the schema cache" } }),
    );
    await page.reload();
    await expect(zone).toContainText("De groeicijfers zijn nog niet live in de database (migratie 20261210030000).");
    await expect(zone.getByRole("link", { name: /Statistieken/ })).toBeVisible();
  });

  test("Support-zone: per soort aantal en oudste, 'te laat' alleen bij meldingen", async ({ page }) => {
    let vraag = "";
    let vragen = 0;
    await page.route(`${SUPABASE}/rest/v1/tickets**`, (r) => ((vraag = r.request().url()), vragen++, r.fulfill({ json: TICKETS })));
    await page.goto("/admin");
    const zone = page.getByRole("region", { name: "Support" });
    const rijen = zone.locator("section", { has: page.getByRole("heading", { name: "Per soort" }) }).getByRole("link");
    await expect(rijen).toHaveCount(5);
    await expect(rijen.nth(0)).toContainText("Vragen en meldingen");
    await expect(rijen.nth(0)).toContainText("1 te laat");
    await expect(rijen.nth(0)).toContainText("1 melding zonder antwoord, oudste 10 dagen geleden · antwoord binnen 5 werkdagen");
    await expect(rijen.nth(1)).toContainText("Inzendingen");
    await expect(rijen.nth(1)).toContainText("Oudste 3 dagen geleden");
    // Reviews leeg; foto's niet in de wachtrijen: een streep, geen verzonnen nul
    await expect(rijen.nth(2)).toContainText("Wachten op moderatie");
    await expect(rijen.nth(3)).toContainText("Geen telling in het dashboard");
    await expect(zone.getByText("te laat")).toHaveCount(1);
    // Alleen open meldingen van het formulier Meld inhoud
    expect(decodeURIComponent(vraag).replaceAll("+", " ")).toContain("subject=like.Melding over %");
    expect(decodeURIComponent(vraag).replaceAll("+", " ")).toContain("status=in.(open,in-behandeling,wacht-op-klant)");
    // Zonenavigatie telt het open support-werk (2 + 0 + 3 + 12)
    await expect(page.getByRole("navigation", { name: "Zones op deze pagina" }).getByRole("link", { name: /Support/ })).toContainText("17");
    // Vernieuwen haalt ook de meldingen opnieuw op (nieuwe generated_at), anders oude antwoorden tegen een nieuwe tijd
    const voor = vragen;
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_dashboard**`, (r) => r.fulfill({ json: { ...DASHBOARD, generated_at: new Date().toISOString() } }));
    await page.getByRole("button", { name: "Vernieuwen" }).click();
    await expect.poll(() => vragen).toBeGreaterThan(voor);
    await expect(rijen.nth(0)).toContainText("1 te laat");
    await rijen.nth(0).click();
    await expect(page).toHaveURL(/\/admin\/support$/);
  });

  test("Support-zone: lukt de vraag naar meldingen niet, dan geen termijn maar de reden", async ({ page }) => {
    await page.route(`${SUPABASE}/rest/v1/tickets**`, (r) => r.fulfill({ status: 500, json: { message: "kapot" } }));
    await page.goto("/admin");
    const zone = page.getByRole("region", { name: "Support" });
    await expect(zone).toContainText("Termijn van meldingen niet op te halen");
    await expect(zone.getByText("te laat")).toHaveCount(0);
    await expect(zone).toContainText("Vraag over een plek");
  });
  test("Lancering-zone: voortgang per fase en besluiten uit lancering.json, niets handgetypt", async ({ page }) => {
    await page.goto("/admin");
    const zone = page.getByRole("region", { name: "Lancering" });
    const fasen = zone.locator("li[data-fase]");
    await expect(fasen).toHaveCount(lancering.fasen.length);
    const eerste = lancering.fasen[0];
    await expect(fasen.first()).toContainText(eerste.titel);
    const totaal = lancering.fasen.reduce((a, f) => a + f.klaar + f.bezig + f.open, 0);
    const klaar = lancering.fasen.reduce((a, f) => a + f.klaar, 0);
    await expect(zone).toContainText(`${klaar} van ${totaal} onderdelen klaar`);
    await expect(zone).toContainText(`${lancering.besluiten.length} open`);
    for (const id of lancering.eerst) await expect(zone.getByText(id, { exact: true })).toBeVisible();
    await expect(zone.getByRole("link", { name: /Besluiten en taken/ })).toHaveAttribute("href", /docs\/backlog\.md$/);
  });

  test("Updates-zone: GitHub-stand met leeftijd, CI, merge-stand en regels; oud is grijs; zonder stand leeg", async ({ page }) => {
    await page.goto("/admin");
    const gh = page.getByRole("region", { name: "Updates" }).locator("section").filter({ has: page.getByRole("heading", { name: "GitHub" }) });
    await expect(gh).toContainText("bijgewerkt 12 minuten geleden");
    await expect(gh.getByRole("heading", { name: "Open PR's (3)" })).toBeVisible();
    await expect(gh.getByRole("link", { name: "#317" })).toHaveAttribute("href", /\/pull\/317$/);
    await expect(gh).toContainText("kan gemerged worden");
    await expect(gh).toContainText("(488 regels)");
    await expect(gh).toContainText("conflict met de basis");
    await expect(gh).toContainText("1.138 regels, boven 800");
    // Wat GitHub niet gaf, blijft leeg met een woord, nooit een getal
    await expect(gh).toContainText("regels onbekend");
    await expect(gh).toContainText("merge-stand onbekend");
    await expect(gh).toContainText("Meldingen: Dependabot-meldingen staan uit in de repo. Open PR's van Dependabot: 1.");
    await expect(gh).toContainText("2094b38");
    await expect(gh.locator("[data-oud]")).toHaveCount(0);

    await page.route(`${SUPABASE}/rest/v1/rpc/admin_github_stand**`, (r) => r.fulfill({ json: GITHUB(60 * 5) }));
    await page.reload();
    await expect(gh).toContainText("bijgewerkt 5 uur geleden (oud)");
    await expect(gh.locator("[data-oud]")).toHaveClass(/grayscale/);

    await page.route(`${SUPABASE}/rest/v1/rpc/admin_github_stand**`, (r) => r.fulfill({ json: { generated_at: iso(0), opgehaald_at: null, stand: null } }));
    await page.reload();
    await expect(gh).toContainText("Nog geen momentopname");
    await expect(gh).not.toContainText("bijgewerkt");
  });
});
