#!/usr/bin/env node
// Pagina-ronde (backlog 34a en 34b, C2 en C3 uit het sprintplan): loopt pagina's na op 390 en 1440 px, licht en donker,
// en maakt per stand een schermafbeelding voor docs/review/. Per stand meet het:
// - zijwaarts schuiven (scrollWidth groter dan het venster),
// - zichtbare tekst onder 14 px (de kaartbronvermelding van MapLibre is de enige uitzondering, stijlgids §4),
// - tikvlakken onder 44 × 44 px (knoppen, velden en links die niet midden in een zin staan; een ::after-vlak telt mee),
// - console- en JavaScript-fouten,
// - axe (WCAG 2.2 AA), ook in donker; de site-sweep doet axe alleen in de standaardstand,
// - huisstijl in de zichtbare tekst: gedachtestreepjes, middenpunten, pijltjes, "..." en uitroeptekens.
//
// Gebruik (CHROMIUM_PATH=/opt/pw-browsers/chromium als de Playwright-versie een andere browser verwacht): eerst `npm run build:offline`, dan `npx next start -p 3100` (met VRIJSTAAN_OFFLINE=1) in een andere terminal.
//   node scripts/pagina-ronde.mjs --uit=../docs/review/34a [--site=http://localhost:3100] [--paginas=/,/zoeken] [--reis] [--offline]
// Zonder --paginas: start, zoeken, plekpagina (de eerste uit de sitemap), Mijn reis en Dichtbij. Met --reis staat er
// vooraf een reis van vijf plekken in de opslag (zoals lab-meting.mjs), zodat Mijn reis gevuld is. Met --offline
// (backlog 34b) installeert de start eerst de service worker, daarna gaat de verbinding uit en opent het script de
// pagina's: zo meet je de offline-pagina uit `public/sw.js` (voor een pagina die nog niet bewaard is) en de bewaarde
// versies. Bestanden krijgen dan "-offline" in de naam.
// Schrijft de schermafbeeldingen als JPEG (kwaliteit 70) in de uitmap. De ruwe cijfers (ronde.json of
// ronde-offline.json) gaan naar een map buiten git: standaard <tmp>/pagina-ronde/<naam van de uitmap>/, of de map uit
// --json=<map>. Zo blijft een PR klein (taak T1 van 11 december: 1.284 regels JSON hielden #303 boven de 800). Aan het
// eind drukt het script per pagina een tabelregel af in markdown; die hoort in het verslag (README.md in de uitmap).

import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { consentVersion } from "./lab-meting.mjs";

const arg = (naam) => process.argv.find((a) => a.startsWith(`--${naam}=`))?.split("=").slice(1).join("=");
const SITE = arg("site") ?? "http://localhost:3100";
const UIT = arg("uit") ?? "pagina-ronde";
const REIS = process.argv.includes("--reis");
const OFFLINE = process.argv.includes("--offline");
const BREEDTES = [
  { naam: "390", width: 390, height: 844 },
  { naam: "1440", width: 1440, height: 900 },
];
const THEMAS = ["licht", "donker"];

/** Waar de ruwe cijfers heen gaan: de map uit --json, anders <tmp>/pagina-ronde/<naam uitmap>; nooit de uitmap zelf */
export function jsonPad(uitmap, offline, jsonMap, tmp = tmpdir()) {
  const map = jsonMap ?? join(tmp, "pagina-ronde", basename(resolve(uitmap)));
  return join(map, `ronde${offline ? "-offline" : ""}.json`);
}

/** Per pagina één markdown-tabelregel met de som over alle standen, voor het verslag */
export function samenvatting(rijen) {
  const perPad = new Map();
  for (const r of rijen) {
    const t = perPad.get(r.pad) ?? { standen: 0, zijwaarts: 0, klein: 0, vlak: 0, stijl: 0, fouten: 0, bron: 0, axe: 0 };
    t.standen += 1;
    t.zijwaarts += r.zijwaarts ? 1 : 0;
    t.klein += r.kleineTekst.length;
    t.vlak += r.kleinVlak.length;
    t.stijl += r.stijl.length;
    t.fouten += r.fouten.length;
    t.bron += r.bronfouten.length;
    t.axe += r.axe.reduce((s, v) => s + v.aantal, 0);
    perPad.set(r.pad, t);
  }
  const kop = [
    "| Pagina | Standen | Zijwaarts | Tekst < 14 px | Tikvlak < 44 px | Stijltekens | JS-fouten | Bronfouten | axe |",
    "|---|---|---|---|---|---|---|---|---|",
  ];
  const regels = [...perPad].map(
    ([pad, t]) => `| \`${pad}\` | ${t.standen} | ${t.zijwaarts} | ${t.klein} | ${t.vlak} | ${t.stijl} | ${t.fouten} | ${t.bron} | ${t.axe} |`,
  );
  return [...kop, ...regels].join("\n");
}

