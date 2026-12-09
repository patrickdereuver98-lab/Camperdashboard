// Taak 7 (C.1): Mijn reis haalt alleen de plekken van je reizen op, al vanuit de HTML, en de hele lijst (±300 kB) pas
// als Langs de route of een overnachtingsvoorstel hem nodig heeft.
import type { Page, Request } from "@playwright/test";
import { expect, test } from "./fixtures";

/** Alle aanvragen naar /api/places, als "hele lijst" of de gevraagde sleutels */
function watchPlaces(page: Page) {
  const seen: string[] = [];
  page.on("request", (r: Request) => {
    const url = new URL(r.url());
    if (url.pathname !== "/api/places") return;
    seen.push(url.searchParams.get("slugs") ?? "hele lijst");
  });
  return seen;
}

// Vaste route met korte etappes (geen te lange dag, dus geen overnachtingsvoorstellen)
const shortRoute = (page: Page) =>
  page.route("**/api/route?**", (r) => {
    const pts = new URL(r.request().url()).searchParams.get("p")!.split(";").map((s) => s.split(",").map(Number));
    const legs = pts.slice(1).map(() => ({ distanceM: 20000, durationS: 1200 }));
    return r.fulfill({ json: { distanceM: legs.length * 20000, durationS: legs.length * 1200, legs, geometry: pts.map(([lat, lng]) => [lng, lat]), provider: "osrm" } });
  });

test("lege reis: de hele plekkenlijst wordt niet opgehaald", async ({ page }) => {
  const seen = watchPlaces(page);
  await page.goto("/mijn-reis");
  await expect(page.getByRole("heading", { name: "Je route is nog leeg" })).toBeVisible();
  await page.waitForTimeout(500);
  expect(seen).toEqual([]);
});

test("reis met stops: één aanvraag voor alleen die plekken, de hele lijst pas bij Langs de route", async ({ page, request }) => {
  const all = (await (await request.get("/api/places")).json()) as { slug: string; name: string }[];
  const [a, b] = all;
  await shortRoute(page);
  await page.addInitScript(([x, y]) => localStorage.setItem("vrijstaan:reis", JSON.stringify({ v: 3, stops: [{ slug: x, nights: 1 }, { slug: y, nights: 2 }] })), [a.slug, b.slug]);
  const seen = watchPlaces(page);
  await page.goto("/mijn-reis");
  const stops = page.getByTestId("trip-stop");
  await expect(stops).toHaveCount(2);
  await expect(stops.first()).toContainText(a.name);
  await expect(page.getByRole("button", { name: "Langs de route" })).toBeEnabled();
  // Het verzoek uit de HTML is overgenomen: niet nog eens dezelfde plekken gevraagd
  expect(seen).toEqual([[a.slug, b.slug].sort().join(",")]);
  await page.getByRole("button", { name: "Langs de route" }).click();
  await expect(page.getByTestId("along-route")).toBeVisible();
  expect(seen).toContain("hele lijst");
});

test("stop weghalen en Ongedaan maken: de stop staat er meteen weer, zonder nieuwe aanvraag", async ({ page, request }) => {
  const all = (await (await request.get("/api/places")).json()) as { slug: string; name: string }[];
  const [a, b, c] = all;
  await shortRoute(page);
  await page.addInitScript(
    ([x, y, z]) => localStorage.setItem("vrijstaan:reis", JSON.stringify({ v: 3, stops: [x, y, z].map((slug) => ({ slug, nights: 1 })) })),
    [a.slug, b.slug, c.slug],
  );
  const seen = watchPlaces(page);
  await page.goto("/mijn-reis");
  const stops = page.getByTestId("trip-stop");
  await expect(stops).toHaveCount(3);
  await page.getByRole("button", { name: `${b.name} verwijderen` }).click();
  await expect(stops).toHaveCount(2);
  // Langzame server vanaf nu: een nieuwe aanvraag zou de stop zichtbaar laten wachten
  await page.route(/\/api\/places\?slugs=/, async (r) => {
    await new Promise((res) => setTimeout(res, 3000));
    await r.continue();
  });
  await page.getByTestId("undo-toast").getByRole("button", { name: "Ongedaan maken" }).click();
  await expect(stops).toHaveCount(3, { timeout: 1000 });
  await expect(stops.nth(1)).toContainText(b.name);
  expect(seen).toEqual([[a.slug, b.slug, c.slug].sort().join(",")]);
});
