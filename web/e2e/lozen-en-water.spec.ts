import { expect, PLACES, test } from "./fixtures";

// Kaartlaag "Lozen en water" (README 157): losse loospunten en waterpunten, pas opgehaald bij de eerste keer aanzetten
test("Lozen en water: aan en uit op de kaart, pas ophalen bij aanzetten, fout netjes melden", async ({ page }) => {
  let calls = 0;
  let fail = false;
  await page.route("**/api/service-points", (r) => {
    calls++;
    return fail
      ? r.fulfill({ status: 503, json: { error: "x" } })
      : r.fulfill({ json: [{ id: 1, type: "dump", water: true, fee: false, name: null, openingHours: null, lat: 52.09, lng: 5.12 }] });
  });
  await page.goto("/zoeken?kaart=1");
  const toggle = page.getByRole("button", { name: "Lozen en water" }).locator("visible=true").first();
  await expect(toggle).toBeVisible({ timeout: 20_000 });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  expect(calls).toBe(0);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => calls).toBe(1);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  // Weer aan: niet opnieuw ophalen
  await toggle.click();
  expect(calls).toBe(1);

  // Storing: een melding, geen lege kaart zonder uitleg
  fail = true;
  await page.reload();
  const again = page.getByRole("button", { name: "Lozen en water" }).locator("visible=true").first();
  await again.click();
  await expect(page.getByRole("alert").filter({ hasText: "Loospunten konden niet worden geladen." })).toBeVisible();
});

// Milieuzone (README 158): alleen gecontroleerde zones voor personenauto's, met de kentekencheck van de overheid
test("milieuzone: Camping Zeeburg ligt in de milieuzone van Amsterdam; een plek elders toont niets", async ({ page }) => {
  await page.goto("/plek/camping-zeeburg-amsterdam");
  const note = page.getByTestId("milieuzone");
  await expect(note).toContainText("Ligt in de milieuzone van Amsterdam");
  await expect(note.getByRole("link", { name: /Kenteken checken/ })).toHaveAttribute("href", "https://www.milieuzones.nl/check");
  await page.goto("/plek/camping-vliegenbos-amsterdam");
  await expect(page.getByTestId("milieuzone")).toBeVisible();
  // Een plek ver buiten elke zone: geen blok
  const elsewhere = PLACES.find((p) => p.lat < 51.6 && p.lng < 4.2);
  test.skip(!elsewhere, "geen plek in Zeeland in de snapshot");
  await page.goto(`/plek/${elsewhere!.slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("milieuzone")).toHaveCount(0);
});
