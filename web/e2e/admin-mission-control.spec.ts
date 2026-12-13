// 30b (backlog): admin/mission-control is opgesplitst in Triage Inbox, Kandidaten, Logboeken en Updates. Deze spec legt
// vast dat het scherm hetzelfde werkt: elk tabblad leest zijn tabel, de knoppen roepen dezelfde database-aanroep, axe 0 en
// op 390 px geen zijwaarts scrollen van de pagina (de tabellen scrollen binnen hun eigen kader).
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { signInAdmin, SUPABASE } from "./session";

const PLEK = { name: "Camperplaats De Proef", slug: "de-proef" };
const UPDATES = [
  {
    id: "u1",
    field_changed: "departure",
    old_value: null,
    new_value: "12:00",
    source: "ai-lezer",
    submission_id: null,
    owner_reply_id: null,
    reading_id: "r1",
    quote: "Vertrek voor 12.00 uur",
    source_url: "https://example.com/faq",
    ai_score: 82,
    ai_advice: "Citaat gaat over campers.",
    created_at: new Date(Date.now() - 2 * 864e5).toISOString(),
    places: PLEK,
  },
];
const KANDIDATEN = [
  {
    id: 7,
    title: "Omgevingsvergunning camperplaats Dorpsstraat",
    url: "https://example.com/bekendmaking",
    authority: "Zeist",
    doc_type: "omgevingsvergunning",
    street: "Dorpsstraat 1",
    postcode: "3701 AA",
    town: "Zeist",
    published_on: "2026-12-01",
    lat: 52.09,
    lng: 5.23,
    nearest_m: 1500,
    status: "nieuw",
    places: PLEK,
  },
];
const LOGS = [
  { id: 2, ts: "2026-12-10T08:10:00Z", kind: "api", source: "site", status: "ok", message: null, http_status: 200, duration_ms: 312 },
  { id: 1, ts: "2026-12-10T08:00:00Z", kind: "cron", source: "ops-probe", status: "failed", message: "time-out", http_status: null, duration_ms: null },
];
const DEPS = [
  {
    id: "d1",
    package_name: "maplibre-gl",
    version_from: "6.20.0",
    version_to: "6.21.0",
    update_type: "minor",
    category: "aanbevolen",
    ai_advice: "Veilig om samen te voegen.",
    ai_model: null,
    status: "pending_review",
    pr_url: "https://github.com/example/repo/pull/1",
    updated_at: "2026-12-10T07:00:00Z",
  },
];

// A9: Triage Inbox en Kandidaten tonen het aantal uit admin_dashboard() achter de naam
const tabblad = (page: Page, naam: string) =>
  page.getByRole("group", { name: "Onderdeel" }).getByRole("button", { name: new RegExp(`^${naam}( \\d+)?$`) });

async function mock(page: Page) {
  await signInAdmin(page);
  await page.route(`${SUPABASE}/rest/v1/rpc/is_admin**`, (r) => r.fulfill({ json: true }));
  await page.route(`${SUPABASE}/rest/v1/rpc/has_admin_role**`, (r) => r.fulfill({ json: true }));
  await page.route(`${SUPABASE}/rest/v1/updates_queue**`, (r) => r.fulfill({ json: UPDATES }));
  await page.route("**/api/admin/triage-advies", (r) =>
    r.fulfill({ json: { advies: { u1: { advies: "goedkeuren na blik", reden: "het citaat staat letterlijk in de bewaarde tekst", bewijs: "Vertrek voor 12.00 uur" } } } }),
  );
  await page.route(`${SUPABASE}/rest/v1/discovery_candidates**`, (r) =>
    r.request().method() === "PATCH" ? r.fulfill({ status: 204 }) : r.fulfill({ json: r.request().url().includes("status=eq.nieuw") ? KANDIDATEN : [] }),
  );
  await page.route(`${SUPABASE}/rest/v1/admin_logs**`, (r) => r.fulfill({ json: LOGS }));
  await page.route(`${SUPABASE}/rest/v1/dependency_updates**`, (r) => r.fulfill({ json: DEPS }));
}

// Bekend en buiten deze taak: de gele Badge (`bg-ember-tint text-ember` in admin/ui.tsx) haalt 3,7:1 in plaats van 4,5:1.
// Hij staat in 17 beheerschermen; herstel hoort bij backlog 45 (axe op alle beheerroutes), niet in 30b (niet in ui.tsx).
const BEKEND = ["Updates color-contrast: .text-ember"];

