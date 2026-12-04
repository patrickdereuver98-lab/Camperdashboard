// Plan camperplaatsen, stap 4b (4 december 2026): uitkomst van de zoekronde op verleende bekendmakingen naar conceptplekken.
// Besluit Patrick (4 december 2026, README 160): een verleende vergunning plus één vermelding elders (eigen site, gemeente,
// VVV of een gids) wordt een conceptplek die vastgezet blijft tot Beheer hem vrijgeeft. Geen gidsteksten: alleen naam,
// adres, soort en de eigen website; de scraper en de AI-lezer vullen de rest uit de eigen site.
//
//   SUPABASE_ACCESS_TOKEN=… node --import ./tests/register.mjs scripts/bekendmakingen-plekken.ts groepen.json resultaat.json…          (proef)
//   SUPABASE_ACCESS_TOKEN=… node --import ./tests/register.mjs scripts/bekendmakingen-plekken.ts groepen.json resultaat.json… --write
import { readFileSync } from "node:fs";
import { punt, type PdokAdres } from "../src/lib/bekendmaking-adres.ts";

const PROJECT = "qkrmthrhwmmmwswmfgwc";
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) throw new Error("SUPABASE_ACCESS_TOKEN ontbreekt");
const write = process.argv.includes("--write");
const [groepenPad, ...resultaatPaden] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const DUBBEL_M = 150;
const GIDS = /(park4night|campercontact|camperplaatsen|camping\.info|stellplatz|promobil|anwb|acsi|eurocampings|booking\.com|tripadvisor|campspace|pitchup|camperstop|farmcamps|kampeerclub|facebook|instagram|wa\.me|linktr\.ee|google\.|openvan|hipcamp|nomady|landvande|vvv|uitinvoorne|visit)/i;

async function sql<T>(query: string): Promise<T[]> {
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) throw new Error(`SQL ${res.status}: ${await res.text()}`);
  return (await res.json()) as T[];
}
const txt = (t: string | null | undefined) =>
  t == null ? "null" : `convert_from(decode('${Buffer.from(t, "utf8").toString("base64")}', 'base64'), 'UTF8')`;

async function pdok(adres: string, plaats: string): Promise<{ lat: number; lng: number } | null> {
  const url = new URL("https://api.pdok.nl/bzk/locatieserver/search/v3_1/free");
  url.searchParams.set("q", `${adres} ${plaats}`);
  url.searchParams.set("fq", "type:adres");
  url.searchParams.set("rows", "5");
  url.searchParams.set("fl", "straatnaam,huisnummer,huisletter,woonplaatsnaam,gemeentenaam,centroide_ll");
  const res = await fetch(url);
  if (!res.ok) return null;
  const docs = ((await res.json()) as { response: { docs: PdokAdres[] } }).response.docs;
  // Alleen als straat en huisnummer precies kloppen en de plaats de woonplaats of de gemeente is (ook "Oosterwolde Gld");
  // anders liever geen punt dan een verkeerd punt
  const n = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const d = docs.find((d) => {
    const kern = n(d.straatnaam) + String(d.huisnummer);
    const i = n(adres).indexOf(kern);
    if (i < 0 || /\d/.test(n(adres)[i + kern.length] ?? "")) return false;
    const pl = n(plaats);
    return pl === n(d.woonplaatsnaam) || pl === n(d.gemeentenaam) || pl.startsWith(n(d.woonplaatsnaam));
  });
  return d ? punt(d.centroide_ll) : null;
}

/** Straat zonder huisnummer: het punt uit de bekendmaking telt alleen als het binnen 400 m van die straat (PDOK) ligt */
async function straatPunt(straat: string, plaats: string, g: { lat: number | null; lng: number | null }): Promise<{ lat: number; lng: number } | null> {
  if (g.lat == null || g.lng == null || /\d/.test(straat)) return null;
  const url = new URL("https://api.pdok.nl/bzk/locatieserver/search/v3_1/free");
  url.searchParams.set("q", `${straat} ${plaats}`);
  url.searchParams.set("fq", "type:weg");
  url.searchParams.set("rows", "3");
  url.searchParams.set("fl", "straatnaam,woonplaatsnaam,gemeentenaam,centroide_ll");
  const res = await fetch(url);
  if (!res.ok) return null;
  const n = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const d of ((await res.json()) as { response: { docs: PdokAdres[] } }).response.docs) {
    const c = punt(d.centroide_ll);
    if (!c || n(d.straatnaam) !== n(straat) || ![n(d.woonplaatsnaam), n(d.gemeentenaam)].includes(n(plaats))) continue;
    if (Math.hypot((c.lat - g.lat) * 111_000, (c.lng - g.lng) * 68_000) <= 400) return { lat: g.lat, lng: g.lng };
  }
  return null;
}

