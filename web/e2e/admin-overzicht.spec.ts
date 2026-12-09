// A1: de beheer-startpagina heeft één kop (begroeting, datum, stand) en zeven zones in vaste volgorde, elk met een h2
// en een anker in de zonenavigatie. Geen axe-meldingen, en op 390 px geen zijwaarts scrollen.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";
import { signInAdmin, SUPABASE } from "./session";

const now = Date.now();
const iso = (minAgo: number) => new Date(now - minAgo * 60_000).toISOString();

const DASHBOARD = {
  generated_at: iso(0),
  core: { published: 2500, departure: 1717, free: 640, price: 1491, goal: 0.9 },
  drafts: 1076,
  queues: [
    { key: "triage", count: 12, oldest: iso(600) },
    { key: "support", count: 2, oldest: iso(90) },
    { key: "reviews", count: 0, oldest: null },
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

const ZONES = ["Vandaag te doen", "Gezondheid", "Plekken", "Support", "Groei", "Updates", "Lancering"];

test.describe("beheer: kop en zones", () => {
  test.beforeEach(async ({ page }) => {
    await signInAdmin(page);
    await page.route(`${SUPABASE}/rest/v1/rpc/is_admin**`, (r) => r.fulfill({ json: true }));
    await page.route(`${SUPABASE}/rest/v1/user_trips**`, (r) => r.fulfill({ json: null }));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_dashboard**`, (r) => r.fulfill({ json: DASHBOARD }));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_autopilot**`, (r) => r.fulfill({ json: { generated_at: iso(0), runs: [] } }));
  });

  test("kop met begroeting, datum en stand; zeven zones in vaste volgorde", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Goede(morgen|middag|navond|nacht)$/);
    await expect(page.getByText(/^[A-Z][a-z]+dag \d{1,2} [a-z]+ \d{4}, bijgewerkt om \d{2}:\d{2}$/)).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Alles in orde" })).toBeVisible();

    await expect(page.getByRole("heading", { level: 2, name: /^(?!Status:)/ })).toHaveText(ZONES);
    const nav = page.getByRole("navigation", { name: "Zones op deze pagina" });
    await expect(nav.getByRole("link")).toHaveCount(7);
    // Teller op "Vandaag te doen" is het open werk (12 + 2)
    await expect(nav.getByRole("link", { name: /Vandaag te doen/ })).toContainText("14");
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
    const breed = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(breed).toBeLessThanOrEqual(0);
  });
});
