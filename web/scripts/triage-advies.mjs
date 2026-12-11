#!/usr/bin/env node
// Triage-advies voor de wachtende voorstellen in de Triage Inbox (backlog 60). Alleen lezen: het script wijzigt niets
// en keurt niets goed of af. Per voorstel een advies (afwijzen, goedkeuren na blik, nakijken) met een stuk uit de
// bewaarde tekst van de plek (private.page_texts) als bewijs, of "geen citaat".
//
//   node web/scripts/triage-advies.mjs            samenvatting (tellingen per veld en per advies)
//   node web/scripts/triage-advies.mjs --per-voorstel   Markdown-tabel per voorstel
//
// De regels zijn bewust voorzichtig: alleen "afwijzen" als de tekst zelf het veld nog noemt, "goedkeuren na blik" als de
// voorgestelde waarde letterlijk in de tekst staat, en anders "nakijken". Een mens beslist altijd (R61).
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const ADVIES = { afwijzen: "afwijzen", goedkeuren: "goedkeuren na blik", nakijken: "nakijken" };

/** Tekst zonder e-mailadressen en telefoonnummers, op één regel */
export const schoon = (t) =>
  String(t ?? "")
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[e-mail]")
    .replace(/(\+|00)?\d[\d\s().-]{8,}\d/g, (m) => (/[.,:]\d{2}\b/.test(m) && m.length < 12 ? m : "[nummer]"))
    .replace(/\s+/g, " ")
    .trim();

const TIJD = "(?:[01]?\\d|2[0-3])[:.][0-5]\\d(?:\\s*(?:uur|u))?";
const HUUR = /chalet|huisje|appartement|lodge|bungalow|trekkershut|safari|verhuur|te huur|retro|woning|hut\b|\b\d{3,}[.,]\d{2}/i;
const MAANDEN = "januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december";

/** Een stuk van de tekst rond de eerste treffer van een patroon, of null */
export function rond(tekst, patroon, voor = 60, na = 90) {
  const m = new RegExp(patroon, "i").exec(tekst);
  if (!m) return null;
  return schoon(tekst.slice(Math.max(0, m.index - voor), m.index + m[0].length + na));
}

const getalPatroon = (n) => {
  const s = String(n);
  const [h, d = ""] = s.split(".");
  const komma = d ? `${h}[.,]${d.padEnd(2, "0").slice(0, 2)}|${h}[.,]${d}` : `${h}(?:[.,]00|,-)?`;
  return `(?:€\\s*)?(?:${komma})(?!\\d)`;
};

/**
 * @param {{ field: string, nieuw: unknown, oud: unknown, quote: string | null, tekst: string | null }} v
 * @returns {{ advies: string, reden: string, bewijs: string | null }}
 */
export function advies({ field, nieuw, oud, quote, tekst }) {
  const t = String(tekst ?? "");
  const q = quote ? schoon(quote) : null;
  if (!t) return { advies: ADVIES.nakijken, reden: "geen bewaarde tekst van de plek", bewijs: q };
  const wis = nieuw === null || nieuw === undefined;

  if (!wis) {
    const geciteerd = q && schoon(t).toLowerCase().includes(q.toLowerCase().slice(0, 60));
    if (q) {
      if (geciteerd) return { advies: ADVIES.goedkeuren, reden: "het citaat staat letterlijk in de bewaarde tekst", bewijs: q };
      // Het citaat komt vaak van een andere pagina of bron dan de bewaarde tekst van de eigen website: dan is het niet te toetsen
      if (typeof nieuw === "number" && new RegExp(getalPatroon(nieuw), "i").test(q))
        return { advies: ADVIES.goedkeuren, reden: "het citaat noemt de waarde; het staat niet in de bewaarde tekst, dus de bron is niet te toetsen", bewijs: q };
      return { advies: ADVIES.nakijken, reden: "het citaat staat niet in de bewaarde tekst en bevestigt de waarde niet vanzelf", bewijs: q };
    }
    if (field === "price_eur" && typeof nieuw === "number") {
      const b = rond(t, `(?:kampeer|camper|standplaats|plek|nacht|tent)[^.]{0,70}${getalPatroon(nieuw)}|${getalPatroon(nieuw)}[^.]{0,70}(?:kampeer|camper|standplaats|plek|nacht|tent)`);
      if (b && HUUR.test(b)) return { advies: ADVIES.nakijken, reden: "het bedrag staat bij een verhuurwoord (chalet, huisje, caravan, enz.)", bewijs: b };
      return b
        ? { advies: ADVIES.goedkeuren, reden: "het bedrag staat in de tekst; geen citaat bij het voorstel", bewijs: b }
        : { advies: ADVIES.nakijken, reden: "het bedrag staat niet in de tekst", bewijs: null };
    }
    if (field === "checkout_until" && typeof nieuw === "string") {
      const [h, m] = nieuw.split(":");
      const b = rond(t, `(?:uitcheck|check-?out|vertrek)[^.]{0,80}?0?${Number(h)}[:.]${m}`) ?? rond(t, `0?${Number(h)}[:.]${m}[^.]{0,60}(?:uitcheck|check-?out|vertrek)`);
      return b
        ? { advies: ADVIES.goedkeuren, reden: "de tijd staat bij een vertrekwoord in de tekst; geen citaat bij het voorstel", bewijs: b }
        : { advies: ADVIES.nakijken, reden: "de tijd staat niet bij een vertrekwoord", bewijs: null };
    }
    return { advies: ADVIES.nakijken, reden: "geen citaat en geen regel voor dit veld", bewijs: null };
  }

  // Wissen: afwijzen als de tekst het veld nog noemt, anders nakijken. Wissen keur ik nooit aan.
  const bewijs = {
    departure: () => rond(t, `(?:uitchecken|uitcheck|check-?out|vertrektijd|vertrek|verlaten|vrij te maken)\\D{0,40}?${TIJD}`),
    checkout_until: () => rond(t, `(?:uitcheck|check-?out|vertrek)[^.]{0,80}?${TIJD}`),
    price_eur: () => rond(t, `€\\s*\\d+(?:[.,]\\d{1,2})?[^.]{0,60}(?:nacht|per|kampeer|camper|standplaats|plek)|(?:nacht|kampeer|camper|standplaats|plek)[^.]{0,60}€\\s*\\d+`),
    season: () => rond(t, `(?:open|geopend|seizoen|van)[^.]{0,40}(?:${MAANDEN})[^.]{0,40}(?:${MAANDEN})`),
    open_all_year: () => rond(t, `(?:open|geopend|bereikbaar|welkom)[^.]{0,40}(?:hele jaar|jaarrond|het gehele jaar|365 dagen)|(?:hele jaar|jaarrond|365 dagen)[^.]{0,30}(?:open|geopend)`),
    times_note: () => rond(t, `(?:aankomst|inchecken|check-?in)[^.]{0,60}${TIJD}`),
    price_extras: () => rond(t, `(?:toeristenbelasting|stroom|elektra|per persoon|hond|douche)[^.]{0,60}€\\s*\\d`),
  }[field];
  const b = bewijs ? bewijs() : null;
  // Een vertrektijd in een zin over een week, midweek of verhuur is niet de kampeertijd: dan beslist een mens
  if (b && (field === "price_eur" || field === "price_extras") && HUUR.test(b))
    return { advies: ADVIES.nakijken, reden: "het bedrag staat bij een verhuurwoord (chalet, tent te huur, enz.)", bewijs: b };
  if (b && (field === "departure" || field === "checkout_until") && /midweek|weekend|week\b|accommodatie|chalet|huur|woning|vrijdag|maandag/i.test(b))
    return { advies: ADVIES.nakijken, reden: "de tijd staat in een zin over een week of verhuur, mogelijk niet de kampeertijd", bewijs: b };
  return b
    ? { advies: ADVIES.afwijzen, reden: "de bewaarde tekst noemt dit veld nog (zie bewijs)", bewijs: b }
    : { advies: ADVIES.nakijken, reden: "geen bewijs in de bewaarde tekst, ook geen tegenbewijs", bewijs: null };
}