type Groep = { nr: number; adres: string | null; plaats: string | null; ids: number[]; lat: number | null; lng: number | null };
type Resultaat = { nr: number; bestaat?: string; besluit?: string; reden?: string | null; naam: string | null; soort: string | null; adres: string | null; plaats: string | null; website: string | null; bewijs: string[]; toelichting: string };

const groepen = new Map<number, Groep>((JSON.parse(readFileSync(groepenPad, "utf8")) as Groep[]).map((g) => [g.nr, g]));
// Twee formaten: ronde 1 ("bestaat": ja/nee/onzeker/bekend) en ronde 2 ("besluit": goedgekeurd/afgekeurd/bekend, met reden)
const resultaten = resultaatPaden.flatMap((p) => JSON.parse(readFileSync(p, "utf8")) as Resultaat[]).map((r) => ({
  ...r, bestaat: r.bestaat ?? ({ goedgekeurd: "ja", bekend: "bekend", afgekeurd: "afgekeurd" } as Record<string, string>)[r.besluit ?? ""] ?? "onzeker",
}));
// Een groep met één goedgekeurde of bekende regel wordt niet ook afgekeurd (aanwijzingsbesluit met meerdere plekken)
const positief = new Set(resultaten.filter((r) => r.bestaat === "ja" || r.bestaat === "bekend").map((r) => r.nr));

const telling: Record<string, number> = {};
const tel = (k: string) => (telling[k] = (telling[k] ?? 0) + 1);
const statements: string[] = [];
const nieuw: string[] = [];
// Twee groepen kunnen dezelfde plek opleveren (bv. besluit en rectificatie); alles wordt pas na de controles geschreven
const gezien: { lat: number; lng: number; host: string | null; naam: string }[] = [];
const naamKern = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const dichtbij = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
  Math.hypot((a.lat - b.lat) * 111_000, (a.lng - b.lng) * 68_000) <= DUBBEL_M;

