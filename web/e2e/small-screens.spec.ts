import type { Page } from "@playwright/test";
import { expect, PRERENDERED, test } from "./fixtures";

// Kleine schermen (review november R27): de pagina mag op 320, 360, 390 en 820 px niet horizontaal schuiven, Inloggen
// blijft in de kop en "Nee" in de cookiebalk is net zo goed te zien als "Ja" (weigeren even makkelijk als toestaan).
// Alleen in het desktopproject: de breedte zetten we hier zelf.

const WIDTHS = [320, 360, 390, 820];
const PAGES = ["/", "/zoeken", `/plek/${PRERENDERED[0].slug}`, "/mijn-reis", "/plek-aanmelden", "/doe-mee"];

async function overflow(page: Page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    // Elementen die buiten de rechterrand steken (niet binnen een eigen schuifstrook), voor een leesbare foutmelding
    const inScroller = (el: Element) => {
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== "visible") return true;
      return false;
    };
    const out = [...document.querySelectorAll("body *")]
      .filter((el) => el.getBoundingClientRect().right > root.clientWidth + 1 && !inScroller(el) && getComputedStyle(el).position !== "fixed")
      .slice(0, 5)
      .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(" ").slice(0, 3).join(".")}`);
    return { scroll: root.scrollWidth, client: root.clientWidth, body: document.body.scrollWidth, out };
  });
}

test.describe("kleine schermen", () => {
  test.skip(({ isMobile }) => isMobile, "breedtes worden hier zelf gezet");

  for (const width of WIDTHS) {
    test(`${width} px: geen horizontaal schuiven, kop compleet`, async ({ page }) => {
      // Alle pagina's in één test: ruimer dan 30 s. Netwerkstilte hooguit 5 s afwachten (kaarttegels en vooraf geladen
      // links houden het netwerk onder volle belasting soms langer bezig); de maat meten we na het laden en de kop
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height: 800 });
      for (const path of PAGES) {
        await page.goto(path);
        await page.locator("h1").first().waitFor();
        await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => undefined);
        const m = await overflow(page);
        expect(m.scroll, `${path} op ${width} px schuift: ${m.out.join(", ")}`).toBeLessThanOrEqual(m.client);
        expect(m.body, `${path} op ${width} px: body breder dan het scherm`).toBeLessThanOrEqual(m.client);

        // Inloggen en de themaknop staan helemaal in beeld; op de plekpagina staat onder md alles in het menu ⋯
        // (UX-audit 27 november, V3; 1 december 2026: buiten de plekpagina geen menu meer, losse knoppen)
        // Plekpagina tot lg: menu ⋯ (vanaf md ook Inloggen los); elders: Inloggen en de themaknop
        const onPlace = path.startsWith("/plek/");
        const ids = onPlace && width < 768 ? ["menu-button"] : onPlace && width < 1024 ? ["account-button", "menu-button"] : ["account-button", "theme-button"];
        for (const id of ids) {
          const box = await page.getByTestId(id).locator("visible=true").boundingBox();
          expect(box, `${id} op ${path}`).not.toBeNull();
          expect(box!.x, `${id} links op ${path}`).toBeGreaterThanOrEqual(0);
          expect(box!.x + box!.width, `${id} valt rechts weg op ${path} (${width} px)`).toBeLessThanOrEqual(width);
        }
      }
    });
  }

  // WCAG 1.4.4 en 1.4.10 (review november R31): op 320 px met tekst op 200% mag de pagina niet zijwaarts schuiven
  test("320 px met tekst op 200%: geen horizontaal schuiven", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    for (const path of ["/", "/zoeken", `/plek/${PRERENDERED[0].slug}`, "/contact"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      await page.waitForTimeout(300);
      const m = await overflow(page);
      expect(m.scroll, `${path} op 320 px en 200% schuift: ${m.out.join(", ")}`).toBeLessThanOrEqual(m.client);
      expect(m.body, `${path} op 320 px en 200%: body breder dan het scherm (${m.out.join(", ")})`).toBeLessThanOrEqual(m.client);
    }
  });

  test("320 px: Mijn reis met stops schuift niet zijwaarts", async ({ page }) => {
    const slugs = PRERENDERED.slice(0, 3).map((p) => p.slug);
    await page.addInitScript((s) => localStorage.setItem("vrijstaan:reis", JSON.stringify(s.map((slug) => ({ slug, nights: 2 })))), slugs);
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/mijn-reis");
    await expect(page.getByRole("button", { name: "Later in de reis" }).first()).toBeVisible();
    const m = await overflow(page);
    expect(m.scroll, `Mijn reis op 320 px schuift: ${m.out.join(", ")}`).toBeLessThanOrEqual(m.client);
  });

  test("820 px (tablet): tabbalk onderaan, geen desktopmenu in de kop", async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto("/zoeken");
    await expect(page.locator("header nav[aria-label=Hoofdmenu]")).toBeHidden();
    await expect(page.locator("body > nav[aria-label=Hoofdmenu], nav.fixed[aria-label=Hoofdmenu]").first()).toBeVisible();
  });

  for (const width of [320, 360, 390]) {
    test(`${width} px: cookiebalk met Ja en Nee even groot en helemaal in beeld`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/zoeken");
      const banner = page.getByRole("dialog", { name: /Mogen we bezoek tellen/ });
      await expect(banner).toBeVisible();
      const yes = await banner.getByRole("button", { name: "Ja, tel mijn bezoek" }).boundingBox();
      const no = await banner.getByRole("button", { name: "Nee, alleen wat nodig is" }).boundingBox();
      expect(yes && no).toBeTruthy();
      expect(no!.x + no!.width).toBeLessThanOrEqual(width);
      expect(no!.x).toBeGreaterThanOrEqual(0);
      expect(Math.abs(no!.width - yes!.width)).toBeLessThanOrEqual(2);
      expect(Math.abs(no!.height - yes!.height)).toBeLessThanOrEqual(2);
      const m = await overflow(page);
      expect(m.scroll).toBeLessThanOrEqual(m.client);
    });
  }

  test("cookiebalk staat vroeg in de tabvolgorde, direct na de kop", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto("/zoeken");
    await expect(page.getByRole("dialog", { name: /Mogen we bezoek tellen/ })).toBeVisible();
    let reached = false;
    for (let i = 0; i < 12 && !reached; i++) {
      await page.keyboard.press("Tab");
      reached = await page.evaluate(() => !!document.activeElement?.closest("[aria-labelledby=cookie-titel]"));
    }
    expect(reached, "cookiebalk niet binnen 12 tabs bereikt").toBe(true);
  });
});
