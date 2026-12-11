// Backlog 45: elk beheerscherm zonder axe-meldingen (WCAG 2.1 A en AA) en zonder zijwaarts scrollen, op 390 px
// (project mobile) en 1440 px (project desktop). De database is nagemaakt: tabellen geven een lege lijst, RPC's een
// lege vorm. Zo meet de spec het scherm zelf (koppen, labels, knoppen, contrast), niet de inhoud. Inhoud per zone staat
// in de specs per scherm (admin-overzicht, admin-statusbalk, admin-een-aanroep). Onderaan staan de zeven schermen die
// eerst alleen leeg gemeten waren, nu met een rij nep-data (backlog 61).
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

// Backlog 61: de zeven schermen die hierboven alleen leeg gemeten zijn, nu met een rij nep-data (geen echte gegevens)
for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`beheer: axe op de overige schermen met inhoud (${colorScheme === "light" ? "licht" : "donker"})`, () => {
    test.use({ colorScheme });
    const dag = "2026-12-10T09:00:00Z";

    test("Datakwaliteit: cijfers, balken en tabellen", async ({ page }) => {
      await nepDatabase(page, {
        admin_overview: {
          places: { total: 2600, published: 2500, draft: 90, hidden: 10, locked: 3, near: 40, with_website: 2400, blocked_contact: 5, blocked_facts: 20, blocked_score: 60 },
          buckets: [{ from: 0.5, count: 300 }, { from: 0.6, count: 900 }, { from: 0.7, count: 1300 }],
          coverage: { total: 2500, price: 1500, power: 1800, water: 1900, season: 800 },
          kinds: { camperplaats: 900, camping: 1600 },
          provinces: { Utrecht: 300, Friesland: 500 },
          scrape: { queued: 12, done: 2000, failed: 3, last: dag },
          osm: [{ code: "utrecht", name: "Utrecht", last_run_at: dag, busy: false }],
          support: { open_tickets: 2, pending_reviews: 1, new_submissions: 3, errors_24h: 0 },
          traffic: [{ day: "2026-12-09", views: 120, sessions: 40, searches: 15, outbound: 6 }],
          top_pages: [{ path: "/zoeken", views: 80 }],
          consent: { total: 100, analytics: 60, marketing: 10, last_30d: 20 },
        },
      });
      await page.goto("/admin/datakwaliteit");
      await expect(page.getByText("Camperplaats").first().or(page.getByText("Gepubliceerd").first())).toBeVisible();
      await controleer(page, "/admin/datakwaliteit");
    });

    test("Dubbelen: een paar met kaart en knoppen", async ({ page }) => {
      await nepDatabase(page, {
        admin_duplicate_candidates: [{
          a_id: "a1", a_slug: "de-wei", a_name: "Camperplaats De Wei", a_status: "published", a_lat: 52.09, a_lng: 5.12, a_osm: true, a_completeness: 0.8,
          b_id: "b1", b_slug: "de-wei-2", b_name: "Camperplaats Wei", b_status: "draft", b_lat: 52.0902, b_lng: 5.1202, b_osm: false, b_completeness: 0.4,
          distance_m: 20, name_similarity: 0.9,
        }],
      });
      await page.goto("/admin/dubbelen");
      await expect(page.getByText("Camperplaats De Wei").first()).toBeVisible();
      await controleer(page, "/admin/dubbelen");
    });

    test("Foto's: een foto die wacht", async ({ page }) => {
      await nepDatabase(page, {
        place_photos: [{
          id: "p1", storage_path: "x/1.jpg", width: 800, height: 600, caption: "Uitzicht", credit: "Anna", status: "pending",
          created_at: dag, user_id: null, places: { name: "Camperplaats De Wei", slug: "camperplaats-de-wei" },
        }],
      });
      await page.goto("/admin/fotos");
      await expect(page.getByText("Camperplaats De Wei").first()).toBeVisible();
      await controleer(page, "/admin/fotos");
    });

    test("Vertrektijden: een plek die gecontroleerd moet worden", async ({ page }) => {
      await nepDatabase(page, {
        places_beheer: [{
          id: "v1", slug: "de-wei", name: "Camperplaats De Wei", town: "Zeist", kind: "camperplaats", status: "published", departure: "vrij",
          times_note: "Je vertrekt wanneer je wilt", website: "https://example.com", phone: null, email: null, departure_check: null,
          departure_checked_at: null, departure_checked_by: null,
        }],
      });
      await page.goto("/admin/vertrektijden");
      await expect(page.getByText("Camperplaats De Wei").first()).toBeVisible();
      await controleer(page, "/admin/vertrektijden");
    });

    test("Logs: regels in de vier tabbladen", async ({ page }) => {
      await nepDatabase(page, {
        app_logs: [{ id: 1, ts: dag, level: "error", source: "client", message: "Testfout in het logscherm", context: { path: "/zoeken" } }],
        audit_log: [{ id: 1, ts: dag, actor_email: "beheer@example.com", action: "update", entity: "places", entity_id: "p1", details: { veld: "prijs" } }],
        ingest_runs: [{ id: 1, kind: "osm", started_at: dag, finished_at: dag, status: "ok", stats: { nieuw: 2 } }],
        consent_log: [{ id: 1, ts: dag, consent_id: "c1", analytics: true, marketing: false, version: "2026-10" }],
      });
      await page.goto("/admin/logs");
      await expect(page.getByText("Testfout in het logscherm")).toBeVisible();
      await controleer(page, "/admin/logs");
      for (const [tab, tekst] of [["Wijzigingen door beheer", "beheer@example.com"], ["Data-imports", "osm"], ["Cookietoestemming", "2026-10"]]) {
        await page.getByRole("button", { name: tab }).click();
        await expect(page.getByText(tekst).first()).toBeVisible();
        await controleer(page, "/admin/logs");
      }
    });

    test("Statistieken: tegels, reeks en lijsten", async ({ page }) => {
      await nepDatabase(page, {
        admin_stats: {
          days: 30,
          totals: { page_views: 1200, sessions: 400, searches: 150, place_views: 300, outbound: 40, websites: 25, phones: 5, routes: 30, saves: 12 },
          per_day: [{ day: "2026-12-08", page_views: 40, sessions: 15 }, { day: "2026-12-09", page_views: 55, sessions: 20 }, { day: "2026-12-10", page_views: 60, sessions: 22 }],
          top_pages: [{ path: "/zoeken", n: 300 }],
          top_searches: [{ q: "zeist", n: 12 }],
          top_places: [{ slug: "de-wei", name: "Camperplaats De Wei", views: 50, routes: 6, outbound: 3, websites: 2, phones: 1 }],
          consent: { total: 100, analytics: 60 },
        },
      });
      await page.goto("/admin/statistieken");
      await expect(page.getByText("Camperplaats De Wei").first()).toBeVisible();
      await controleer(page, "/admin/statistieken");
    });

    test("Marketing: cijfers, content van de week en budget", async ({ page }) => {
      const vandaag = new Date().toISOString().slice(0, 10);
      const rij = (n: number) => ({ date: new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), device: "alle", clicks: 10 + n, impressions: 200 + n, position: 12.3 });
      await nepDatabase(page, {
        seo_totals: Array.from({ length: 40 }, (_, n) => rij(n)),
        marketing_traffic: { sessions: 120, per_bron: [{ bron: "app", sessions: 70 }, { bron: "google", sessions: 50 }] },
        content_items: [{
          id: "c1", pillar: "app", channel: "instagram", title: "Een bericht voor deze week", body: "Tekst", hashtags: [], link: null,
          status: "klaar", planned_on: vandaag, posted_url: null, posted_at: null, facts_snapshot: null, created_by: null, created_at: dag, updated_at: dag,
        }],
        campaigns: [{ id: "k1", name: "Proefcampagne", channel: "instagram", bron: "ig", campagne: "proef", budget_eur: 100, spent_eur: 40, starts_on: null, ends_on: null, notes: null, created_at: dag }],
        marketing_facts: {
          measured_at: dag, places: 2500, provinces: [{ province: "Utrecht", places: 300 }], departure: { known: 1700, vrij: 400, uitslapers: 300, ruim: 500, vroeg: 100 },
          price: { known: 1500, free: 100, median: 18 }, facilities: { power: 1800, water: 1900, dump: 1000, dogs: 1500 }, new_7d: 5, new_30d: 30, checked_30d: 60,
          reviews: { count: 10, avg: 4.2 },
        },
      });
      await page.goto("/admin/marketing");
      await expect(page.getByText("Een bericht voor deze week")).toBeVisible();
      await controleer(page, "/admin/marketing");
    });
  });
}