/** Huisstijl in zichtbare tekst (vrijstaan-stijl): geen gedachtestreepje, middenpunt, pijltje, "..." of uitroepteken */
export const STIJL = [
  { naam: "gedachtestreepje", re: / [—–] / },
  { naam: "middenpunt", re: / · / },
  { naam: "pijltje", re: /→/ },
  { naam: "drie punten", re: /\.\.\./ },
  { naam: "uitroepteken", re: /[a-z]!(\s|$)/ },
];

/** Vindt stijlfouten in een tekst; geeft per regel de naam en het stukje tekst */
export function stijlFouten(tekst) {
  const uit = [];
  for (const regel of tekst.split("\n")) {
    for (const { naam, re } of STIJL) if (re.test(regel)) uit.push({ naam, tekst: regel.trim().slice(0, 120) });
  }
  return uit;
}

async function sitemapPlek() {
  const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  return urls.filter((p) => p.startsWith("/plek/"));
}

/** Meet in de pagina: kleine tekst, kleine tikvlakken en zijwaarts schuiven */
function meetInPagina() {
  const zichtbaar = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    const s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0;
  };
  const pad = (el) => {
    const delen = [];
    for (let e = el; e && e !== document.body && delen.length < 3; e = e.parentElement) {
      delen.unshift(e.tagName.toLowerCase() + (e.id ? `#${e.id}` : ""));
    }
    return delen.join(" > ");
  };
  const kleineTekst = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.textContent.trim();
    const el = n.parentElement;
    if (!t || !el || !zichtbaar(el) || el.closest(".maplibregl-ctrl-attrib, script, style, [aria-hidden=true], .sr-only")) continue;
    const px = parseFloat(getComputedStyle(el).fontSize);
    if (px < 14) kleineTekst.push({ px, tekst: t.slice(0, 60), pad: pad(el) });
  }
  const kleinVlak = [];
  for (const el of document.querySelectorAll("a[href], button, input:not([type=hidden]), select, textarea, [role=button], summary")) {
    // De link "Naar de inhoud" is alleen zichtbaar bij focus (sr-only-focusable)
    if (!zichtbaar(el) || el.closest(".maplibregl-ctrl-attrib, .sr-only, .sr-only-focusable")) continue;
    // Een vinkje of rondje in een <label> tikt ook via het label: dan telt het vlak van het label (34b, vinkje op /melden)
    const label = el.matches("input[type=checkbox], input[type=radio]") ? el.closest("label") : null;
    let r = (label ?? el).getBoundingClientRect();
    // ::after met inset (stijlgids §5) vergroot het tikvlak; inset 0 is een link over de hele kaart
    const na = getComputedStyle(el, "::after");
    let extra = 0;
    if (na.content !== "none" && na.position === "absolute") {
      if (parseFloat(na.top) === 0 && parseFloat(na.left) === 0) {
        let blok = el.parentElement;
        while (blok && getComputedStyle(blok).position === "static") blok = blok.parentElement;
        if (blok) r = blok.getBoundingClientRect();
      } else extra = Math.max(0, -parseFloat(na.top) || 0) * 2;
    }
    const w = r.width + extra;
    const h = r.height + extra;
    if (w >= 44 && h >= 44) continue;
    // Een link midden in een zin is uitgezonderd (WCAG "inline")
    if (el.tagName === "A") {
      const ouder = el.parentElement;
      const rest = ouder ? ouder.textContent.replace(el.textContent, "").trim() : "";
      if (getComputedStyle(el).display === "inline" && rest.length > 20) continue;
    }
    kleinVlak.push({
      w: Math.round(w),
      h: Math.round(h),
      tekst: (el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || "").trim().slice(0, 50),
      pad: pad(el),
    });
  }
  return {
    zijwaarts: document.documentElement.scrollWidth > window.innerWidth + 1,
    kleineTekst,
    kleinVlak,
    tekst: document.body.innerText,
    h1: [...document.querySelectorAll("h1")].map((h) => h.textContent.trim()),
  };
}

