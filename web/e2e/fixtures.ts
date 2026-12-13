import { test as base, expect, type APIRequestContext, type APIResponse, type Page } from "@playwright/test";
import snapshot from "../src/data/snapshot.json";
import { rankForPrerender } from "../src/lib/prerender";
import { SKIP_ON_REMOTE } from "./remote";

type SnapPlace = { slug: string; name: string; town: string; lat: number; lng: number; completeness: number; ratingCount?: number; ratingAvg?: number; imageUrl?: string };
export const PLACES = (snapshot as unknown as { places: SnapPlace[] }).places;
const top = new Set(rankForPrerender(PLACES).map((p) => p.slug));
export const PRERENDERED = PLACES.filter((p) => top.has(p.slug));
export const ON_DEMAND = PLACES.filter((p) => !top.has(p.slug));

/** Faalt de test bij onafgevangen JavaScript-fouten in de pagina */
export const test = base.extend<{ pageErrors: Error[]; welcomeSeen: boolean; welcome: void; remoteGuard: void }>({
  remoteGuard: [
    async ({}, use, testInfo) => {
      testInfo.skip(!!process.env.E2E_BASE_URL && SKIP_ON_REMOTE.test(testInfo.file), "E2E_BASE_URL: schrijft of logt in (nagemaakte sessie), niet tegen een echte site");
      await use();
    },
    { auto: true },
  ],
  // De welkomstuitleg op de startpagina staat standaard als gezien, zodat hij andere tests niet in de weg zit.
  // e2e/onboarding.spec.ts zet dit uit met test.use({ welcomeSeen: false }).
  welcomeSeen: [true, { option: true }],
  welcome: [
    async ({ page, welcomeSeen }, use) => {
      if (welcomeSeen)
        await page.addInitScript(() => {
          try {
            localStorage.setItem("vrijstaan:welkom", JSON.stringify("e2e"));
          } catch {
            /* geen opslag */
          }
        });
      await use();
    },
    { auto: true },
  ],
  pageErrors: [
    async ({ page }, use) => {
      const errors: Error[] = [];
      page.on("pageerror", (e) => errors.push(e));
      await use(errors);
      expect(errors.map((e) => e.message), "geen JavaScript-fouten in de pagina").toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

/**
 * Een API-antwoord mag op de CDN blijven staan (bij drukte komt de kaartdata van de edge, niet van de database). Lokaal
 * (`next start`) staat `s-maxage=` in de header. Vercel gebruikt `s-maxage` zelf en haalt het weg voordat het antwoord de
 * deur uitgaat (backlog 83: live staat er `public, max-age=300`), dus tegen een echte site moet een tweede aanvraag van
 * dezelfde URL uit de edge-cache komen.
 */
export async function expectEdgeCache(request: APIRequestContext, path: string, res: APIResponse) {
  if (!process.env.E2E_BASE_URL) {
    expect(res.headers()["cache-control"]).toContain("s-maxage=");
    return;
  }
  expect(res.headers()["cache-control"]).toMatch(/\bpublic\b/);
  // Een koude URL kan de tweede keer nog MISS zijn (de cache vult zich net, of een andere edge-node): kort opnieuw vragen.
  // Gaat uit van Vercel (`x-vercel-cache`); een andere host achter E2E_BASE_URL heeft die header niet.
  await expect
    .poll(async () => (await request.get(path)).headers()["x-vercel-cache"], { message: `${path} komt uit de edge-cache`, timeout: 10_000 })
    .toMatch(/^(HIT|STALE)$/);
}

/**
 * Plekkenlijst nabootsen, ook voor `?slugs=` (Bewaard en Mijn reis halen alleen hun eigen plekken op, taak 7): de
 * hele lijst zonder parameter, anders alleen de gevraagde plekken. Een kaartuitsnede (`?bbox=`) gaat naar de server.
 */
export async function mockPlaces(page: Page, list: { slug: string }[]) {
  await page.route(/\/api\/places(\?slugs=[^&]*)?$/, (r) => {
    const slugs = new URL(r.request().url()).searchParams.get("slugs");
    if (slugs === null) return r.fulfill({ json: list });
    const wanted = new Set(slugs.split(","));
    return r.fulfill({ json: list.filter((p) => wanted.has(p.slug)) });
  });
}
