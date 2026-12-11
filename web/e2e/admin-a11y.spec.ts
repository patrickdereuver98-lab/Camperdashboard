// Backlog 45: elk beheerscherm zonder axe-meldingen (WCAG 2.1 A en AA) en zonder zijwaarts scrollen, op 390 px
// (project mobile) en 1440 px (project desktop). De database is nagemaakt: tabellen geven een lege lijst, RPC's een
// lege vorm. Zo meet de spec het scherm zelf (koppen, labels, knoppen, contrast), niet de inhoud. Inhoud per zone staat
// in de specs per scherm (admin-overzicht, admin-statusbalk, admin-een-aanroep).
import AxeBuilder from "@axe-core/playwright";
import type { Page, Route } from "@playwright/test";
import { expect, test } from "./fixtures";
import { signInAdmin, SUPABASE } from "./session";

const nu = new Date().toISOString();

/** Lege antwoorden voor RPC's die een object teruggeven; alles wat hier niet staat krijgt een lege lijst */
const RPC: Record<string, unknown> = {
  is_admin: true,
  has_admin_role: true,
  admin_dashboard: {
    generated_at: nu,
    core: { published: 0, departure: 0, free: 0, price: 0, goal: 0.9 },
    drafts: 0,
    queues: [],
    triage_sources: {},
    incoming: [],
    apis: [],
    jobs: [],
    errors: { by_source: [], latest: [] },
    decided_24h: { approved: 0, rejected: 0 },
    activity: [],
    updates: [],
    status: { web_last: null, stealth_last: null, scrape_paused: false, rem_paused_at: null, backup: null, deploy: null },
  },
  admin_autopilot: { generated_at: nu, runs: [] },
  admin_github_stand: { generated_at: nu, opgehaald_at: null, stand: null },
  // RPC's met één object: null is "geen gegevens" en geeft het lege scherm (een lege lijst laat ze vallen)
  admin_overview: null,
  admin_plekken_zone: null,
  admin_groei: null,
  admin_stats: null,
  admin_pipeline: null,
  marketing_facts: null,
  marketing_traffic: null,
  user_trips: null,
};

/** Schrijfacties op tabellen per pagina: alleen kijken mag niets wijzigen */
const schrijven = new WeakMap<Page, string[]>();

/** `rijen` vult tabellen en RPC's (op naam) voor de schermen met inhoud */
async function nepDatabase(page: Page, rijen: Record<string, unknown> = {}) {
  await signInAdmin(page);
  const log: string[] = [];
  schrijven.set(page, log);
  await page.route(`${SUPABASE}/rest/v1/**`, (r: Route) => {
    const url = new URL(r.request().url());
    const rpc = url.pathname.match(/\/rest\/v1\/rpc\/([a-z_]+)/)?.[1];
    if (rpc) return r.fulfill({ json: rpc in rijen ? rijen[rpc] : rpc in RPC ? RPC[rpc] : [] });
    const tabel = url.pathname.split("/").pop() ?? "";
    const methode = r.request().method();
    // De reis van de ingelogde gebruiker synchroniseert overal (user_trips, user_expenses); dat is geen beheeractie
    if (methode !== "GET" && methode !== "HEAD" && !tabel.startsWith("user_")) log.push(`${methode} ${tabel}`);
    if (methode === "GET" && tabel in rijen) return r.fulfill({ json: rijen[tabel] });
    // `.single()` en `.maybeSingle()` vragen om één object
    const accept = r.request().headers()["accept"] ?? "";
    if (accept.includes("vnd.pgrst.object")) return r.fulfill({ status: 406, json: { code: "PGRST116", message: "0 rows" } });
    return r.fulfill({ json: [], headers: { "content-range": "*/0" } });
  });
  await page.route(`${SUPABASE}/functions/v1/**`, (r) => r.fulfill({ json: {} }));
}

/**
 * Elk scherm met zijn eigen h1. Op de kop wachten, niet op "een h1": de poortschermen van de shell ("Geen
 * beheertoegang", "Tweede stap", "Beheer is nu niet bereikbaar") hebben er ook een, en die wil axe hier niet meten.
 */
