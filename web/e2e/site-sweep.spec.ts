import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, ON_DEMAND, PLACES, PRERENDERED, test } from "./fixtures";
import { provinceSlug } from "../src/lib/seo-pages";
import { isIncomplete } from "../src/lib/place-status";
import type { DepartureFacts } from "../src/lib/search";
import { PROVINCES } from "../src/lib/types";

// Volledige sweep van de site (poetsronde 1 december 2026, plan.md §2A). Twee lagen:
// 1. HTTP: élke URL uit de sitemap plus de routes die er bewust niet in staan, op status, titel, beschrijving,
//    canonical, één h1, lang="nl" en lege plaatshouders ("undefined", "NaN", "[object Object]").
// 2. Browser: één of meer pagina's van elke soort, op telefoon en computer: geen JavaScript- of consolefout, niet
//    zijwaarts schuiven, elke afbeelding een alt, huisstijl in de zichtbare tekst, werkende interne links en axe.

const BROKEN = /\b(undefined|NaN|\[object Object\])\b|\[[^\]]* nog invullen\]/;

/** Pagina's met alleen onze eigen tekst: daar gelden de schrijfregels volledig (bij plekken komt tekst uit bronnen) */
const OWN_TEXT = [
  "/",
  "/over-ons",
  "/privacy",
  "/cookies",
  "/voorwaarden",
  "/disclaimer",
  "/toegankelijkheid",
  "/reviews-en-ranking",
  "/contact",
  "/melden",
  "/plek-aanmelden",
  "/plek-aanmelden?soort=eigenaar",
  "/doe-mee",
  "/dichtbij",
  "/bewaard",
  "/mijn-reis",
  "/mijn-reis/statistieken",
  "/mijn-camper",
  "/inloggen",
  "/delen",
  "/afmelden/klaar",
];

const PROVINCE = provinceSlug(PROVINCES[0]);
/** Een grijze plek (vertrekregel onbekend) die niet al als gewone plek in de lijst staat */
const incomplete = PLACES.find((p) => isIncomplete(p as unknown as DepartureFacts) && p.slug !== PRERENDERED[0].slug && p.slug !== ON_DEMAND[0].slug)!;

/** Routes met data (plekken, lijsten, landingspagina's) */
const DATA_PAGES = [
  "/zoeken",
  "/zoeken?gratis=1",
  "/uitslapers",
  "/overige-plekken",
  "/veelgestelde-vragen",
  `/camperplaatsen/${PROVINCE}`,
  `/uitslapers/${PROVINCE}`,
  `/plek/${PRERENDERED[0].slug}`,
  `/plek/${ON_DEMAND[0].slug}`,
  `/plek/${incomplete.slug}`,
];

/** Bewust buiten de sitemap, maar wel bereikbaar */
const OUTSIDE_SITEMAP = [...OWN_TEXT.filter((p) => !p.includes("?")), "/account", "/samen/onbekend"];

// Juridische en informatieve pagina's: altijd een datum van de laatste update (stijlgids, PRD lanceervoorwaarde 1)
const LEGAL = ["/privacy", "/cookies", "/voorwaarden", "/disclaimer", "/toegankelijkheid", "/melden", "/reviews-en-ranking"];

/** Haalt alle URL's uit de sitemap en zet ze om naar paden op de testserver */
async function sitemapPaths(request: import("@playwright/test").APIRequestContext): Promise<string[]> {
  let res = await request.get("/sitemap.xml");
  // Tegen Vercel krijgt de eerste aanvraag na een stille periode de oude sitemap (STALE) en start pas dan de vernieuwing.
  // Op 13 december stonden daardoor 8 plekken in de sweep die die nacht naar concept waren gegaan (404, backlog 83).
  for (let i = 0; process.env.E2E_BASE_URL && res.headers()["x-vercel-cache"] === "STALE" && i < 5; i++) {
    await new Promise((r) => setTimeout(r, 5000));
    res = await request.get("/sitemap.xml");
  }
  const xml = await res.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => {
    const u = new URL(m[1]);
    return `${u.pathname}${u.search}` || "/";
  });
}

function checkHtml(path: string, html: string): string[] {
  const problems: string[] = [];
  const h1 = html.match(/<h1[\s>]/g)?.length ?? 0;
  if (h1 !== 1) problems.push(`${path}: ${h1} keer <h1>`);
  if (!/<html[^>]*lang="nl"/.test(html)) problems.push(`${path}: geen lang="nl"`);
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
  if (title.length < 5) problems.push(`${path}: lege <title>`);
  if (!/<meta name="description" content="[^"]{20,}"/.test(html)) problems.push(`${path}: geen of korte meta description`);
  // Zichtbare tekst: scripts en stijlen eruit, dan tags weg
  const text = html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ");
  const broken = text.match(BROKEN);
  if (broken) problems.push(`${path}: tekst bevat "${broken[0]}"`);
  return problems;
}

