// A9 (backlog 29): Support, Instellingen, Logs en Mission Control gebruiken dezelfde bouwstenen als de rest van het
// beheer. Tijdens het laden staat er "Laden…" (en niet al "geen regels"), een lege lijst heeft een titel, en de tabbladen
// met een wachtrij tonen het aantal uit admin_dashboard(). Alles met nep-data, geen echte gegevens.
import type { Page, Route } from "@playwright/test";
import { expect, test } from "./fixtures";
import { signInAdmin, SUPABASE } from "./session";

const DASHBOARD = {
  generated_at: "2026-12-11T08:00:00Z",
  queues: [
    { key: "support", count: 3, oldest: "2026-12-09T08:00:00Z" },
    { key: "triage", count: 7, oldest: "2026-12-01T08:00:00Z" },
    { key: "kandidaten", count: 2, oldest: "2026-12-05T08:00:00Z" },
  ],
};

/**
 * Nep-database: RPC's op naam, tabellen leeg. Een tabel in `vast` blijft hangen tot `los()`, zodat de test de laadstand
 * kan zien voordat het antwoord er is.
 */
async function nepDatabase(page: Page, vast: string[] = []) {
  await signInAdmin(page);
  let los = () => {};
  const klaar = new Promise<void>((r) => (los = r));
  const RPC: Record<string, unknown> = { is_admin: true, has_admin_role: true, admin_dashboard: DASHBOARD };
  await page.route(`${SUPABASE}/rest/v1/**`, async (r: Route) => {
    const url = new URL(r.request().url());
    const rpc = url.pathname.match(/\/rest\/v1\/rpc\/([a-z_]+)/)?.[1];
    if (rpc) return r.fulfill({ json: rpc in RPC ? RPC[rpc] : [] });
    if (vast.includes(url.pathname.split("/").pop() ?? "")) await klaar;
    return r.fulfill({ json: [], headers: { "content-range": "*/0" } });
  });
  await page.route(`${SUPABASE}/functions/v1/**`, (r) => r.fulfill({ json: {} }));
  return () => los();
}

test.describe("beheer: dezelfde bouwstenen op Support, Instellingen, Logs en Mission Control (A9)", () => {
  test("Support: Laden… tijdens het ophalen, daarna een lege staat met titel en het aantal op Actief", async ({ page }) => {
    const los = await nepDatabase(page, ["tickets"]);
    await page.goto("/admin/support");
    await expect(page.getByRole("heading", { name: "Support", level: 1 })).toBeVisible();
    await expect(page.getByRole("main").getByText("Laden…", { exact: true })).toBeVisible();
    await expect(page.getByText("Niets te beantwoorden")).toHaveCount(0);
    los();
    await expect(page.getByText("Niets te beantwoorden")).toBeVisible();
    await expect(page.getByRole("group", { name: "Filter" }).getByRole("button", { name: "Actief 3" })).toHaveAttribute("aria-pressed", "true");
  });

  test("Instellingen: Laden… tot de instellingen er zijn", async ({ page }) => {
    const los = await nepDatabase(page, ["site_settings"]);
    await page.goto("/admin/instellingen");
    await expect(page.getByRole("heading", { name: "Instellingen", level: 1 })).toBeVisible();
    await expect(page.getByRole("main").getByText("Laden…", { exact: true })).toBeVisible();
    los();
    await expect(page.getByRole("button", { name: "Instellingen opslaan" })).toBeVisible();
    await expect(page.getByRole("main").getByText("Laden…", { exact: true })).toHaveCount(0);
  });

  test("Logs: Laden… en daarna per soort log een lege staat die zegt wat leeg betekent", async ({ page }) => {
    const los = await nepDatabase(page, ["app_logs"]);
    await page.goto("/admin/logs");
    await expect(page.getByRole("heading", { name: "Logs", level: 1 })).toBeVisible();
    await expect(page.getByRole("main").getByText("Laden…", { exact: true })).toBeVisible();
    await expect(page.getByText("Geen regels")).toHaveCount(0);
    los();
    await expect(page.getByText("Er zijn nog geen fouten of gebeurtenissen gelogd.")).toBeVisible();
    await page.getByRole("button", { name: "Data-imports" }).click();
    await expect(page.getByText("Er zijn nog geen data-imports gedraaid.")).toBeVisible();
    await page.getByRole("button", { name: "Systeem en fouten" }).click();
    await page.getByRole("textbox", { name: "Zoek in berichten" }).fill("time-out");
    await expect(page.getByText("Niets gevonden met dit filter.")).toBeVisible();
  });

  test("Mission Control: uitleg in de kop, het aantal op Kandidaten en lege staten met titel", async ({ page }) => {
    const los = await nepDatabase(page, ["updates_queue"]);
    await page.goto("/admin/mission-control");
    await expect(page.getByRole("heading", { name: "Mission Control", level: 1 })).toBeVisible();
    await expect(page.getByText("Alleen voor de rol admin.", { exact: false })).toBeVisible();
    const tabs = page.getByRole("group", { name: "Onderdeel" });
    await expect(tabs.getByRole("button", { name: "Triage Inbox", exact: true })).toBeVisible();
    await expect(tabs.getByRole("button", { name: "Kandidaten 2" })).toBeVisible();
    await expect(page.getByRole("main").getByText("Laden…", { exact: true })).toBeVisible();
    los();
    await expect(page.getByText("Niets te beoordelen")).toBeVisible();
    await tabs.getByRole("button", { name: "Kandidaten 2" }).click();
    await expect(page.getByText("Niets te bekijken")).toBeVisible();
    await tabs.getByRole("button", { name: "Logboeken" }).click();
    await expect(page.getByText("De API-checks draaien elke 10 minuten.")).toBeVisible();
    await tabs.getByRole("button", { name: "Updates" }).click();
    await expect(page.getByText("Geen updates", { exact: true })).toBeVisible();
  });
});