const SCHERMEN: [string, RegExp][] = [
  ["/admin", /^Goede(morgen|middag|navond|nacht)$/],
  ["/admin/datakwaliteit", /^Datakwaliteit$/],
  ["/admin/dubbelen", /^Dubbele plekken$/],
  ["/admin/faq", /^Veelgestelde vragen$/],
  ["/admin/fotos", /^Foto's$/],
  ["/admin/instellingen", /^Instellingen$/],
  ["/admin/inzendingen", /^Inzendingen$/],
  ["/admin/logs", /^Logs$/],
  ["/admin/marketing", /^Marketing$/],
  ["/admin/marketing/campagnes", /^Campagnes$/],
  ["/admin/marketing/content", /^Content$/],
  ["/admin/marketing/kalender", /^Kalender$/],
  ["/admin/marketing/studio", /^Studio$/],
  ["/admin/marketing/vindbaarheid", /^Vindbaarheid$/],
  ["/admin/mission-control", /^Mission Control$/],
  ["/admin/plekken", /^Plekken$/],
  ["/admin/reviews", /^Reviews$/],
  ["/admin/statistieken", /^Statistieken$/],
  ["/admin/support", /^Support$/],
  ["/admin/vertrektijden", /^Vertrektijden controleren$/],
];

/** Bekende meldingen die (nog) niet hersteld zijn, met reden. Leeg = alles schoon */
const UITZONDERINGEN: Record<string, string[]> = {};

/** Axe (WCAG 2.1 A en AA) zonder meldingen buiten de uitzonderingen, en niets breder dan het scherm */
async function controleer(page: Page, pad: string) {
  // Laadstaten weg (skeletten en "Laden…"), anders meet axe een half scherm
  await expect(page.locator("[aria-busy='true']")).toHaveCount(0);
  await expect(page.getByText(/^Laden…$/)).toHaveCount(0);
  await page.waitForLoadState("networkidle");

  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const gevonden = violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  expect(gevonden.filter((m) => !(UITZONDERINGEN[pad] ?? []).some((u) => m.startsWith(u)))).toEqual([]);

  // Ook body: een overflow-x: hidden op <html> verstopt anders wat breder is dan het scherm
  const breed = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth);
  expect(breed, "geen zijwaarts scrollen").toBeLessThanOrEqual(0);
  expect(schrijven.get(page) ?? [], "alleen kijken schrijft niets naar de database").toEqual([]);
}

test.beforeEach(async ({ page }, info) => {
  await page.setViewportSize(info.project.name === "mobile" ? { width: 390, height: 844 } : { width: 1440, height: 900 });
});

// Donker volgt het systeem (lib/theme.ts); de kleuren zijn andere tokens, dus contrast apart meten
for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`beheer: axe en breedte op elk scherm (${colorScheme === "light" ? "licht" : "donker"})`, () => {
    test.use({ colorScheme });
    for (const [pad, kop] of SCHERMEN) {
      test(pad, async ({ page }) => {
        await nepDatabase(page);
        await page.goto(pad);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(kop);
        await controleer(page, pad);
      });
    }
  });
}

test.describe("beheer: axe op schermen met inhoud", () => {
  // Lege lijsten laten formulieren en rijen niet zien; deze vier schermen ook met inhoud (licht)
  const dag = "2026-12-10T09:00:00Z";

  test("FAQ: formulier voor een nieuwe vraag", async ({ page }) => {
    await nepDatabase(page, {
      faq: [{ id: "f1", category: "Algemeen", question: "Wat is vrijstaan?", answer: "Overnachten met de camper.", position: 1, published: true }],
    });
    await page.goto("/admin/faq");
    await page.getByRole("button", { name: "Nieuwe vraag" }).click();
    await expect(page.getByRole("textbox").first()).toBeVisible();
    await controleer(page, "/admin/faq");
  });

  test("Support: een geopend bericht met antwoordvak", async ({ page }) => {
    const ticket = {
      id: "t1", number: 12, access_token: "x", name: "Kees", email: "kees@example.com", subject: "Vraag over een plek",
      category: "vraag", status: "open", priority: "normaal", place_id: null, created_at: dag, updated_at: dag,
    };
    await nepDatabase(page, {
      tickets: [ticket],
      ticket_messages: [{ id: "m1", ticket_id: "t1", author: "klant", body: "Mag ik daar met een hond staan?", internal: false, created_at: dag }],
    });
    await page.goto("/admin/support");
    await page.getByRole("button", { name: /Vraag over een plek/ }).click();
    await expect(page.getByPlaceholder("Je antwoord aan de klant")).toBeVisible();
    await controleer(page, "/admin/support");
  });

  test("Inzendingen: een correctie met de huidige waarden", async ({ page }) => {
    await nepDatabase(page, {
      submissions: [{
        id: "s1", kind: "correctie", place_id: "p1", payload: { departure: "11:00", note: "Bord bij de ingang" },
        contact_name: null, contact_email: null, status: "nieuw", admin_note: null, created_at: dag,
        places: { name: "Camperplaats De Wei", slug: "camperplaats-de-wei", departure: "10:00", checkout_until: null },
      }],
    });
    await page.goto("/admin/inzendingen");
    await expect(page.getByText("Camperplaats De Wei").first()).toBeVisible();
    await controleer(page, "/admin/inzendingen");
  });

  test("Reviews: een review die wacht", async ({ page }) => {
    await nepDatabase(page, {
      admin_reviews: [{
        id: "r1", author_name: "Anna", author_email: null, rating: 4, title: "Rustig", body: "Mooie plek aan het water.",
        vehicle: "camper", visited_month: "2026-11", status: "pending", created_at: dag, place_name: "Camperplaats De Wei",
        place_slug: "camperplaats-de-wei",
      }],
    });
    await page.goto("/admin/reviews");
    await expect(page.getByText("Mooie plek aan het water.")).toBeVisible();
    await controleer(page, "/admin/reviews");
  });

  test("Inloggen: het scherm zonder sessie", async ({ page }) => {
    // Geen sessie, en niets naar de echte database
    await page.route(`${SUPABASE}/**`, (r) => r.fulfill({ status: 401, json: { message: "geen sessie" } }));
    await page.goto("/admin");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Inloggen");
    await controleer(page, "/admin (inloggen)");
  });
});
