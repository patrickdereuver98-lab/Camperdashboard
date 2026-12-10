// Stealth-lezer (bronnenbeleid §3a): de pipeline kiest de pagina's die de Python-lezer ophaalt
import { test } from "node:test";
import assert from "node:assert/strict";
import { hasStrongPage, STEALTH_FIRST, STEALTH_PAGE_CHARS, STEALTH_SUBPAGES, stealthClaimsOk, stealthDeeper, stealthMayWipe, stealthPages, stealthPlan, workflowClaimsOk, workflowForAction } from "../supabase/functions/pipeline/stealth";

const home = new URL("https://www.camping.nl/");
const menu = (paths: string[]) => paths.map((p) => `<a href="${p}">${p.slice(1)}</a>`).join("");

test("eerste laag: vertrek en tarieven eerst, hoogstens 5", () => {
  const html = menu(["/huisregels", "/tarieven", "/faq", "/camperplaats", "/contact", "/aankomst-en-vertrek", "/faciliteiten", "/nieuws", "/fotos"]);
  const plan = stealthPlan(home, html);
  assert.equal(plan.picked.length, STEALTH_FIRST);
  assert.equal(plan.picked[0], "https://www.camping.nl/huisregels");
  assert.ok(plan.picked.includes("https://www.camping.nl/aankomst-en-vertrek"));
  assert.equal(plan.wantSitemap, false);
});

test("menu in JavaScript: vraagt de sitemap en gebruikt die", () => {
  const first = stealthPlan(home, "<div id=app></div>");
  assert.equal(first.wantSitemap, true);
  const xml = "<urlset><url><loc>https://www.camping.nl/tarieven</loc></url><url><loc>https://www.camping.nl/huisregels</loc></url></urlset>";
  const second = stealthPlan(home, "<div id=app></div>", [xml]);
  assert.equal(second.wantSitemap, false);
  assert.deepEqual(second.picked.slice(0, 2), ["https://www.camping.nl/huisregels", "https://www.camping.nl/tarieven"]);
});

// Backlog 53: drie plekken waar de vertrekzin op de site stond, maar niet op een pagina die de lezer koos
const urlset = (urls: string[]) => `<urlset>${urls.map((u) => `<url><loc>${u}</loc></url>`).join("")}</urlset>`;

test("menu zonder sterke pagina: toch de sitemap, daar staat de infopagina (Boscamping Appelscha)", () => {
  const home = new URL("https://boscampingappelscha.nl/");
  const html = menu([
    "/accommodaties/camping/camperplaats", "/faciliteiten", "/contact", "/zoek-en-boek", "/omgeving", "/nieuws",
    "/laatste-informatie-groepsaccommodatie-boscamping-appelscha", "/accommodaties/chalets", "/plattegrond-camping",
  ]);
  const first = stealthPlan(home, html);
  assert.equal(first.picked.length, 4);
  assert.equal(first.wantSitemap, true, "geen huisregels, FAQ of aankomst en vertrek in het menu");
  const xml = urlset([
    "https://www.boscampingappelscha.nl/laatste-informatie-boscamping-appelscha",
    "https://www.boscampingappelscha.nl/camperplaats-appelscha",
    "https://www.boscampingappelscha.nl/vacatures",
  ]);
  const second = stealthPlan(home, html, [xml]);
  assert.ok(second.picked.includes("https://www.boscampingappelscha.nl/camperplaats-appelscha"), second.picked.join());
  assert.ok(second.picked.includes("https://www.boscampingappelscha.nl/laatste-informatie-boscamping-appelscha"));
  assert.equal(second.wantSitemap, false);
});

test("pagina's uit een sitemap-index: de lezer haalt de onderliggende, de pipeline rankt ze (De Stamhoeve)", () => {
  const home = new URL("https://www.stamhoeve.nl/");
  const html = menu(["/minicamping/", "/huisjes/", "/faciliteiten/", "/fotos/", "/omgeving/", "/over-ons/", "/zoek-en-boek/", "/contact/", "/privacybeleid/"]);
  assert.equal(stealthPlan(home, html).wantSitemap, true);
  const index = "<sitemapindex><sitemap><loc>https://www.stamhoeve.nl/page-sitemap.xml</loc></sitemap></sitemapindex>";
  const pages = urlset(["https://www.stamhoeve.nl/veelgestelde-vragen/", "https://www.stamhoeve.nl/tarieven/"]);
  assert.deepEqual(stealthPlan(home, html, [index]).picked.slice(0, 1), ["https://www.stamhoeve.nl/faciliteiten/"], "index alleen: geen pagina's");
  const plan = stealthPlan(home, html, [index, pages]);
  assert.deepEqual(plan.picked.slice(0, 2), ["https://www.stamhoeve.nl/veelgestelde-vragen/", "https://www.stamhoeve.nl/tarieven/"]);
});

test("kleine site: algemene voorwaarden vóór de andere eigen pagina's, ook met vertrekregel (Mini-Camping Victoria)", () => {
  const home = new URL("https://mini-campingvictoria.nl/");
  const html = menu(["/camping/", "/camping-tarieven/", "/stalling/", "/fotogallerij/", "/de/", "/algemene-voorwaarden/", "/privacy-policy/"]);
  for (const focus of [false, true]) {
    const plan = stealthPlan(home, html, [], focus);
    assert.equal(plan.picked.length, STEALTH_FIRST);
    assert.ok(plan.picked.includes("https://mini-campingvictoria.nl/algemene-voorwaarden/"), `focus ${focus}: ${plan.picked.join()}`);
  }
  // Zonder focus: de herkende pagina eerst, dan de voorwaarden, dan de rest in menuvolgorde
  assert.deepEqual(stealthPlan(home, html).picked.slice(0, 3).map((u) => new URL(u).pathname), ["/camping-tarieven/", "/algemene-voorwaarden/", "/camping/"]);
});

