// Review R45: een doorklik naar de website telt als 'outbound' met soort en slug; een route is een eigen 'route'.
// Sinds R75 staan telefoon en e-mail niet meer in de snapshot (die komen per plek uit place_contact), dus de test kiest
// een plek met alleen een website (backlog 21).
import snapshot from "../src/data/snapshot.json";
import { expect, PRERENDERED, test } from "./fixtures";

type Snap = { slug: string; website?: string };
const withWebsite = new Set((snapshot as unknown as { places: Snap[] }).places.filter((p) => p.website).map((p) => p.slug));
const place = PRERENDERED.find((p) => withWebsite.has(p.slug));

test.beforeEach(async ({ page, context }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("vrijstaan:toestemming", JSON.stringify({ id: "e2e", analytics: true, version: "2026-10", at: new Date().toISOString() }));
    } catch {
      /* geen opslag */
    }
  });
  // Externe websites en navigatie-apps niet echt openen
  // Tegen een echte site (E2E_BASE_URL) hoort die site zelf ook bij "intern"
  const own = process.env.E2E_BASE_URL ? new URL(process.env.E2E_BASE_URL).host : "localhost";
  await context.route(/^https?:\/\//, (route) => {
    const u = new URL(route.request().url());
    return u.hostname === "localhost" || u.host === own || u.hostname.endsWith("supabase.co") ? route.fallback() : route.abort();
  });
});

test("website en route tellen elk apart, met de slug van de plek", async ({ page }) => {
  const events: { p_name: string; p_props: Record<string, unknown> }[] = [];
  await page.route("**/rest/v1/rpc/track", async (route) => {
    events.push(route.request().postDataJSON());
    await route.fulfill({ status: 204, body: "" });
  });
  expect(place, "geen voorgerenderde plek met website in de snapshot").toBeTruthy();
  if (!place) return;
  await page.goto(`/plek/${place.slug}`);

  // Mobiel staat de website bij Reserveren en Contact, vanaf md bij Route openen
  await page.locator("main a[target=_blank]:visible").first().click();
  await expect.poll(() => events.filter((e) => e.p_name === "outbound").map((e) => e.p_props)).toContainEqual({ soort: "website", slug: place.slug });

  // Route openen: in de vaste balk (telefoon) of bovenaan de zijkolom (groot scherm)
  await page.getByRole("button", { name: "Route openen" }).filter({ visible: true }).first().click();
  // Binnen het routevenster: live staat op de pagina ook "Bekijk op Google Maps" bij het Google-cijfer (backlog 83)
  await page.getByRole("dialog", { name: "Route openen" }).getByRole("link", { name: "Google Maps", exact: true }).click();
  await expect.poll(() => events.filter((e) => e.p_name === "route").map((e) => e.p_props)).toContainEqual({ slug: place.slug, app: "Google Maps" });
  // Een route is geen doorklik naar de website
  expect(events.filter((e) => e.p_name === "outbound" && e.p_props.soort === "route")).toEqual([]);
});
