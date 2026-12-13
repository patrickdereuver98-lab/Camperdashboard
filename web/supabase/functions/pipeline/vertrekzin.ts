// Backlog 82 (12 december 2026): staat de bronzin van de oude vertrekregel nog in wat deze lezing gelezen heeft?
//
// Herlees-portie 4 (docs/data/herlees-portie-4-2026-12-12.md) gaf 36 voorstellen om de vertrekregel te wissen; bij 33
// stond de oude zin niet in de nieuwe lezing, meestal omdat de lezer minder of andere pagina's haalde. Een lezing die
// de pagina met de zin niet heeft, is geen bewijs dat de tijd fout is. De pipeline zet dan `_vertrekzin_niet_gelezen`
// in de lezing en apply_scrape maakt geen wis-voorstel (de regel bleef al staan, zie 20261120500000).
//
// De bronzin is de tijdnotitie (`times_note`): het letterlijke citaat van de extractor of de AI-lezer, eventueel met
// meer citaten achter " · ". Staat één van die citaten in de gelezen tekst, dan is de pagina gelezen en blijft het
// wis-voorstel zoals voorheen (de site zegt het niet meer, of de lezer leest de zin nu anders). Zonder controleerbaar
// citaat (geen notitie, of alleen een eigen zin van de pipeline) weten we het niet: dan ook zoals voorheen.
//
// Backlog 95 (13 december 2026): leest een lezing de vertrekregel, dan onthouden we op welke pagina de bronzin stond
// (`sources.vertrekzin_bron`, via `_vertrekzin_url`). Mist een latere lezing de zin, dan haalt de pipeline die pagina
// gericht op. Staat de zin er niet meer, dan is dat tegenbewijs en komt het wis-voorstel zoals voor 82.
//
// Zuiver (geen netwerk, geen database), zodat `web/tests/vertrekzin.test.ts` het kan testen.

import { toLines, type SeenPage } from "./ai.ts";
import { pageKey } from "./pages.ts";

/** Notities die de pipeline zelf schrijft: die staan niet letterlijk op de site */
const EIGEN_ZIN = /^(?:volgens de gegevens op de website|twee vertrektijden op de site)/i;

/** Minimaal aantal woorden per stuk citaat, zodat een los "12:00 uur" niet op elke site past */
const MIN_WOORDEN = 3;

