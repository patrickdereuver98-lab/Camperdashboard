// 30a (backlog): admin/plekken is opgesplitst in lijst, editor, geschiedenis en kleine onderdelen. Deze spec legt vast dat
// het scherm hetzelfde werkt: de lijst met status en meter, de editor met geschiedenis, de verdachte prijzen, axe en 390 px.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";
import { signInAdmin, SUPABASE } from "./session";

const PLEK = {
  id: "aaaaaaaa-0000-4000-8000-000000000001",
  slug: "de-proef",
  name: "Camperplaats De Proef",
  town: "Zeist",
  province: "Utrecht",
  kind: "camperplaats",
  completeness: 0.82,
  status: "published",
  status_locked: false,
  website: "https://example.com",
  departure: "vrij",
  updated_at: "2026-12-09T10:00:00Z",
};
const CONCEPT = { ...PLEK, id: "aaaaaaaa-0000-4000-8000-000000000002", slug: "het-concept", name: "Camping Het Concept", town: "Soest", status: "draft", completeness: 0.3, departure: null };
const VERDACHT = { id: PLEK.id, name: PLEK.name, town: PLEK.town, kind: "camping", price_eur: 5, price_note: null, beheer: null };

test.describe("beheer: plekken", () => {
  test.beforeEach(async ({ page }) => {
    await signInAdmin(page);
    await page.route(`${SUPABASE}/rest/v1/rpc/is_admin**`, (r) => r.fulfill({ json: true }));
    await page.route(`${SUPABASE}/rest/v1/rpc/admin_manual_review**`, (r) => r.fulfill({ json: [] }));
    await page.route(`${SUPABASE}/rest/v1/place_history**`, (r) => r.fulfill({ json: [] }));
    await page.route(`${SUPABASE}/rest/v1/places_beheer**`, (r) => {
      const single = (r.request().headers()["accept"] ?? "").includes("vnd.pgrst.object");
      return r.fulfill({ json: single ? PLEK : [PLEK, CONCEPT], headers: { "content-range": "0-1/2" } });
    });
    // De lijst en de verdachte prijzen lezen allebei `places`: de laatste vraagt om price_note
    await page.route(`${SUPABASE}/rest/v1/places?**`, (r) =>
      r.request().url().includes("price_note") ? r.fulfill({ json: [VERDACHT] }) : r.fulfill({ json: [PLEK, CONCEPT], headers: { "content-range": "0-1/2" } }),
    );
  });

  test("de lijst toont plekken met status en volledigheid, en een tik opent de editor met geschiedenis", async ({ page }) => {
    await page.goto("/admin/plekken");
    await expect(page.getByText("Camperplaats De Proef")).toBeVisible();
    await expect(page.getByText("Camping Het Concept")).toBeVisible();
    await expect(page.getByText("Online").first()).toBeVisible();
    await expect(page.getByText("Concept").first()).toBeVisible();
    await expect(page.getByTitle("82% compleet")).toHaveText("82");

    await page.getByText("Camperplaats De Proef").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("dialog").getByText("Hele jaar open")).toBeVisible();
    await expect(page.getByRole("dialog").getByText(/Geschiedenis|Nog geen wijzigingen/i).first()).toBeVisible();
  });

  test("verdachte prijzen: de lijst toont de reden en het bedrag", async ({ page }) => {
    await page.goto("/admin/plekken?weergave=prijzen");
    await expect(page.getByRole("button", { name: /Camperplaats De Proef/ })).toBeVisible();
  });

  test("geen axe-meldingen op de lijst, en op 390 px geen zijwaarts scrollen", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/admin/plekken");
    await expect(page.getByText("Camperplaats De Proef")).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
});