function sql(q) {
  const sh = fileURLToPath(new URL("./sql.sh", import.meta.url));
  return JSON.parse(execFileSync(sh, [q], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const rijen = sql(`select u.id, p.slug, u.source, u.field_changed as field, u.old_value as oud, u.new_value as nieuw, u.quote,
      u.created_at::date::text as dag, t.text as tekst
    from public.updates_queue u join public.places p on p.id = u.place_id
    left join private.page_texts t on t.place_id = u.place_id
    where u.status = 'pending' order by u.field_changed, u.created_at`);
  const uit = rijen.map((r) => ({ ...r, ...advies({ field: r.field, nieuw: r.nieuw, oud: r.oud, quote: r.quote, tekst: r.tekst }) }));
  if (process.argv.includes("--per-voorstel")) {
    console.log("| Plek | Veld | Oud | Nieuw | Advies | Reden en bewijs |\n|---|---|---|---|---|---|");
    for (const r of uit) {
      const w = (x) => (x === null || x === undefined ? "leeg" : String(x).slice(0, 40).replace(/\|/g, "/"));
      console.log(`| \`${r.slug}\` | ${r.field} | ${w(r.oud)} | ${r.nieuw === null ? "**wissen**" : w(r.nieuw)} | ${r.advies} | ${r.reden}${r.bewijs ? `: "${r.bewijs.replace(/\|/g, "/")}"` : ""} |`);
    }
  } else {
    const per = new Map();
    for (const r of uit) {
      const k = `${r.field}${r.nieuw === null ? " (wissen)" : ""}`;
      const e = per.get(k) ?? { totaal: 0, [ADVIES.afwijzen]: 0, [ADVIES.goedkeuren]: 0, [ADVIES.nakijken]: 0 };
      e.totaal++; e[r.advies]++; per.set(k, e);
    }
    console.log(`Voorstellen pending: ${uit.length}, ouder dan 7 dagen: ${uit.filter((r) => Date.now() - Date.parse(r.dag) > 7 * 864e5).length}`);
    console.log("| Veld | Totaal | Afwijzen | Goedkeuren na blik | Nakijken |\n|---|---|---|---|---|");
    for (const [k, e] of [...per].sort((a, b) => b[1].totaal - a[1].totaal)) console.log(`| ${k} | ${e.totaal} | ${e[ADVIES.afwijzen]} | ${e[ADVIES.goedkeuren]} | ${e[ADVIES.nakijken]} |`);
    const tot = (a) => uit.filter((r) => r.advies === a).length;
    console.log(`\nTotaal: afwijzen ${tot(ADVIES.afwijzen)}, goedkeuren na blik ${tot(ADVIES.goedkeuren)}, nakijken ${tot(ADVIES.nakijken)}`);
  }
}
