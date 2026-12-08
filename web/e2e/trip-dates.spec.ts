import { expect, test } from "./fixtures";

test("reis met datums: aankomst en vertrek per stop, waarschuwing als de plek dan dicht is", async ({ page, request }) => {
  const all = (await (await request.get("/api/places")).json()) as { slug: string; season?: string; openAllYear?: boolean }[];
  const [a, b] = all.slice(0, 2);
  // Plek a is het hele jaar open, plek b alleen in de zomer
  const patched = all.map((p) =>
    p.slug === a.slug ? { ...p, openAllYear: true, season: undefined } : p.slug === b.slug ? { ...p, openAllYear: false, season: "1 april – 31 oktober" } : p,
  );
  await page.route("**/api/places", (r) => r.fulfill({ json: patched }));
  await page.addInitScript(
    ([x, y]) => {
      localStorage.setItem("vrijstaan:reis", JSON.stringify([{ slug: x, nights: 2 }, { slug: y, nights: 1 }]));
      localStorage.setItem("vrijstaan:reisdatum", JSON.stringify("2027-10-30"));
    },
    [a.slug, b.slug],
  );
  await page.goto("/mijn-reis");
  const dates = page.getByTestId("stop-dates");
  await expect(dates).toHaveCount(2);
  // Plek b: aankomst 1 november, dus dicht volgens het seizoen
  await expect(page.getByTestId("stop-closed")).toHaveCount(1);
  await expect(page.getByTestId("stop-closed")).toContainText("1 november");
  // Het blok "Volgende stop" verschijnt alleen tijdens een reis die onderweg is, niet vóór vertrek
  await expect(page.getByTestId("next-stop")).toHaveCount(0);
  await expect(page.getByTestId("trip-today")).toHaveCount(0);
  await page.getByTestId("trip-setup").locator("summary").click();
  await page.getByRole("button", { name: "Vertrekdatum wissen" }).click();
  await expect(page.getByTestId("stop-dates")).toHaveCount(0);
});