/** Kleine letters, alleen letters en cijfers, enkele spaties: "Vertrek: vóór 11.00 uur!" wordt "vertrek vóór 11 00 uur" */
export function normaal(s: string): string {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/**
 * De controleerbare stukken van een notitie, genormaliseerd. Een citaat kan uit een kopje en een blok bestaan ("Kopje:
 * blok"), afgekapt zijn ("… midden van de zin …") en bij 420 tekens midden in een woord stoppen: daarom per stuk
 * tussen ":" en "…", en bij een afgekapt stuk zonder het eerste of laatste woord.
 */
export function citaatStukken(timesNote: string | null | undefined): string[][] {
  if (!timesNote) return [];
  const out: string[][] = [];
  const citaten = timesNote.split(/\s+·\s+/);
  // De notitie is op 420 tekens afgekapt: dan kan het laatste citaat midden in een woord stoppen
  const afgekapt = timesNote.length >= 420;
  citaten.forEach((citaat, n) => {
    // De kandidaat-lezer schrijft "<citaat> (bron: https://…)": het adres staat niet in de paginatekst
    const c = citaat.replace(/\s*\(bron:\s*\S+?\)\s*$/i, "").trim();
    if (!c || EIGEN_ZIN.test(c)) return;
    const stukken: string[] = [];
    const segmenten = c.split("…");
    segmenten.forEach((segment, j) => {
      const delen = segment.split(/:\s+/);
      delen.forEach((deel, i) => {
        let woorden = normaal(deel).split(" ").filter(Boolean);
        if (j > 0 && i === 0) woorden = woorden.slice(1);
        const laatste = i === delen.length - 1;
        if (laatste && (j < segmenten.length - 1 || (afgekapt && n === citaten.length - 1))) woorden = woorden.slice(0, -1);
        if (woorden.length >= MIN_WOORDEN) stukken.push(woorden.join(" "));
      });
    });
    if (stukken.length) out.push(stukken);
  });
  return out;
}

/**
 * Staat de bronzin van de oude vertrekregel in de gelezen pagina's (HTML of platte tekst van een PDF)?
 * `true`: minstens één stuk van een citaat staat erin. `false`: er is een controleerbaar citaat en geen enkel stuk staat erin.
 * `null`: niets om te controleren.
 */
export function vertrekzinGelezen(timesNote: string | null | undefined, pages: string[]): boolean | null {
  const citaten = citaatStukken(timesNote);
  if (!citaten.length) return null;
  const tekst = ` ${pages.map((p) => normaal(toLines(p).join(" "))).join(" ")} `;
  return staatErin(citaten, tekst);
}

// Eén stuk volstaat: een vals "gelezen" kost alleen een voorstel zoals voorheen, een vals "niet gelezen" verbergt er
// een (review 82: een kopje kan anders opgemaakt zijn dan het blok erna)
const staatErin = (citaten: string[][], tekst: string) => citaten.some((stukken) => stukken.some((s) => tekst.includes(` ${s} `)));

/** Zo lang is het stuk notitie dat bij de bron-URL wordt bewaard (gelijk aan `left(times_note, 120)` in apply_scrape) */
export const NOTITIE_KOP = 120;
export const notitieKop = (note: string) => Array.from(note).slice(0, NOTITIE_KOP).join("");

/**
 * 95: de gelezen pagina (met adres) waar de meeste stukken van de citaten op staan, of null. Hier is een vals adres de
 * dure fout (review 95): een kopje als "Vertrektijden voor campers" kan ook in het menu van de startpagina staan, en
 * dan zou een latere lezing zonder de huisregels toch "gelezen" lijken. Daarom de pagina met de meeste stukken, en
 * null bij een gelijke stand. Een PDF heeft hier geen adres (zie extractAll), dus dan ook null.
 */
export function bronPagina(timesNote: string | null | undefined, seen: SeenPage[]): string | null {
  const stukken = citaatStukken(timesNote).flat();
  if (!stukken.length) return null;
  let best: string | null = null;
  let max = 0;
  let gelijk = false;
  for (const page of seen) {
    if (!page.url || !/^https?:\/\//.test(page.url)) continue;
    const tekst = ` ${normaal(toLines(page.html).join(" "))} `;
    const n = stukken.filter((s) => tekst.includes(` ${s} `)).length;
    if (n > max) [best, max, gelijk] = [page.url, n, false];
    else if (n && n === max && !zelfdePagina(page.url, best!)) gelijk = true;
  }
  return gelijk ? null : best;
}

/** Zo veel tekst moet een gericht opgehaalde pagina hebben om als gelezen te tellen (geen cookiemuur of lege schil) */
export const MIN_TEKST = 300;

/**
 * 95: telt een gericht opgehaalde bronpagina als gelezen? Niet als hij bijna geen tekst heeft (cookiemuur,
 * controlepagina, JavaScript-schil) of gelijk is aan een pagina die al gelezen is (een zachte 404 die naar de
 * startpagina doorstuurt). Dan is het geen tegenbewijs en blijft de vlag van 82.
 */
export function bruikbareBron(html: string, seen: SeenPage[]): boolean {
  const tekst = normaal(toLines(html).join(" "));
  if (tekst.length < MIN_TEKST) return false;
  return !seen.some((p) => normaal(toLines(p.html).join(" ")) === tekst);
}

/**
 * 95: het adres van de pagina met de bronzin van de huidige notitie. Eerst `sources.vertrekzin_bron`, maar alleen als
 * die bij deze notitie hoort (Beheer of een goedgekeurd voorstel kan de notitie sindsdien veranderd hebben); anders
 * het adres dat de kandidaat-lezer achter het citaat zet ("(bron: https://…)"). Onbekend: null.
 */
export function bronAdres(sources: unknown, timesNote: string | null | undefined): string | null {
  if (!timesNote) return null;
  const b = (sources as { vertrekzin_bron?: { url?: unknown; notitie?: unknown } } | null)?.vertrekzin_bron;
  if (b && typeof b.url === "string" && /^https?:\/\//.test(b.url) && b.notitie === notitieKop(timesNote)) return b.url;
  return /\(bron:\s*(https?:\/\/[^\s)]+)\)/i.exec(timesNote)?.[1] ?? null;
}

/** Zelfde pagina (zonder www, anker en zoekdeel, behalve een WordPress-paginanummer; zie pageKey) */
export function zelfdePagina(a: string | null | undefined, b: string): boolean {
  if (!a) return false;
  try {
    return pageKey(new URL(a)).replace(/\/$/, "") === pageKey(new URL(b)).replace(/\/$/, "");
  } catch {
    return false;
  }
}
