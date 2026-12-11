// A8: het beheer haalt admin_dashboard() één keer per paginawissel op. De shell doet de aanroep; de startpagina, de
// menutellers en de tellers op de tabbladen van Reviews lezen uit hetzelfde antwoord. Vóór A8 waren het er twee per
// pagina (shell en pagina apart).
import { expect, test } from "./fixtures";
import { signInAdmin, SUPABASE } from "./session";

const iso = (minAgo: number) => new Date(Date.now() - minAgo * 60_000).toISOString();

const DASHBOARD = {
  generated_at: iso(0),
  core: { published: 2500, departure: 1717, free: 640, price: 1491, goal: 0.9 },
  drafts: 1076,
  queues: [
    { key: "triage", count: 12, oldest: iso(600) },
    { key: "reviews", count: 3, oldest: iso(90) },
  ],
  triage_sources: {},
  incoming: [],
  apis: [],
  jobs: [],
  errors: { by_source: [], latest: [] },
  decided_24h: { approved: 0, rejected: 0 },
  activity: [],
  updates: [],
  status: { web_last: iso(60), stealth_last: null, scrape_paused: false, rem_paused_at: null, backup: null, deploy: null },
};

test.describe("beheer: één dashboard-aanroep per paginawissel", () => {
  let aanroepen = 0;

  test.beforeEach(async ({ page }) => {
    aanroepen = 0;
    await signInAdmin(page);
    await page.route(`${SUPABASE}/rest/v1/rpc/is_admin**`, (r) => r.fulfill({ json: true }));
    await page.route(`${SUPABASE}/rest/v1/user_trips**`, (r) => r.fulfill({ json: null }));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_dashboard**`, (r) => (aanroepen++, r.fulfill({ json: DASHBOARD })));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_autopilot**`, (r) => r.fulfill({ json: { generated_at: iso(0), runs: [] } }));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_github_stand**`, (r) => r.fulfill({ json: { generated_at: iso(0), opgehaald_at: null, stand: null } }));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_plekken_zone**`, (r) => r.fulfill({ status: 500, json: { message: "niet nodig in deze test" } }));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_reviews**`, (r) => r.fulfill({ json: [] }));
  });

  /** Het beheermenu: op mobiel eerst openklappen */
  async function menu(page: import("@playwright/test").Page) {
    const knop = page.getByRole("button", { name: "Menu" });
    if (await knop.isVisible()) await knop.click();
    return page.getByRole("navigation", { name: "Beheermenu" }).filter({ visible: true });
  }

  test("startpagina en menu delen één aanroep; Reviews haalt er één bij", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("region", { name: "Lancering" })).toBeVisible();
    // De menuteller komt uit hetzelfde antwoord als de startpagina
    const nav = await menu(page);
    await expect(nav.getByRole("link", { name: /Voorstellen/ })).toContainText("12");
    await page.waitForTimeout(500);
    expect(aanroepen).toBe(1);

    await nav.getByRole("link", { name: /Reviews/ }).click();
    await expect(page).toHaveURL(/\/admin\/reviews$/);
    await expect(page.getByRole("heading", { level: 1, name: "Reviews" })).toBeVisible();
    // De tabbladteller (te keuren) leest ook uit het gedeelde antwoord
    await expect(page.getByRole("group").getByRole("button", { name: /3/ }).first()).toBeVisible();
    await page.waitForTimeout(500);
    expect(aanroepen).toBe(2);
  });

  test("Vernieuwen haalt één keer opnieuw op, voor pagina en menu samen", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("region", { name: "Lancering" })).toBeVisible();
    await page.waitForTimeout(300);
    expect(aanroepen).toBe(1);
    await page.getByRole("button", { name: "Vernieuwen" }).click();
    await expect(page.getByRole("button", { name: "Vernieuwen" })).toBeEnabled();
    await page.waitForTimeout(300);
    expect(aanroepen).toBe(2);
  });
});