test("kapotte %-reeks in een link laat het plan niet vallen", () => {
  const plan = stealthPlan(new URL("https://a.nl/"), '<a href="/vertrek%zz">x</a><a href="/b">b</a>');
  assert.ok(plan.picked.length > 0);
  assert.equal(hasStrongPage(["niet-een-adres"], []), false);
});

test("sterke pagina: op adres of linktekst, per modus", () => {
  const links = [{ url: "https://camping.nl/p/12", text: "Veelgestelde vragen" }, { url: "https://camping.nl/voorwaarden", text: "" }];
  assert.equal(hasStrongPage(["https://camping.nl/p/12"], links), true);
  assert.equal(hasStrongPage(["https://camping.nl/tarieven"], links), false);
  assert.equal(hasStrongPage(["https://camping.nl/voorwaarden"], links), false, "voorwaarden is alleen sterk bij focus");
  assert.equal(hasStrongPage(["https://camping.nl/voorwaarden"], links, true), true);
});

test("tweede laag past binnen 7 subpagina's", () => {
  const faq = menu(["/vertrektijden", "/check-out", "/inchecken"]) + `<a href="/reglement.pdf">Reglement</a>`;
  const seen = [home.href, ...["/a", "/b", "/c", "/d", "/e", "/f"].map((p) => new URL(p, home).href)];
  const { deeper, pdfs } = stealthDeeper(home, [faq], seen);
  assert.equal(deeper.length, STEALTH_SUBPAGES - 6);
  assert.deepEqual(pdfs, ["https://www.camping.nl/reglement.pdf"]);
});

test("aangeleverde pagina's: alleen tekst, ingekort en hoogstens 8", () => {
  const pages = stealthPages(["x".repeat(STEALTH_PAGE_CHARS + 10), 3, "", ...Array(10).fill("<p>a</p>")]);
  assert.equal(pages.length, 1 + STEALTH_SUBPAGES);
  assert.equal(pages[0].length, STEALTH_PAGE_CHARS);
  assert.deepEqual(stealthPages("geen lijst"), []);
});

test("alleen de stealth-workflow op main mag zonder sleutel", () => {
  const ok = {
    repository: "patrickdereuver98-lab/Camperdashboard",
    ref: "refs/heads/main",
    workflow_ref: "patrickdereuver98-lab/Camperdashboard/.github/workflows/stealth-lezer.yml@refs/heads/main",
    event_name: "schedule",
  };
  assert.equal(stealthClaimsOk(ok), true);
  assert.equal(stealthClaimsOk({ ...ok, event_name: "workflow_dispatch" }), true);
  assert.equal(stealthClaimsOk({ ...ok, event_name: "pull_request" }), false);
  assert.equal(stealthClaimsOk({ ...ok, ref: "refs/heads/acceptatie" }), false);
  assert.equal(stealthClaimsOk({ ...ok, repository: "iemand/Camperdashboard" }), false);
  assert.equal(stealthClaimsOk({ ...ok, workflow_ref: ok.workflow_ref.replace("stealth-lezer", "ci") }), false);
  assert.equal(stealthClaimsOk({}), false);
});

test("wissen alleen na een volledige lezing met velden", () => {
  assert.equal(stealthMayWipe(1, 6), false); // alleen de startpagina
  assert.equal(stealthMayWipe(5, 0), false); // niets gevonden
  assert.equal(stealthMayWipe(2, 3), true);
});

test("OIDC: elke actie hoort bij precies één workflow", () => {
  const claims = (file: string) => ({
    repository: "patrickdereuver98-lab/Camperdashboard",
    ref: "refs/heads/main",
    workflow_ref: `patrickdereuver98-lab/Camperdashboard/.github/workflows/${file}@refs/heads/main`,
    event_name: "schedule",
  });
  assert.equal(workflowForAction("stealth_batch"), "stealth-lezer.yml");
  assert.equal(workflowForAction("merge_master"), "data_pipeline.yml");
  assert.equal(workflowForAction("promote"), "data_pipeline.yml");
  for (const a of ["scrape", "osm", "enqueue", "verify", undefined]) assert.equal(workflowForAction(a), null);
  assert.equal(workflowClaimsOk(claims("data_pipeline.yml"), "data_pipeline.yml"), true);
  // De stealth-workflow mag geen promotie doen, en andersom
  assert.equal(workflowClaimsOk(claims("stealth-lezer.yml"), "data_pipeline.yml"), false);
  assert.equal(workflowClaimsOk(claims("data_pipeline.yml"), "stealth-lezer.yml"), false);
  assert.equal(workflowClaimsOk({ ...claims("data_pipeline.yml"), ref: "refs/heads/acceptatie" }, "data_pipeline.yml"), false);
});

test("kernfeit-focus: tot 4 PDF's, maar alleen in de ruimte die de 7 subpagina's overlaten (§3a)", () => {
  const pdfs = [1, 2, 3, 4, 5].map((n) => `/reglement-${n}.pdf`);
  const page = menu(pdfs);
  // Nog niets gelezen behalve de startpagina: ruimte genoeg
  assert.equal(stealthDeeper(home, [page], [home.href], true).pdfs.length, 4);
  assert.equal(stealthDeeper(home, [page], [home.href]).pdfs.length, 2);
  // Alle 7 subpagina's al gebruikt: niet meer dan de gewone 2
  const seen = [home.href, ...[1, 2, 3, 4, 5, 6, 7].map((n) => `https://www.camping.nl/p${n}`)];
  assert.equal(stealthDeeper(home, [page], seen, true).pdfs.length, 2);
});