async function ronde(browser, pad, breedte, thema, reis, offline = false) {
  const ctx = await browser.newContext({
    viewport: { width: breedte.width, height: breedte.height },
    deviceScaleFactor: 1,
    colorScheme: thema === "donker" ? "dark" : "light",
    serviceWorkers: offline ? "allow" : "block",
  });
  await ctx.addInitScript(({ version, reis }) => {
    try {
      localStorage.setItem("vrijstaan:toestemming", JSON.stringify({ analytics: false, version, at: new Date().toISOString(), id: "ronde" }));
      if (reis) localStorage.setItem("vrijstaan:reis", JSON.stringify({ v: 3, stops: reis.map((slug) => ({ slug, nights: 1 })) }));
    } catch {}
  }, { version: consentVersion(), reis });
  const page = await ctx.newPage();
  const fouten = [];
  page.on("pageerror", (e) => fouten.push(`pageerror: ${e.message}`));
  // Een foto die bij de bron weg is ("Failed to load resource") is een datafout, geen fout in de pagina: apart tellen
  const bronfouten = [];
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    (m.text().startsWith("Failed to load resource") ? bronfouten : fouten).push(`console: ${m.text().slice(0, 200)}`);
  });
  if (offline) {
    // Eerst de start met verbinding, zodat de service worker de pagina beheert; dan de verbinding uit
    await page.goto(SITE + "/", { waitUntil: "networkidle" });
    // De worker registreert alleen in een productiebuild (`next start`); zonder worker na 10 s een duidelijke fout
    const klaar = await page.evaluate(async () => {
      const wacht = (async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
          await new Promise((r) => navigator.serviceWorker.addEventListener("controllerchange", r, { once: true }));
        }
        return true;
      })();
      return Promise.race([wacht, new Promise((r) => setTimeout(() => r(false), 10_000))]);
    });
    if (!klaar) throw new Error(`Geen service worker op ${SITE} na 10 s: --offline werkt alleen met een productiebuild (next start)`);
    await ctx.setOffline(true);
    // Zonder verbinding is er geen networkidle te wachten: de pagina komt uit de worker
    await page.goto(SITE + pad, { waitUntil: "load" });
  } else {
    await page.goto(SITE + pad, { waitUntil: "networkidle" });
  }
  await page.waitForTimeout(800);
  const meting = await page.evaluate(meetInPagina);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  const bestand = `${pad === "/" ? "start" : pad.replace(/^\//, "").replace(/[/?=&]/g, "-")}${offline ? "-offline" : ""}-${breedte.naam}-${thema}.jpg`;
  await page.screenshot({ path: join(UIT, bestand), fullPage: true, type: "jpeg", quality: 70 });
  await ctx.close();
  return {
    pad,
    offline,
    breedte: breedte.naam,
    thema,
    bestand,
    h1: meting.h1,
    zijwaarts: meting.zijwaarts,
    kleineTekst: meting.kleineTekst,
    kleinVlak: meting.kleinVlak,
    stijl: stijlFouten(meting.tekst),
    fouten,
    bronfouten,
    axe: axe.violations.map((v) => ({ id: v.id, impact: v.impact, aantal: v.nodes.length, voorbeeld: v.nodes[0]?.target?.join(" ") })),
  };
}

async function main() {
  mkdirSync(UIT, { recursive: true });
  const plekken = await sitemapPlek();
  if (!plekken.length && (!arg("paginas") || REIS)) throw new Error(`Geen /plek/ in ${SITE}/sitemap.xml: geef --paginas mee`);
  const paginas = arg("paginas")?.split(",").filter(Boolean) ?? ["/", "/zoeken", plekken[0], "/mijn-reis", "/dichtbij"];
  const reis = REIS ? plekken.slice(0, 5).map((p) => p.replace("/plek/", "")) : null;
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] } : {});
  const uit = [];
  for (const pad of paginas) {
    for (const breedte of BREEDTES) {
      for (const thema of THEMAS) {
        const r = await ronde(browser, pad, breedte, thema, reis, OFFLINE);
        uit.push(r);
        console.log(
          `${pad.padEnd(40)} ${breedte.naam.padStart(4)} ${thema.padEnd(6)} zijwaarts ${r.zijwaarts ? "JA" : "nee"}, <14px ${r.kleineTekst.length}, <44px ${r.kleinVlak.length}, stijl ${r.stijl.length}, fouten ${r.fouten.length}, bronfouten ${r.bronfouten.length}, axe ${r.axe.reduce((s, v) => s + v.aantal, 0)}`,
        );
      }
    }
  }
  await browser.close();
  const json = jsonPad(UIT, OFFLINE, arg("json"));
  mkdirSync(resolve(json, ".."), { recursive: true });
  writeFileSync(json, JSON.stringify(uit, null, 2));
  console.log(`\nRuwe cijfers (buiten git): ${json}\n\n${samenvatting(uit)}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => {
  console.error(e);
  process.exit(1);
});
