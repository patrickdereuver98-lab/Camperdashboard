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

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`beheer: axe op schermen met inhoud (${colorScheme === "light" ? "licht" : "donker"})`, () => {
    test.use({ colorScheme });
    // Lege lijsten laten formulieren en rijen niet zien; deze schermen ook met inhoud, in licht en donker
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

    // Backlog 61: de zeven schermen die tot nu toe alleen leeg gemeten waren. Alles is nep-data (example.com, verzonnen
    // namen), geen echte gegevens. Elk scherm wacht op een stukje inhoud, zodat axe de rijen, knoppen en tabellen meet.
    const dagGeleden = (n: number) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);

    test("Datakwaliteit: cijfers, balken, bezoek en provincies", async ({ page }) => {
      await nepDatabase(page, {
        admin_overview: {
          places: { total: 2400, published: 1800, draft: 500, hidden: 100, locked: 3, near: 120, with_website: 1500, blocked_contact: 40, blocked_facts: 90, blocked_score: 200 },
          buckets: [{ from: 0.5, count: 300 }, { from: 0.6, count: 500 }, { from: 0.7, count: 1300 }],
          coverage: { total: 2400, price: 1200, power: 1500, water: 1400, dump_station: 900, toilet: 700, shower: 500, wifi: 300, dogs: 1100, capacity: 1000, season: 800, photos: 1600, description: 2000, phone: 1300 },
          kinds: { camperplaats: 1800 },
          provinces: { Gelderland: 300, Friesland: 250 },
          scrape: { queued: 12, done: 1400, failed: 30, last: dag },
          osm: [{ code: "GE", name: "Gelderland", last_run_at: dag, busy: false }, { code: "FR", name: "Friesland", last_run_at: null, busy: true }],
          support: { open_tickets: 2, pending_reviews: 1, new_submissions: 3, errors_24h: 0 },
          traffic: [{ day: dagGeleden(1), views: 120, sessions: 40, searches: 15, outbound: 8 }],
          top_pages: [{ path: "/zoeken", views: 300 }],
          consent: { total: 90, analytics: 60, marketing: 20, last_30d: 30 },
        },
      });
      await page.goto("/admin/datakwaliteit");
      await expect(page.getByText("OpenStreetMap-import per provincie")).toBeVisible();
      await expect(page.getByRole("cell", { name: "120" })).toBeVisible();
      await controleer(page, "/admin/datakwaliteit");
    });

    test("Dubbelen: een mogelijk dubbel paar met kaart", async ({ page }) => {
      const kant = (s: "a" | "b", naam: string, lat: number) => ({
        [`${s}_id`]: `d-${s}`, [`${s}_slug`]: `camperplaats-${s}`, [`${s}_name`]: naam, [`${s}_status`]: "published",
        [`${s}_lat`]: lat, [`${s}_lng`]: 5.9, [`${s}_osm`]: s === "b", [`${s}_completeness`]: s === "a" ? 0.8 : 0.5,
      });
      await nepDatabase(page, {
        admin_duplicate_candidates: [{ ...kant("a", "Camperplaats De Wei", 52.1), ...kant("b", "Camperplaats de Wei", 52.1003), distance_m: 35, name_similarity: 0.95 }],
      });
      // De kaartstijl staat lokaal; tegels, lettertypes en reliëf van openfreemap niet ophalen (geen extern netwerk)
      await page.route("https://tiles.openfreemap.org/**", (r) => r.fulfill({ status: 404, body: "" }));
      await page.goto("/admin/dubbelen");
      await expect(page.getByText("Camperplaats de Wei").first()).toBeVisible();
      // Een vaste kaartstaat: geladen (met lege tegels), niet halverwege
      await expect(page.getByText("Kaart laden…")).toHaveCount(0);
      await expect(page.locator(".maplibregl-canvas")).toBeVisible();
      await controleer(page, "/admin/dubbelen");
    });

    test("Foto's: een foto die wacht, met de score van de inzender", async ({ page }) => {
      // Een pixel als foto, zodat er niets naar de echte opslag gaat
      await page.route(`${SUPABASE}/storage/v1/**`, (r) =>
        r.fulfill({ contentType: "image/gif", body: Buffer.from("R0lGODlhAQABAAAAACw=", "base64") }),
      );
      await nepDatabase(page, {
        place_photos: [{
          id: "f1", storage_path: "nep/foto.jpg", width: 1600, height: 1200, caption: "Uitzicht over het water", credit: "Anna",
          status: "pending", created_at: dag, user_id: "u1", places: { name: "Camperplaats De Wei", slug: "camperplaats-de-wei" },
        }],
        user_trust_many: { u1: { approved: 3, rejected: 0, pending: 1, score: 1, trusted: true } },
      });
      await page.goto("/admin/fotos");
      await expect(page.getByText("3 goedgekeurd, 0 afgewezen, vertrouwd")).toBeVisible();
      await controleer(page, "/admin/fotos");
    });

    test("Vertrektijden: een plek om te controleren", async ({ page }) => {
      await nepDatabase(page, {
        places_beheer: [{
          id: "v1", slug: "camperplaats-de-wei", name: "Camperplaats De Wei", town: "Ergens", kind: "camperplaats", status: "published",
          departure: "vrij", times_note: "Geen vaste vertrektijd", website: "https://example.com", phone: "0123 456 789",
          email: "info@example.com", departure_check: null, departure_checked_at: null, departure_checked_by: null,
        }],
        places: [{ departure_check: null }, { departure_check: "bevestigd" }],
      });
      await page.goto("/admin/vertrektijden");
      await expect(page.getByText("Camperplaats De Wei")).toBeVisible();
      await controleer(page, "/admin/vertrektijden");
    });

    test("Logs: elke soort log met een regel", async ({ page }) => {
      await nepDatabase(page, {
        app_logs: [{ id: 1, ts: dag, level: "error", source: "api/places", message: "Time-out bij het laden", context: { pad: "/zoeken" } }],
        audit_log: [{ id: 2, ts: dag, actor_email: "beheer@example.com", action: "update", entity: "places", entity_id: "p1", details: { veld: "price" } }],
        ingest_runs: [{ id: 3, kind: "osm", started_at: dag, finished_at: dag, status: "ok", stats: { nieuw: 2 } }],
        consent_log: [{ id: 4, ts: dag, consent_id: "abcdef1234567890", analytics: true, marketing: false, version: "2" }],
      });
      await page.goto("/admin/logs");
      const tabs: [string, string][] = [
        ["Systeem en fouten", "Time-out bij het laden"],
        ["Wijzigingen door beheer", "beheer@example.com"],
        ["Data-imports", "osm"],
        ["Cookietoestemming", "versie 2"],
      ];
      for (const [tab, tekst] of tabs) {
        await page.getByRole("group", { name: "Soort log" }).getByRole("button", { name: tab }).click();
        await expect(page.getByText(tekst, { exact: true })).toBeVisible();
        // Het uitklapblok met de context open, zodat axe ook het <pre>-blok meet (toestemming heeft er geen)
        if (tab !== "Cookietoestemming") await page.getByText("Details", { exact: true }).click();
        await controleer(page, `/admin/logs (${tab})`);
      }
    });

    test("Statistieken: tegels, grafiek en de lijsten", async ({ page }) => {
      await nepDatabase(page, {
        admin_stats: {
          days: 30,
          totals: { page_views: 900, sessions: 300, searches: 120, place_views: 400, outbound: 50, websites: 30, phones: 5, routes: 40, saves: 25 },
          per_day: [{ day: dagGeleden(2), page_views: 40, sessions: 12 }, { day: dagGeleden(1), page_views: 55, sessions: 20 }],
          top_pages: [{ path: "/zoeken", n: 200 }],
          top_searches: [{ q: "Giethoorn", n: 14 }],
          top_places: [{ slug: "camperplaats-de-wei", name: "Camperplaats De Wei", views: 80, routes: 9, outbound: 6, websites: 4, phones: 1 }],
          consent: { total: 90, analytics: 60 },
        },
      });
      await page.goto("/admin/statistieken");
      await expect(page.getByRole("link", { name: "Camperplaats De Wei" })).toBeVisible();
      await expect(page.getByRole("cell", { name: "Giethoorn" })).toBeVisible();
      await controleer(page, "/admin/statistieken");
    });

    test("Marketing: Google, bronnen, content, budget en feitenbank", async ({ page }) => {
      await nepDatabase(page, {
        seo_totals: [
          { date: dagGeleden(40), device: "alle", clicks: 10, impressions: 400, position: 14.2 },
          { date: dagGeleden(2), device: "alle", clicks: 25, impressions: 700, position: 11.5 },
        ],
        marketing_traffic: { sessions: 300, per_bron: [{ bron: "app", sessions: 40 }, { bron: "nieuwsbrief", sessions: 20 }] },
        content_items: [{
          id: "c1", pillar: "tips", channel: "instagram", title: "Vijf plekken zonder vertrektijd", body: "", hashtags: [], link: null,
          status: "klaar", planned_on: dagGeleden(-2), posted_url: null, posted_at: null, facts_snapshot: null, created_by: null, created_at: dag,
        }],
        campaigns: [{ id: "k1", name: "Flyer", channel: "flyer", bron: "flyer", campagne: "winter", budget_eur: 100, spent_eur: 30, starts_on: null, ends_on: null, notes: null, created_at: dag }],
        marketing_facts: {
          measured_at: dag, places: 1800, provinces: [{ province: "Gelderland", places: 300 }],
          departure: { known: 1200, vrij: 40, uitslapers: 300, ruim: 500, vroeg: 100 }, price: { known: 1000, free: 200, median: 15 },
          facilities: { power: 1500, water: 1400, dump: 900, dogs: 1100 }, new_7d: 5, new_30d: 30, checked_30d: 400, reviews: { count: 20, avg: 4.2 },
        },
      });
      await page.goto("/admin/marketing");
      await expect(page.getByText("Vijf plekken zonder vertrektijd")).toBeVisible();
      await expect(page.getByRole("progressbar", { name: "Budget" })).toBeVisible();
      await expect(page.getByText("Klikken", { exact: true })).toBeVisible();
      await expect(page.getByText("nieuwsbrief", { exact: true })).toBeVisible();
      await expect(page.getByText("Met bekende vertrektijd", { exact: true })).toBeVisible();
      await controleer(page, "/admin/marketing");
    });

    test("Inloggen: het scherm zonder sessie", async ({ page }) => {
      // Geen sessie, en niets naar de echte database
      await page.route(`${SUPABASE}/**`, (r) => r.fulfill({ status: 401, json: { message: "geen sessie" } }));
      await page.goto("/admin");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Inloggen");
      await controleer(page, "/admin (inloggen)");
    });
  });
}
