// Review R51: Dichtbij helpt verder als er niets past (voorstellen, Binnen 30 min, actieve filters, Wis filters).
import { distanceKm } from "../src/lib/geo";
import { expect, test } from "./fixtures";

test.use({ geolocation: { latitude: 52.09, longitude: 5.12 }, permissions: ["geolocation"] });

test("lege staat met voorstellen, Binnen 30 min en Wis filters", async ({ page }) => {
  // Rijtijden nagemaakt: eerst ligt niets binnen 30 minuten, later alleen de eerste plek
  let fast = 0;
  await page.route("**/api/distances**", async (route) => {
    const n = new URL(route.request().url()).searchParams.get("p")!.split(";").length - 1;
    const durationsS = Array.from({ length: n }, (_, i) => (i < fast ? 20 * 60 : 45 * 60));
    await route.fulfill({ json: { distancesM: durationsS.map((s) => s * 15), durationsS } });
  });
  await page.goto("/dichtbij");
  await expect(page.getByRole("heading", { name: "Dichtbij jou" })).toBeVisible();
  await expect(page.getByText(/plekken, dichtstbij eerst \(rijtijd\)/)).toBeVisible();

  // Niets binnen 30 minuten: een voorstel om verder te kijken, met het aantal
  await page.getByRole("button", { name: "Binnen 30 min" }).click();
  await expect(page.getByText("Geen plekken binnen 30 minuten rijden met deze keuzes.")).toBeVisible();
  const empty = page.getByTestId("nearby-empty");
  await empty.getByRole("button", { name: /Ook verder dan 30 minuten \(\d+\)/ }).click();
  await expect(empty).toBeHidden();
  await expect(page.getByRole("button", { name: "Binnen 30 min" })).toHaveAttribute("aria-pressed", "false");

  // Eén plek binnen 30 minuten: "1 plek", niet "1 plekken"
  fast = 1;
  await page.getByRole("button", { name: "Opnieuw" }).click();
  await page.getByRole("button", { name: "Binnen 30 min" }).click();
  await expect(page.getByText("1 plek, dichtstbij eerst (rijtijd).", { exact: false })).toBeVisible();
  const active = page.getByTestId("nearby-active");
  await expect(active).toContainText("Binnen 30 min");

  await active.getByRole("button", { name: "Wis filters" }).click();
  await expect(active).toBeHidden();
  await expect(page.getByRole("button", { name: "Nu open" })).toHaveAttribute("aria-pressed", "false");
});

test("wel plekken, maar de dichtste is meer dan 30 minuten: voorstel voor een plek dichterbij", async ({ page, context, request }) => {
  // Standplaats: een plek zonder stroom, met de dichtste plek mét stroom op 1 tot 20 km. Dan ligt er altijd een plek
  // dichterbij zodra "Stroom" los mag. Gekozen uit de lijst van de site zelf: live en de momentopname verschillen, en bij
  // Utrecht ligt live de dichtste plek met stroom ook het dichtst van allemaal (backlog 83)
  type P = { slug: string; lat: number; lng: number; power?: boolean };
  const all = (await (await request.get("/api/places")).json()) as P[];
  const powered = all.filter((p) => p.power === true);
  const start = all.find((p) => {
    if (p.power === true) return false;
    const nearest = Math.min(...powered.map((q) => distanceKm(p, q)));
    return nearest > 1 && nearest < 20;
  });
  expect(start, "een plek zonder stroom met een plek met stroom op 1 tot 20 km").toBeTruthy();
  await context.setGeolocation({ latitude: start!.lat, longitude: start!.lng });
  await page.route("**/api/distances**", async (route) => {
    const n = new URL(route.request().url()).searchParams.get("p")!.split(";").length - 1;
    const durationsS = Array.from({ length: n }, () => 45 * 60);
    await route.fulfill({ json: { distancesM: durationsS.map((s) => s * 15), durationsS } });
  });
  await page.goto("/dichtbij");
  await expect(page.getByText(/plekken, dichtstbij eerst \(rijtijd\)/)).toBeVisible();
  // Alle filters uit: er valt niets te versoepelen, dus geen voorstel
  await page.getByRole("button", { name: "Wis filters" }).click();
  await expect(page.getByTestId("nearby-closer")).toBeHidden();
  // Met een voorziening als eis wel: Dichtbij stelt voor die weer los te laten
  await page.getByRole("button", { name: "Stroom", exact: true }).click();
  const closer = page.getByTestId("nearby-closer");
  await expect(closer).toContainText("De dichtste plek is meer dan 30 minuten rijden.");
  const option = closer.getByRole("button", { name: /^Zonder "Stroom": \d+ plek(ken)? dichterbij$/ });
  await expect(option).toBeVisible();
  // Geen minuten geschat voor plekken waarvan we de rijtijd niet kennen
  await expect(option).not.toContainText("min");
  await option.click();
  await expect(page.getByRole("button", { name: "Stroom", exact: true })).toHaveAttribute("aria-pressed", "false");
});
