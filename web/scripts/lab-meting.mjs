#!/usr/bin/env node
// Lab-meting van de publieke site (LANCERING 3.3): LCP, CLS, TBT en axe per pagina, 390 px breed, CPU 4x vertraagd en
// 4G-achtig netwerk (1,6 Mbit/s, 150 ms), mediaan van N runs. Gebruik: node scripts/lab-meting.mjs [site] [runs] [--eerste-bezoek]
// Standaard meet het een terugkerende bezoeker (cookiekeuze al gemaakt, geen balk); met --eerste-bezoek zonder keuze,
// zodat de cookiebalk meetelt zoals bij een nieuwe bezoeker. De kolom "LCP-element" zegt wat de grootste verf was.
// --reis zet vooraf een reis van vijf plekken (de eerste uit de sitemap) in de opslag, zodat Mijn reis gevuld is (taak
// 7); --paginas=/mijn-reis,/zoeken meet alleen die pagina's.
// De meting vanuit een cloud-omgeving zegt iets over de pagina's, niet over echte telefoons: zie het verslag in
// docs/lab-meting-<datum>.md voor de beperkingen.
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const EERSTE_BEZOEK = process.argv.includes("--eerste-bezoek");
const SITE = (args[0] ?? "https://camperdashboard.vercel.app").replace(/\/$/, "");
const RUNS = Number(args[1] ?? 3);
const REIS = process.argv.includes("--reis");
const PAGINAS = process.argv.find((a) => a.startsWith("--paginas="))?.slice("--paginas=".length).split(",");

/**
 * De versie van de cookiekeuze uit de broncode (lib/cookie-keuze.ts). Tot 9 december stond hier vast `version: 1`, terwijl de
 * site "2026-10" verwacht: de balk stond dus in elke meting, en was op zoeken het LCP-element (taak 8).
 */
export function consentVersion(src = readFileSync(new URL("../src/lib/cookie-keuze.ts", import.meta.url), "utf8")) {
  const m = src.match(/CONSENT_VERSION\s*=\s*"([^"]+)"/);
  if (!m) throw new Error("CONSENT_VERSION niet gevonden in src/lib/cookie-keuze.ts");
  return m[1];
}

async function plekken() {
  const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
  return [...xml.matchAll(/<loc>[^<]*?(\/plek\/[^<]+)<\/loc>/g)].map((m) => m[1]);
}

const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

async function meet(browser, url, reis = null) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  // Terugkerende bezoeker: cookiekeuze vooraf, met de versie die de site verwacht (anders staat de balk er toch)
  await ctx.addInitScript(({ version, eerste, reis }) => {
    try {
      if (!eerste) localStorage.setItem("vrijstaan:toestemming", JSON.stringify({ analytics: false, version, at: new Date().toISOString(), id: "lab" }));
      if (reis) localStorage.setItem("vrijstaan:reis", JSON.stringify({ v: 3, stops: reis.map((slug) => ({ slug, nights: 1 })) }));
    } catch {}
    window.__lab = { lcp: 0, el: "", cls: 0, tbt: 0 };
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        window.__lab.lcp = e.startTime;
        const el = e.element;
        window.__lab.el = !el ? "?" : el.closest("[role=dialog]") ? "cookiebalk" : el.tagName === "IMG" ? "foto" : el.tagName.toLowerCase();
      }
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__lab.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.startTime > 0) window.__lab.tbt += Math.max(0, e.duration - 50); }).observe({ type: "longtask", buffered: true });
  }, { version: consentVersion(), eerste: EERSTE_BEZOEK, reis });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  const res = await page.goto(url, { waitUntil: "load", timeout: 90_000 });
  await page.waitForTimeout(4000);
  const lab = await page.evaluate(() => window.__lab);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  await ctx.close();
  return { status: res?.status(), ...lab, axe: axe.violations.map((v) => `${v.id} (${v.nodes.length})`) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const alle = await plekken();
  const pages = PAGINAS ?? ["/", "/zoeken", "/zonder-vertrektijd", "/dichtbij", "/mijn-reis", ...alle.slice(0, 1)];
  const reis = REIS ? alle.slice(0, 5).map((p) => p.replace("/plek/", "")) : null;
  // Eigen Chromium opgeven kan met CHROMIUM_PATH (cloud-omgeving: /opt/pw-browsers/chromium)
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] } : {});
  console.log(`${EERSTE_BEZOEK ? "Eerste bezoek (geen cookiekeuze)" : `Terugkerende bezoeker (cookiekeuze ${consentVersion()})`}${reis ? `, reis van ${reis.length} plekken` : ""}, ${RUNS} runs per pagina\n`);
  console.log(`| Pagina | LCP (ms) | LCP-element | CLS | TBT (ms) | axe |\n|---|---|---|---|---|---|`);
  for (const p of pages) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) runs.push(await meet(browser, SITE + p, reis));
    const bad = runs.find((r) => r.status !== 200);
    if (bad) { console.log(`| ${p} | status ${bad.status} | | | | |`); continue; }
    const axe = [...new Set(runs.flatMap((r) => r.axe))];
    console.log(`| ${p} | ${Math.round(median(runs.map((r) => r.lcp)))} | ${[...new Set(runs.map((r) => r.el))].join(", ")} | ${median(runs.map((r) => r.cls)).toFixed(3)} | ${Math.round(median(runs.map((r) => r.tbt)))} | ${axe.length ? axe.join(", ") : "0 meldingen"} |`);
  }
  await browser.close();
}