for (const r of resultaten) {
  const g = groepen.get(r.nr);
  if (!g) { tel("groep onbekend"); continue; }
  if (r.bestaat === "bekend") {
    tel("al bekend");
    statements.push(`update public.discovery_candidates set status = 'bekend', decided_at = now() where id in (${g.ids.join(",")}) and status = 'nieuw';`);
    continue;
  }
  if (r.bestaat === "afgekeurd") {
    if (positief.has(r.nr)) continue;
    tel(`afgekeurd: ${r.reden ?? "zonder reden"}`);
    statements.push(`update public.discovery_candidates set status = 'geen_plek', decided_at = now() where id in (${g.ids.join(",")}) and status = 'nieuw';`);
    continue;
  }
  if (r.bestaat !== "ja") { tel(`blijft kandidaat (${r.bestaat})`); continue; }
  const naam = r.naam?.trim();
  if (!naam || naam.length < 3 || naam.length > 120) { tel("overgeslagen: geen bruikbare naam"); continue; }
  if (!r.bewijs?.some((u) => /^https:\/\//.test(u))) { tel("overgeslagen: geen bewijs"); continue; }
  // Locatie: het adres van de zoekagent via PDOK, anders het PDOK-adres van de bekendmaking; alleen de plaats is te grof
  const p0 = (r.adres && r.plaats ? await pdok(r.adres, r.plaats) : null) ?? (g.adres && g.lat != null && g.lng != null ? { lat: g.lat, lng: g.lng } : null);
  const p = p0 ?? (r.adres && r.plaats ? await straatPunt(r.adres, r.plaats, g) : null);
  if (!p) { tel("overgeslagen: geen precieze locatie"); nieuw.push(`? geen locatie: ${r.naam} (${r.adres ?? "-"}, ${r.plaats ?? "-"})`); continue; }
  const website = r.website && /^https?:\/\/[^/\s]+\.[a-z]{2,}/i.test(r.website) && !GIDS.test(r.website) ? r.website.trim() : null;
  const host = website ? website.replace(/^https?:\/\/(www\.)?([^/?#]+).*$/i, "$2").toLowerCase() : null;
  const [dubbel] = await sql<{ name: string; m: number }>(`
    select p.name, round(extensions.st_distance(p.geom::extensions.geography,
             extensions.st_setsrid(extensions.st_makepoint(${p.lng}, ${p.lat}), 4326)::extensions.geography))::int m
      from public.places p
     where p.merged_into is null and p.geom is not null
       and (extensions.st_dwithin(p.geom::extensions.geography, extensions.st_setsrid(extensions.st_makepoint(${p.lng}, ${p.lat}), 4326)::extensions.geography, ${DUBBEL_M})
            or (extensions.unaccent(lower(p.name)) = extensions.unaccent(lower(${txt(naam)}))
                and extensions.st_dwithin(p.geom::extensions.geography, extensions.st_setsrid(extensions.st_makepoint(${p.lng}, ${p.lat}), 4326)::extensions.geography, 3000))
            ${host ? `or lower(regexp_replace(p.website, '^https?://(www\\.)?([^/?#]+).*$', '\\2')) = ${txt(host)}` : ""})
     limit 1`);
  const eerder = gezien.find((x) => dichtbij(x, p) || (host && x.host === host) ||
    (x.naam === naamKern(naam) && Math.hypot((x.lat - p.lat) * 111_000, (x.lng - p.lng) * 68_000) <= 3000));
  if (dubbel || eerder) {
    tel("al bekend (dubbelcontrole)");
    statements.push(`update public.discovery_candidates set status = 'bekend', decided_at = now() where id in (${g.ids.join(",")}) and status = 'nieuw';`);
    continue;
  }
  const kind = ["camperplaats", "boerderij", "jachthaven", "camping"].includes(r.soort ?? "") ? r.soort! : "camperplaats";
  gezien.push({ ...p, host, naam: naamKern(naam) });
  tel("nieuwe conceptplek");
  nieuw.push(`${naam} (${r.plaats ?? g.plaats ?? "?"})${website ? ` ${website}` : ""}`);
  statements.push(`
do $$
declare v_town text; v_province text; base text; v_slug text; n int := 1; new_id uuid;
begin
  select t.name, t.province into v_town, v_province from public.nearest_town(${p.lat}, ${p.lng}) t;
  base := public.slugify(${txt(naam)} || coalesce('-' || v_town, ''));
  v_slug := base;
  while exists (select 1 from public.places where slug = v_slug) loop n := n + 1; v_slug := base || '-' || n; end loop;
  insert into public.places (slug, name, kind, lat, lng, street, town, province, website, status, status_locked, sources)
  values (v_slug, ${txt(naam)}, '${kind}', ${p.lat}, ${p.lng}, ${txt(r.adres)}, v_town, v_province, ${txt(website)}, 'draft', true,
          jsonb_build_object('bekendmaking', jsonb_build_object('at', now(), 'candidate_ids', to_jsonb(array[${g.ids.join(",")}]),
            'urls', (select jsonb_agg(url) from public.discovery_candidates where id in (${g.ids.join(",")})),
            'bewijs', ${txt(JSON.stringify(r.bewijs.filter((u) => /^https:\/\//.test(u)).slice(0, 5)))}::jsonb,
            'toelichting', ${txt(r.toelichting?.slice(0, 300))})))
  returning id into new_id;
  ${website ? "insert into private.scrape_queue (place_id) values (new_id) on conflict (place_id) do nothing;" : ""}
  update public.discovery_candidates set status = 'toegevoegd', decided_at = now() where id in (${g.ids.join(",")});
end $$;`);
}

console.log(JSON.stringify(telling, null, 1));
for (const n of nieuw) console.log(`+ ${n}`);
if (write && statements.length) {
  for (const s of statements) await sql(s);
  console.log(`geschreven: ${statements.length} opdrachten`);
}
