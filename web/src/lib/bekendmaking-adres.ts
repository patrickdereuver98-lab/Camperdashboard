// Adres en soort uit de titel van een officiële bekendmaking (plan camperplaatsen, stap 4b, 4 december 2026).
// De bekendmaking geeft als locatie vaak alleen de plaats; het adres staat in de titel. PDOK plaatst dat adres op het
// huisnummer, zodat we een kandidaat niet dubbel tellen naast een plek die we al hebben.

export type Soort = "besluit" | "aanvraag" | "negatief";

const NEGATIEF = /(opheff|intrek|verbod|verbied|weiger|buiten behandeling|niet[- ]ontvankelijk|vervall|beëindig|verwijder)/i;
const PROCEDURE = /(aanvraag|aangevraagd|ontwerp|ingekomen|ontvangen|ontvangst|beslistermijn|verdaag|principe|kennisgeving van|zienswijze)/i;
const BESLUIT = /(verleend|verleende|toestemming|besluit|vastgesteld|vaststelling|aanwijz|afgehandeld|vergunningvrij|melding)/i;

/** Besluit (de plek mag er komen of is er), aanvraag/procedure (nog niet zeker), of negatief (weg, verboden, geweigerd) */
export function soortBekendmaking(title: string): Soort {
  if (NEGATIEF.test(title)) return "negatief";
  // "Besluit op aanvraag" en "verleende vergunning na aanvraag" zijn besluiten; alleen een kale aanvraag niet
  if (BESLUIT.test(title) && !/^(ontwerp|ontvangen|ontvangst|ingekomen|aanvraag)/i.test(title.trim()) && !/(ontwerp|beslistermijn|verdaag|principe)/i.test(title)) return "besluit";
  if (PROCEDURE.test(title)) return "aanvraag";
  return BESLUIT.test(title) ? "besluit" : "aanvraag";
}

export type AdresKandidaat = { straat: string; nummer: number; toevoeging: string | null; postcode: string | null };

const STOP = new Set(["aan", "de", "het", "te", "in", "op", "bij", "van", "voor", "en", "locatie", "perceel", "adres", "nabij", "camperplaatsen", "camperplaats"]);

/** Straat plus huisnummer uit een titel; meerdere mogelijk ("Noordervaart 188, …, Noordervaart 186"). Geen nummer: leeg. */
export function adressenUitTitel(title: string): AdresKandidaat[] {
  const out: AdresKandidaat[] = [];
  const re = /((?:['’]t\s+)?[A-Za-zÀ-ÿ'’.-]+(?:\s+[A-Za-zÀ-ÿ'’.-]+){0,3})\s+(\d{1,4})(?:\s?-?\s?([A-Za-z])(?![A-Za-z]))?(?:\s*,?\s*(\d{4})\s?([A-Z]{2})\b)?/g;
  for (const m of title.matchAll(re)) {
    // Woorden van achteren naar voren: stop bij een voorzetsel of lidwoord dat niet bij de straat hoort
    const woorden = m[1].split(/\s+/);
    const straatWoorden: string[] = [];
    for (let i = woorden.length - 1; i >= 0; i--) {
      const w = woorden[i];
      // "aan de Wetering 2" wordt "Wetering"; PDOK vindt "De Wetering" en pdokPast controleert de volledige naam
      if (STOP.has(w.toLowerCase())) break;
      straatWoorden.unshift(w);
      if (/^['’]t$/i.test(w)) break;
    }
    const straat = straatWoorden.join(" ").replace(/^[.,-]+|[.,-]+$/g, "");
    const nummer = Number(m[2]);
    if (!straat || straat.length < 3 || !/[a-zà-ÿ]{2}/i.test(straat) || nummer < 1) continue;
    if (/^(maximaal|max|ongeveer|circa|zaaknummer|nummer|artikel|plaatsen|camperplekken|campers|kampeerplaatsen)$/i.test(straat.split(" ").at(-1)!)) continue;
    if (/^\d/.test(straat) || /\b(19|20)\d\d$/.test(m[0])) continue;
    out.push({ straat, nummer, toevoeging: m[3] ? m[3].toUpperCase() : null, postcode: m[4] ? `${m[4]}${m[5]}` : null });
  }
  return out;
}

const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

export type PdokAdres = { straatnaam: string; huisnummer: number; huisletter?: string; postcode?: string; woonplaatsnaam: string; gemeentenaam: string; centroide_ll: string };

/** Klopt het PDOK-adres met de titel? Straat staat in de titel, huisnummer gelijk, postcode gelijk als de titel er een noemt. */
export function pdokPast(title: string, a: AdresKandidaat, d: PdokAdres): boolean {
  if (d.huisnummer !== a.nummer) return false;
  if (!norm(title).includes(norm(d.straatnaam))) return false;
  if (a.postcode && d.postcode && a.postcode !== d.postcode.replace(/\s/g, "")) return false;
  if (a.toevoeging && d.huisletter && a.toevoeging !== d.huisletter.toUpperCase()) return false;
  return true;
}

/** "POINT(4.78 52.61)" naar lat/lng, alleen binnen Nederland */
export function punt(wkt: string): { lat: number; lng: number } | null {
  const m = /^POINT\((-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)\)$/.exec(wkt);
  if (!m) return null;
  const lng = Number(m[1]), lat = Number(m[2]);
  return lat >= 50.7 && lat <= 53.7 && lng >= 3.2 && lng <= 7.3 ? { lat, lng } : null;
}