// Tag @sweep: in CI draait deze sweep in een eigen job (`sweep` in .github/workflows/ci.yml) met een eigen tijdslimiet,
// naast de gewone e2e-job; lokaal draait hij gewoon mee met `npx playwright test`.
test.describe("site-sweep", { tag: "@sweep" }, () => {
  test.describe("sweep over HTTP", () => {
    // Alleen op één project: de server geeft dezelfde HTML aan elke browser
    test.skip(({ isMobile }) => isMobile, "HTML is gelijk op telefoon en computer");
    // Ruim: honderden plekpagina's worden bij de eerste aanvraag op de server gerenderd
    test.setTimeout(1_500_000);

    test("elke pagina uit de sitemap en daarbuiten laadt en is volledig", async ({ request }) => {
      const paths = [...new Set([...(await sitemapPaths(request)), ...OUTSIDE_SITEMAP])];
      expect(paths.length, "sitemap heeft pagina's").toBeGreaterThan(50);
      const problems: string[] = [];
      const links = new Map<string, string>(); // doel -> eerste pagina waar de link staat
      // Vier tegelijk: snel genoeg, en de andere tests in dezelfde run houden lucht
      const batched = async (list: string[], fn: (item: string) => Promise<unknown>) => {
        // Tegen een echte site rustiger (twee tegelijk, korte pauze): Vercel zet een IP na een paar duizend snelle verzoeken
        // achter een controle (403 met x-vercel-mitigated: challenge), zie docs/lab-meting-2026-12-12-sweep-productie.md
        const size = process.env.E2E_BASE_URL ? 2 : 4;
        for (let i = 0; i < list.length; i += size) {
          await Promise.all(list.slice(i, i + size).map(fn));
          if (process.env.E2E_BASE_URL) await new Promise((r) => setTimeout(r, 250));
        }
      };
      await batched(paths, async (path) => {
        let res = await request.get(path, { maxRedirects: 0 });
        // Tegen een echte site (E2E_BASE_URL) één herhaling na een korte pauze: een tijdelijke fout van de databron mag niet
        // rood geven, een blijvende wel. Lokaal (offline build) is een fout altijd een echte fout.
        // Ook een pagina zonder <h1> telt mee: "Plek niet gevonden" komt door streaming als status 200 binnen (zachte 404, backlog 33).
        if (process.env.E2E_BASE_URL && (res.status() !== 200 || !/<h1[\s>]/.test(await res.text()))) {
          await new Promise((r) => setTimeout(r, 3000));
          res = await request.get(path, { maxRedirects: 0 });
        }
        if (res.headers()["x-vercel-mitigated"]) return problems.push(`${path}: geblokkeerd door Vercel (x-vercel-mitigated: ${res.headers()["x-vercel-mitigated"]}), draai rustiger of vanaf een toegestaan adres`);
        if (res.status() !== 200) return problems.push(`${path}: status ${res.status()}`);
        const html = await res.text();
        problems.push(...checkHtml(path, html));
        for (const m of html.matchAll(/<a\s[^]*?href="(\/(?!\/)[^"#]*)"/g)) {
          const href = m[1].replace(/&amp;/g, "&");
          if (!href.startsWith("/api/") && !links.has(href)) links.set(href, path);
        }
      });
      expect(problems, `${paths.length} pagina's gecontroleerd`).toEqual([]);

      // Linkcheck over de hele site: elk intern doel dat op een van deze pagina's staat, bestaat
      const dead: string[] = [];
      await batched([...links.keys()].filter((h) => !paths.includes(h)), async (href) => {
        const res = await request.get(href, { maxRedirects: 2 });
        if (res.status() >= 400) dead.push(`${href} (${res.status()}, op ${links.get(href)})`);
      });
      expect(dead, `${links.size} interne links gecontroleerd`).toEqual([]);
    });

    test("canonical wijst naar zichzelf op elke indexeerbare pagina", async ({ request }) => {
      const paths = await sitemapPaths(request);
      const problems: string[] = [];
      for (const path of [...OWN_TEXT.filter((p) => !p.includes("?") && paths.includes(p)), ...DATA_PAGES.filter((p) => paths.includes(p))]) {
        const html = await (await request.get(path)).text();
        const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
        if (!canonical) problems.push(`${path}: geen canonical`);
        else if (new URL(canonical).pathname !== path.split("?")[0]) problems.push(`${path}: canonical ${canonical}`);
      }
      expect(problems).toEqual([]);
    });

    test("oude adressen van Zonder vertrektijd sturen door naar Uitslapers (README 152)", async ({ request }) => {
    for (const [from, to] of [["/zonder-vertrektijd", "/uitslapers"], [`/zonder-vertrektijd/${PROVINCE}?gratis=1`, `/uitslapers/${PROVINCE}?gratis=1`]]) {
      const res = await request.get(from, { maxRedirects: 0 });
      expect(res.status(), from).toBe(308);
      expect(new URL(res.headers()["location"], "http://x").pathname + new URL(res.headers()["location"], "http://x").search).toBe(to);
    }
  });

  test("onbekende pagina geeft 404 met een uitweg", async ({ request }) => {
      const res = await request.get("/deze-pagina-bestaat-niet");
      expect(res.status()).toBe(404);
      expect(await res.text()).toContain('href="/"');
    });

    test("robots.txt en sitemap zijn bereikbaar en beheer staat niet in de sitemap", async ({ request }) => {
      const robots = await (await request.get("/robots.txt")).text();
      expect(robots).toMatch(/Sitemap:/);
      expect(robots).toMatch(/Disallow: \/admin/);
      const paths = await sitemapPaths(request);
      expect(paths.filter((p) => p.startsWith("/admin") || p.startsWith("/account") || p.startsWith("/api"))).toEqual([]);
    });
  });

  /** Zichtbare problemen die een gebruiker direct ziet */
  async function inspect(page: Page, path: string, ownText: boolean): Promise<string[]> {
    const problems: string[] = [];
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (overflow > 1) problems.push(`${path}: ${overflow} px zijwaarts schuiven`);
    const noAlt = await page.locator("img:not([alt])").count();
    if (noAlt) problems.push(`${path}: ${noAlt} afbeelding(en) zonder alt`);
    const text = await page.locator("main").first().innerText().catch(() => "");
    const broken = text.match(BROKEN);
    if (broken) problems.push(`${path}: tekst bevat "${broken[0]}"`);
    if (ownText) {
      // Huisstijl (vrijstaan-stijl): geen gedachtestreepjes, geen pijltjes, geen oude knopnamen uit het woordenboek
      const rules: [RegExp, string][] = [
        [/ [—–] /, "gedachtestreepje"],
        [/→/, "pijltje"],
        [/Klopt er iets niet\?|Fout melden|Weet jij (dit|het)\?/, "oude knopnaam"],
        [/!(\s|$)/, "uitroepteken"],
      ];
      for (const [re, label] of rules) {
        const hit = text.match(re);
        if (hit) problems.push(`${path}: ${label} in "${text.slice(Math.max(0, hit.index! - 40), hit.index! + 20).replace(/\s+/g, " ")}"`);
      }
    }
    return problems;
  }

  for (const path of [...OWN_TEXT, ...DATA_PAGES]) {
    test(`sweep in de browser: ${path}`, async ({ page }) => {
      const consoleErrors: string[] = [];
      page.on("console", (m) => {
        if (m.type() !== "error") return;
        const t = m.text();
        // Netwerkfouten van diensten buiten de offline build (tegels, foto's, Supabase) zijn geen fout in onze code
        if (/Failed to load resource|net::ERR_|ERR_NAME_NOT_RESOLVED|AJAXError|Failed to fetch/.test(t)) return;
        consoleErrors.push(t);
      });
      // Cookiekeuze gemaakt, zodat de balk de layout niet bepaalt (de balk zelf heeft eigen tests)
      await page.addInitScript(() => {
        try {
          localStorage.setItem("vrijstaan:toestemming", JSON.stringify({ id: "e2e", analytics: false, version: "2026-10", at: new Date().toISOString() }));
        } catch {
          /* geen opslag */
        }
      });
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(200);
      await page.waitForLoadState("networkidle").catch(() => undefined);
      await expect(page.locator("h1").first()).toBeVisible();

      const problems = await inspect(page, path, OWN_TEXT.includes(path));
      expect(problems).toEqual([]);
      expect(consoleErrors, "geen consolefouten").toEqual([]);
    });
  }

  test.describe("juridisch", () => {
    for (const path of LEGAL) {
      test(`${path} noemt de laatste update`, async ({ page }) => {
        await page.goto(path);
        await expect(page.locator("main")).toContainText(/Laatste update:? \d{1,2} \w+ 20\d\d/);
      });
    }

    test("een account is voor 16 jaar en ouder (art. 8 AVG, art. 5 UAVG)", async ({ page }) => {
      for (const path of ["/inloggen", "/voorwaarden", "/privacy"]) {
        await page.goto(path);
        await expect(page.locator("main")).toContainText("16 jaar of ouder");
      }
    });

    test("de footer linkt naar alle juridische pagina's en de cookiekeuze", async ({ page, isMobile }) => {
      test.skip(isMobile, "zelfde footer");
      await page.goto("/over-ons");
      const footer = page.locator("footer");
      for (const href of ["/privacy", "/cookies", "/voorwaarden", "/disclaimer", "/melden", "/toegankelijkheid", "/reviews-en-ranking", "/contact"])
        await expect(footer.locator(`a[href="${href}"]`)).toHaveCount(1);
      await expect(footer.getByRole("button", { name: /Cookie-instellingen/ })).toBeVisible();
    });

    test("zonder keuze wordt er niets gemeten en zijn Ja en Nee even groot", async ({ page }) => {
      const tracked: string[] = [];
      await page.route(/\/rest\/v1\/rpc\/(track|log_consent)/, (r) => {
        tracked.push(r.request().url());
        return r.fulfill({ status: 204, body: "" });
      });
      await page.goto("/over-ons");
      const yes = page.getByRole("button", { name: /^Ja/ });
      const no = page.getByRole("button", { name: /^Nee/ });
      await expect(yes).toBeVisible();
      await expect(no).toBeVisible();
      const [a, b] = [await yes.boundingBox(), await no.boundingBox()];
      expect(Math.abs(a!.width - b!.width)).toBeLessThan(2);
      expect(Math.abs(a!.height - b!.height)).toBeLessThan(2);
      await page.waitForTimeout(500);
      expect(tracked, "geen meting vóór een keuze").toEqual([]);
      expect(await page.evaluate(() => sessionStorage.getItem("vrijstaan:sessie"))).toBeNull();
      // Nee: wel een bewijs van de keuze, nooit een meting
      await no.click();
      await page.goto("/privacy");
      await page.waitForTimeout(500);
      expect(tracked.filter((u) => u.includes("/track"))).toEqual([]);
      expect(await page.evaluate(() => sessionStorage.getItem("vrijstaan:sessie"))).toBeNull();
    });

    test("het cookiebeleid noemt elke opslagsleutel die de site schrijft", async ({ page }) => {
      // Vijf pagina's, waarvan twee met een kaart: ruimer dan de standaard 30 s
      test.setTimeout(90_000);
      // Een bezoek langs de belangrijkste pagina's, daarna alle sleutels vergelijken met de tabel op /cookies
      await page.goto("/");
      await page.getByRole("button", { name: /^Ja/ }).click();
      for (const p of ["/zoeken", `/plek/${PRERENDERED[0].slug}`, "/dichtbij", "/mijn-reis"]) {
        await page.goto(p);
        await page.locator("h1").first().waitFor();
      }
      const keys = await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter((k) => k.startsWith("vrijstaan")));
      await page.goto("/cookies");
      // Eerste kolom van de tabel (computer) of de kop van elk kaartje (telefoon), exact vergeleken
      const listed = new Set((await page.locator("main table tbody tr td:first-child, main ul li > p.font-mono").allInnerTexts()).map((t) => t.trim()));
      const missing = keys.map((k) => k.replace(/^(vrijstaan-review-concept):.*$/, "$1:…")).filter((k) => !listed.has(k));
      expect(missing).toEqual([]);
    });
  });

  test.describe("toegankelijkheid van elke soort pagina", () => {
    for (const scheme of ["light", "dark"] as const) {
      for (const path of ["/over-ons", "/privacy", "/cookies", "/voorwaarden", "/reviews-en-ranking", "/uitslapers", `/uitslapers/${PROVINCE}`, `/plek/${incomplete.slug}`, "/mijn-camper", "/mijn-reis/statistieken"]) {
        test(`axe ${scheme} ${path}`, async ({ page }) => {
          await page.emulateMedia({ colorScheme: scheme });
          await page.addInitScript(() => {
            try {
              localStorage.setItem("vrijstaan:toestemming", JSON.stringify({ id: "e2e", analytics: false, version: "2026-10", at: new Date().toISOString() }));
            } catch {
              /* geen opslag */
            }
          });
          await page.goto(path);
          await page.waitForLoadState("networkidle").catch(() => undefined);
          await page.waitForTimeout(600);
          const result = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
            .exclude(".maplibregl-canvas-container")
            .analyze();
          expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
        });
      }
    }
  });
});
