import { expect, PLACES, PRERENDERED, test } from "./fixtures";

// Bewaren en de route zijn twee dingen (besluit Patrick, 1 december 2026): het hartje bewaart ("vind ik leuk"),
// "Aan route toevoegen" zet een plek in de route (Mijn reis). Eén tab Bewaard met een schakelaar Bewaard | Route.

test("het hartje bewaart, maar zet niets in de route", async ({ page }) => {
  await page.goto("/zoeken");
  const row = page.locator("article[data-slug]").first();
  await expect(row).toBeVisible();
  const name = (await row.locator("h3").innerText()).trim();
  const heart = row.getByRole("button", { name: `${name} bewaren` });
  await expect(async () => {
    await heart.click();
    await expect(heart).toHaveAttribute("aria-pressed", "true", { timeout: 1000 });
  }).toPass();
  // Bewaard op het toestel, en de route is niet aangeraakt
  const slug = await row.getAttribute("data-slug");
  const state = await page.evaluate(() => ({ saved: localStorage.getItem("vrijstaan:bewaarde-plekken"), trip: localStorage.getItem("vrijstaan:reis") }));
  expect(state.saved).toContain(slug);
  expect(state.trip ?? "").not.toContain(slug);

  await page.goto("/bewaard");
  await expect(page.getByRole("heading", { level: 1, name: "Bewaard" })).toBeVisible();
  await expect(page.getByRole("link", { name, exact: true }).first()).toBeVisible();

  await page.getByRole("navigation", { name: "Bewaard of route" }).getByRole("link", { name: /^Route/ }).click();
  await expect(page).toHaveURL(/\/mijn-reis/);
  await expect(page.getByRole("heading", { name: "Je route is nog leeg" })).toBeVisible();
  // Lege route met bewaarde plekken: de hoofdknop brengt je naar Bewaard
  await expect(page.getByRole("link", { name: "Kies uit je bewaarde plekken" })).toBeVisible();
});

test("vanuit Bewaard een plek aan de route toevoegen", async ({ page }) => {
  const place = PRERENDERED[0];
  await page.goto("/");
  await page.evaluate((slug) => localStorage.setItem("vrijstaan:bewaarde-plekken", JSON.stringify([slug])), place.slug);
  await page.goto("/bewaard");
  const add = page.getByRole("button", { name: `${place.name} aan route toevoegen` });
  await expect(async () => {
    await add.click();
    await expect(page.getByRole("button", { name: `${place.name} staat in je route` })).toHaveAttribute("aria-pressed", "true", { timeout: 1000 });
  }).toPass();
  const nav = page.getByRole("navigation", { name: "Bewaard of route" });
  await expect(nav.getByRole("link", { name: /^Route/ })).toContainText("1");
  await nav.getByRole("link", { name: /^Route/ }).click();
  await expect(page.getByRole("link", { name: place.name }).first()).toBeVisible();
});

test("op de plekpagina: Aan route toevoegen staat los van Bewaren", async ({ page }) => {
  const place = PRERENDERED[0];
  await page.goto(`/plek/${place.slug}`);
  const route = page.getByRole("button", { name: "Aan route toevoegen" }).locator("visible=true");
  await expect(async () => {
    await route.click();
    await expect(page.getByRole("button", { name: "In je route" }).locator("visible=true")).toHaveAttribute("aria-pressed", "true", { timeout: 1000 });
  }).toPass();
  const state = await page.evaluate(() => ({ saved: localStorage.getItem("vrijstaan:bewaarde-plekken"), trip: localStorage.getItem("vrijstaan:reis") }));
  expect(state.trip).toContain(place.slug);
  // Niets bewaard met het hartje: de lijst Bewaard is nog niet vastgelegd, of leeg
  expect(state.saved === null || !state.saved.includes(place.slug) || state.saved === "[]").toBe(true);
});

test("wie vóór de splitsing iets bewaarde, raakt niets kwijt", async ({ page }) => {
  // Oude situatie: plekken stonden alleen in de reis, er was nog geen lijst Bewaard
  await page.goto("/");
  await page.evaluate((slugs) => {
    localStorage.removeItem("vrijstaan:bewaarde-plekken");
    localStorage.setItem("vrijstaan:reis", JSON.stringify(slugs.map((slug) => ({ slug, nights: 1 }))));
  }, [PLACES[0].slug, PLACES[1].slug]);
  await page.goto("/bewaard");
  await expect(page.getByText("2 plekken")).toBeVisible();
  await expect(page.getByRole("link", { name: PLACES[0].name, exact: true }).first()).toBeVisible();
});

test("de tab Bewaard is ook actief op de routepagina", async ({ page, isMobile }) => {
  test.skip(!isMobile, "De tabbalk staat alleen op de telefoon");
  await page.goto("/mijn-reis");
  const tab = page.getByRole("navigation", { name: "Hoofdmenu" }).getByRole("link", { name: /^Bewaard/ });
  await expect(tab).toHaveAttribute("aria-current", "page");
});
