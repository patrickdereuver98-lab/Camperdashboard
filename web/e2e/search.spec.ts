import { expect, test } from "./fixtures";

test("zoekpagina toont resultaten zonder JavaScript-fouten", async ({ page, isMobile }) => {
  await page.goto("/zoeken");
  await expect(page.locator('a[href^="/plek/"]').first()).toBeVisible();
  // Op desktop staat de kaart naast de lijst (op mobiel pas na "Kaart")
  if (!isMobile) {
    await expect(page.getByText(/Kaart laden|kon niet worden geladen/).or(page.locator(".maplibregl-canvas")).first()).toBeAttached();
  }
});

test("resultaten: hartje noemt de plek en rijen zijn even hoog (R55)", async ({ page }) => {
  await page.goto("/zoeken");
  const first = page.locator("article[data-slug]").first();
  await expect(first).toBeVisible();
  const name = (await first.locator("h3").innerText()).trim();
  await expect(first.getByRole("button", { name: `${name} bewaren` })).toHaveAttribute("aria-pressed", "false");
  // Een lange naam of plaats loopt door naar een tweede regel in plaats van af te kappen (tekstcheck 27 november 2026,
  // ontwerpaudit 1 december 2026); rijen met evenveel regels in naam en plaats zijn even hoog
  const rows = await page.locator("article[data-slug]").evaluateAll((els) =>
    els.slice(0, 10).map((e) => {
      const count = (el: Element) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
      const sub = e.querySelector("h3 ~ p:not([data-testid])");
      return { lines: `${count(e.querySelector("h3")!)}+${sub ? count(sub) : 0}`, h: Math.round(e.getBoundingClientRect().height) };
    }),
  );
  for (const n of new Set(rows.map((r) => r.lines))) {
    const hs = rows.filter((r) => r.lines === n).map((r) => r.h);
    expect(new Set(hs).size, `rijhoogtes bij ${n} regel(s): ${hs.join(", ")}`).toBe(1);
  }
  // En geen enkele naam afgekapt
  const cut = await page.locator("article[data-slug] h3").evaluateAll((els) => els.filter((e) => e.scrollHeight > e.clientHeight + 1).length);
  expect(cut).toBe(0);
});