test.describe("beheer: Mission Control", () => {
  test.beforeEach(async ({ page }) => mock(page));

  test("Triage Inbox toont het voorstel met citaat en bron, en Accepteer roept admin_apply_update", async ({ page }) => {
    const calls: string[] = [];
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_apply_update**`, (r) => {
      calls.push(r.request().postData() ?? "");
      return r.fulfill({ json: null });
    });
    await page.goto("/admin/mission-control");
    await expect(page.getByRole("heading", { name: "Mission Control" })).toBeVisible();
    await expect(page.getByText("1 open.", { exact: false })).toBeVisible();
    const row = page.getByRole("row", { name: /Camperplaats De Proef/ });
    await expect(row.getByText("ai-lezer")).toBeVisible();
    await expect(row.getByText("12:00")).toBeVisible();
    await expect(row.getByText("“Vertrek voor 12.00 uur”")).toBeVisible();
    await expect(row.getByRole("link", { name: "bron" })).toHaveAttribute("href", "https://example.com/faq");
    await expect(row.getByText("82")).toBeVisible();
    await row.getByRole("button", { name: "Accepteer" }).click();
    await expect.poll(() => calls).toEqual([JSON.stringify({ p_id: "u1" })]);
  });

  test("Triage Inbox toont het advies per voorstel en filtert op advies en leeftijd", async ({ page }) => {
    await page.goto("/admin/mission-control");
    const row = page.getByRole("row", { name: /Camperplaats De Proef/ });
    await expect(row.getByText("goedkeuren na blik")).toBeVisible();
    await expect(row.getByText("het citaat staat letterlijk in de bewaarde tekst")).toBeVisible();
    await expect(page.getByText("Het advies is een volgorde, geen besluit.")).toBeVisible();
    await page.getByRole("button", { name: /^afwijzen/ }).click();
    await expect(page.getByText("Niets te beoordelen")).toBeVisible();
    await page.getByRole("button", { name: /^afwijzen/ }).click();
    await expect(row).toBeVisible();
    // het voorstel is 2 dagen oud: jonger dan 7 dagen, dus weg bij dit filter
    await page.getByRole("button", { name: "Ouder dan 7 dagen" }).click();
    await expect(page.getByText("Niets te beoordelen")).toBeVisible();
    await page.getByRole("button", { name: "Ouder dan 7 dagen" }).click();
    await expect(row).toBeVisible();
  });

  test("Triage Inbox filtert op plekstatus via de database en toont de aantallen", async ({ page }) => {
    const urls: string[] = [];
    await page.route(`${SUPABASE}/rest/v1/updates_queue**`, (r) => {
      const url = r.request().url();
      if (r.request().method() === "HEAD") return r.fulfill({ status: 200, headers: { "content-range": `*/${url.includes("places.status=eq.draft") ? 47 : url.includes("places.status=eq.hidden") ? 4 : 601}`, "access-control-expose-headers": "content-range" }, body: "" });
      urls.push(url);
      return r.fulfill({ json: UPDATES });
    });
    await page.goto("/admin/mission-control");
    const groep = page.getByRole("group", { name: "Filter op plekstatus" });
    await expect(groep.getByRole("button", { name: "gepubliceerd (601)" })).toBeVisible();
    await expect(groep.getByRole("button", { name: "concept (47)" })).toBeVisible();
    await expect(groep.getByRole("button", { name: "verborgen (4)" })).toBeVisible();
    // standaard blijft het zoals het was: alles, zonder filter op de plek
    expect(urls.some((u) => u.includes("places.status"))).toBe(false);
    await groep.getByRole("button", { name: /^concept/ }).click();
    await expect.poll(() => urls.some((u) => u.includes("places.status=eq.draft"))).toBe(true);
    await groep.getByRole("button", { name: "Alle plekken" }).click();
    await expect(groep.getByRole("button", { name: "Alle plekken" })).toHaveAttribute("aria-pressed", "true");
  });

  // Backlog 94: alle voorstellen met advies afwijzen in één keer, pas na een lijst om na te kijken en een bevestiging
  test("Triage Inbox wijst voorstellen met advies afwijzen in één keer af, na nakijken en bevestigen", async ({ page }) => {
    const wis = (id: string, naam: string) => ({ ...UPDATES[0], id, reading_id: null, quote: null, new_value: null, old_value: "vast", places: { name: naam, slug: id } });
    await page.route(`${SUPABASE}/rest/v1/updates_queue**`, (r) => r.fulfill({ json: [...UPDATES, wis("u2", "Camping Twee"), wis("u3", "Camping Drie")] }));
    await page.route("**/api/admin/triage-advies", (r) =>
      r.fulfill({
        json: {
          advies: {
            u1: { advies: "goedkeuren na blik", reden: "x", bewijs: null },
            u2: { advies: "afwijzen", reden: "de bewaarde tekst noemt dit veld nog (zie bewijs)", bewijs: "Uitchecken tot 11:00 uur" },
            u3: { advies: "afwijzen", reden: "de bewaarde tekst noemt dit veld nog (zie bewijs)", bewijs: "Vertrek voor 12.00 uur" },
          },
        },
      }),
    );
    const calls: string[] = [];
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_reject_update**`, (r) => {
      calls.push(r.request().postData() ?? "");
      return r.fulfill({ json: { status: "rejected" } });
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/admin/mission-control");
    await page.getByRole("button", { name: "Alle 2 met advies afwijzen nakijken" }).click();
    const lijst = page.getByRole("region", { name: "2 voorstellen met advies afwijzen" });
    await expect(lijst.getByText("“Uitchecken tot 11:00 uur”")).toBeVisible();
    // niets gebeurt zonder bevestiging
    expect(calls).toEqual([]);
    const { violations } = await new AxeBuilder({ page }).include("section").withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    await lijst.getByRole("checkbox", { name: /Camping Drie/ }).uncheck();
    await expect(lijst.getByText("1 van 2 aangevinkt.")).toBeVisible();
    await lijst.getByRole("button", { name: "Wijs 1 voorstel af" }).click();
    await expect.poll(() => calls.map((c) => JSON.parse(c).p_id)).toEqual(["u2"]);
    expect(JSON.parse(calls[0]).p_note).toMatch(/één keer afgewezen op advies/);
    await expect(page.getByRole("status").getByText("1 voorstel afgewezen.")).toBeVisible();
  });

  test("Kandidaten: nieuw toont de publicatie met kaart en afstand, en een besluit zet de status", async ({ page }) => {
    const patches: string[] = [];
    page.on("request", (req) => {
      if (req.method() === "PATCH" && req.url().includes("discovery_candidates")) patches.push(req.postData() ?? "");
    });
    await page.goto("/admin/mission-control");
    await tabblad(page, "Kandidaten").click();
    const row = page.getByRole("row", { name: /Omgevingsvergunning camperplaats Dorpsstraat/ });
    await expect(row.getByRole("link", { name: "kaart" })).toBeVisible();
    await expect(row.getByText("(1.5 km)")).toBeVisible();
    await row.getByRole("button", { name: "Al bekend" }).click();
    await expect.poll(() => patches.length).toBe(1);
    expect(JSON.parse(patches[0])).toMatchObject({ status: "bekend" });

    await page.getByRole("group", { name: "Toon" }).getByRole("button", { name: "Bij bekende plek" }).click();
    await expect(page.getByText("Er zijn geen kandidaten bij bekende plekken.")).toBeVisible();
  });

  test("Logboeken: stand per API bovenaan en een mislukte regel in de tabel", async ({ page }) => {
    await page.goto("/admin/mission-control");
    await tabblad(page, "Logboeken").click();
    await expect(page.getByRole("list", { name: "Stand van de API's" }).getByText("site 312 ms")).toBeVisible();
    const row = page.getByRole("row", { name: /ops-probe/ });
    await expect(row.getByText("Mislukt")).toBeVisible();
    await expect(row.getByText("time-out")).toBeVisible();
  });

  test("Updates: telt wat op een klik wacht en linkt naar de PR", async ({ page }) => {
    await page.goto("/admin/mission-control");
    await tabblad(page, "Updates").click();
    await expect(page.getByText("1 wacht op een handmatige klik.", { exact: false })).toBeVisible();
    const row = page.getByRole("row", { name: /maplibre-gl/ });
    await expect(row.getByText("Klik nodig")).toBeVisible();
    await expect(row.getByRole("link", { name: "Beoordelen" })).toHaveAttribute("href", "https://github.com/example/repo/pull/1");
  });

  test("geen axe-meldingen op de vier tabbladen, en op 390 px geen zijwaarts scrollen", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/admin/mission-control");
    await expect(page.getByRole("row", { name: /Camperplaats De Proef/ })).toBeVisible();
    for (const tab of ["Triage Inbox", "Kandidaten", "Logboeken", "Updates"]) {
      await tabblad(page, tab).click();
      await expect(page.getByRole("table")).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      const gevonden = violations.map((v) => `${tab} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
      expect(gevonden.filter((v) => !BEKEND.includes(v))).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    }
  });

  test("Logboeken en Updates: het tabelkader krijgt de focus, zodat het toetsenbord kan scrollen", async ({ page }) => {
    await page.goto("/admin/mission-control");
    for (const [tab, naam] of [["Logboeken", "Logregels"], ["Updates", "Updates van pakketten"]]) {
      await tabblad(page, tab).click();
      const kader = page.getByRole("region", { name: naam });
      await kader.focus();
      await expect(kader).toBeFocused();
    }
  });
});
