#!/usr/bin/env node
// Lab-meting van de publieke site (LANCERING 3.3): LCP, CLS, TBT en axe per pagina, 390 px breed, CPU 4x vertraagd en
// 4G-achtig netwerk (1,6 Mbit/s, 150 ms), mediaan van N runs. Gebruik: node scripts/lab-meting.mjs [site] [runs]
// De meting vanuit een cloud-omgeving zegt iets over de pagina's, niet over echte telefoons: zie het verslag in
// docs/lab-meting-<datum>.md voor de beperkingen.
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const SITE = (process.argv[2] ?? "https://camperdashboard.vercel.app").replace(/\/$/, "");
const RUNS = Number(process.argv[3] ?? 3);

async function slug() {
  const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
  const m = [...xml.matchAll(/<loc>[^<]*?(\/plek\/[^<]+)<\/loc>/g)][0];
  return m?.[1] ?? null;
}

const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

async function meet(browser, url) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  // Cookiekeuze vooraf: de balk is niet wat we meten
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("vrijstaan:toestemming", JSON.stringify({ analytics: false, marketing: false, version: 1, at: new Date().toISOString(), id: "lab" }));
    } catch {}
    window.__lab = { lcp: 0, cls: 0, tbt: 0 };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lab.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__lab.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.startTime > 0) window.__lab.tbt += Math.max(0, e.duration - 50); }).observe({ type: "longtask", buffered: true });
  });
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

const pages = ["/", "/zoeken", "/zonder-vertrektijd", "/dichtbij", "/mijn-reis"];
const s = await slug();
if (s) pages.push(s);
// Eigen Chromium opgeven kan met CHROMIUM_PATH (cloud-omgeving: /opt/pw-browsers/chromium)
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] } : {});
console.log(`| Pagina | LCP (ms) | CLS | TBT (ms) | axe |\n|---|---|---|---|---|`);
for (const p of pages) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) runs.push(await meet(browser, SITE + p));
  const bad = runs.find((r) => r.status !== 200);
  if (bad) { console.log(`| ${p} | status ${bad.status} | | | |`); continue; }
  const axe = [...new Set(runs.flatMap((r) => r.axe))];
  console.log(`| ${p} | ${Math.round(median(runs.map((r) => r.lcp)))} | ${median(runs.map((r) => r.cls)).toFixed(3)} | ${Math.round(median(runs.map((r) => r.tbt)))} | ${axe.length ? axe.join(", ") : "0 meldingen"} |`);
}
await browser.close();
