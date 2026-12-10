#!/usr/bin/env node
// Opbouw van de LCP van één pagina (backlog 39): waar gaat de tijd heen tussen navigatie en de grootste verf?
// Zelfde omstandigheden als lab-meting.mjs (390 px, CPU 4x, 1,6 Mbit/s, 150 ms). Per run: TTFB (eerste byte van de
// HTML), FCP, LCP, en bij een afbeelding als LCP-element: wanneer het verzoek begon, wanneer het binnen was en hoe groot.
// Gebruik: node scripts/lab-opbouw.mjs <volledige-url> [runs]      (CHROMIUM_PATH voor een eigen Chromium)
import { chromium } from "playwright";

const url = process.argv[2];
const RUNS = Number(process.argv[3] ?? 3);
if (!url) throw new Error("Geef een volledige URL op");
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

async function meet(browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => {
    localStorage.setItem("vrijstaan-cookie-keuze", "x");
    window.__lcp = null;
    new PerformanceObserver((l) => {
      const e = l.getEntries().at(-1);
      window.__lcp = { t: e.startTime, url: e.url, size: e.size, tag: e.element?.tagName ?? "" };
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await page.goto(url, { waitUntil: "load", timeout: 90_000 });
  await page.waitForTimeout(3000);
  const r = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime;
    const lcp = window.__lcp;
    const res = lcp?.url ? performance.getEntriesByType("resource").find((x) => x.name === lcp.url) : undefined;
    const dom = [...document.querySelectorAll("img")].filter((i) => i.loading !== "lazy").length;
    return {
      ttfb: nav.responseStart, html: nav.responseEnd, fcp, lcp: lcp?.t, el: lcp?.tag, bron: lcp?.url?.match(/[?&]w=\d+/)?.[0],
      voor: performance.getEntriesByType("resource").filter((x) => x.startTime < (lcp?.t ?? 0)).map((x) => ({ n: x.name.replace(/^https?:\/\//, "").slice(0, 60), s: Math.round(x.startTime), e: Math.round(x.responseEnd), b: x.encodedBodySize })),
      imgStart: res?.startTime, imgEnd: res?.responseEnd, imgBytes: res?.encodedBodySize, imgPrio: res?.initiatorType, eagerImgs: dom,
    };
  });
  await ctx.close();
  return r;
}

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] } : {});
const runs = [];
for (let i = 0; i < RUNS; i++) runs.push(await meet(browser));
await browser.close();
const f = (k) => (runs.every((r) => r[k] === undefined) ? "" : Math.round(median(runs.map((r) => r[k] ?? 0))));
console.log(`${url}, ${RUNS} runs (mediaan, ms)\n`);
console.log("| TTFB | HTML binnen | FCP | LCP | Element | Beeld gevraagd | Beeld binnen | Beeld (bytes) |\n|---|---|---|---|---|---|---|---|");
console.log(`| ${f("ttfb")} | ${f("html")} | ${f("fcp")} | ${f("lcp")} | ${runs[0].el} ${runs[0].bron ?? ""} | ${f("imgStart")} | ${f("imgEnd")} | ${f("imgBytes")} |`);

if (process.argv.includes("--bronnen")) {
  console.log("\nVerzoeken die begonnen vóór de LCP (eerste run): start, einde, bytes\n");
  for (const x of runs[0].voor.sort((a, b) => a.s - b.s)) console.log(`${String(x.s).padStart(5)} ${String(x.e).padStart(5)} ${String(x.b).padStart(7)}  ${x.n}`);
}
