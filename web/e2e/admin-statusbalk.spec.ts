// A2: statusbalk op de beheer-startpagina. Zes lampjes met kleur en reden uit admin_dashboard(); zonder bron grijs
// met "Geen gegevens". Ook op 390 px zonder zijwaarts scrollen.
import { expect, test } from "./fixtures";
import { signInAdmin, SUPABASE } from "./session";

const now = Date.now();
const iso = (minAgo: number) => new Date(now - minAgo * 60_000).toISOString();

const DASHBOARD = {
  generated_at: iso(0),
  core: { published: 2500, departure: 1717, free: 640, price: 1491, goal: 0.9 },
  drafts: 1076,
  queues: [{ key: "triage", count: 12, oldest: iso(600) }],
  triage_sources: {},
  incoming: [],
  apis: [
    { source: "site", status: "ok", at: iso(4), http: 200, ms: 312, message: null, failed_24h: 0, total_24h: 144 },
    { source: "pdok", status: "ok", at: iso(4), http: 200, ms: 95, message: null, failed_24h: 0, total_24h: 144 },
  ],
  jobs: [
    { name: "scrape", active: false, schedule: "15 seconds", last: iso(3000), last_status: "succeeded", failed_24h: 0 },
    { name: "ai-lezer", active: false, schedule: "* * * * *", last: null, last_status: null, failed_24h: 0 },
    { name: "ops-probe", active: true, schedule: "*/10 * * * *", last: iso(4), last_status: "succeeded", failed_24h: 0 },
  ],
  errors: { by_source: [{ source: "pipeline", level: "error", count: 3 }], latest: [] },
  decided_24h: { approved: 4, rejected: 1 },
  activity: [],
  updates: [],
  status: {
    web_last: iso(50 * 60),
    stealth_last: null,
    scrape_paused: true,
    rem_paused_at: "2026-12-06T22:19:00Z",
    backup: null,
    deploy: { at: iso(120), status: "ok", message: "Productie bijgewerkt" },
    alarm: { adres_ingesteld: false, laatste_run: { at: iso(30), mail: "geen_adres", nieuw: 1, opgelost: 0 }, laatste_mail: null },
  },
};

test.describe("beheer: statusbalk", () => {
  test.beforeEach(async ({ page }) => {
    await signInAdmin(page);
    await page.route(`${SUPABASE}/rest/v1/rpc/is_admin**`, (r) => r.fulfill({ json: true }));
    await page.route(`${SUPABASE}/rest/v1/user_trips**`, (r) => r.fulfill({ json: null }));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_dashboard**`, (r) => r.fulfill({ json: DASHBOARD }));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_autopilot**`, (r) => r.fulfill({ json: { generated_at: iso(0), runs: [] } }));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_github_stand**`, (r) => r.fulfill({ json: { generated_at: iso(0), opgehaald_at: null, stand: null } }));
  });

  test("zes lampjes met kleur en reden uit de database", async ({ page }) => {
    await page.goto("/admin");
    const balk = page.getByRole("region", { name: /^Status:/ });
    await expect(balk).toBeVisible();
    await expect(balk.getByRole("heading")).toHaveText("Status: 1 storing");
    const lampen = balk.getByRole("listitem");
    await expect(lampen).toHaveCount(6);
    // De kop zegt niet "Alles draait" terwijl de scraper uit staat
    await expect(page.getByRole("status").filter({ hasText: "storing" })).toHaveText("1 storing");
    await expect(lampen.nth(0)).toContainText("Site: in orde");
    await expect(lampen.nth(0)).toContainText("312 ms");
    await expect(lampen.nth(1)).toContainText("Scraper uit");
    await expect(lampen.nth(1)).toContainText("herlees-rem greep in op 6 december");
    await expect(lampen.nth(2)).toContainText("Back-up: geen gegevens");
    await expect(lampen.nth(2)).toContainText("Geen back-up gemeld in de laatste 30 dagen");
    await expect(lampen.nth(3)).toContainText("Productie bijgewerkt");
    await expect(lampen.nth(4)).toContainText("3 fouten");
    await expect(lampen.nth(4).getByRole("link")).toHaveAttribute("href", "/admin/logs");
    await expect(lampen.nth(5)).toContainText("Alarmmail: let op");
    await expect(lampen.nth(5)).toContainText("Geen adres ingesteld: er gaat geen alarmmail uit");
    // De verouderde pauze-reden van 20 november is weg; de reden komt nu uit de herlees-rem
    await expect(page.getByText("parser 47")).toHaveCount(0);
    await expect(page.getByText(/Mogelijk uitgezet door de herlees-rem/)).toBeVisible();
  });

  test("past op 390 px zonder zijwaarts scrollen", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/admin");
    await expect(page.getByRole("region", { name: /^Status:/ })).toBeVisible();
    const breed = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(breed).toBeLessThanOrEqual(0);
  });
});
