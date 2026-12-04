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
  url.searchParams.set("rows", "1");
  url.searchParams.set("fl", "straatnaam,huisnummer,woonplaatsnaam,centroide_ll");
  const res = await fetch(url);
  if (!res.ok) return null;
  const d = ((await res.json()) as { response: { docs: PdokAdres[] } }).response.docs[0];
  // Alleen als straat, huisnummer en plaats overeenkomen; anders liever geen punt dan een verkeerd punt
  const n = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!d || !n(adres).includes(n(d.straatnaam) + String(d.huisnummer)) || n(d.woonplaatsnaam) !== n(plaats)) return null;
  return punt(d.centroide_ll);
}

type Groep = { nr: number; adres: string | null; plaats: string | null; ids: number[]; lat: number | null; lng: number | null };
type Resultaat = { nr: number; bestaat: string; naam: string | null; soort: string | null; adres: string | null; plaats: string | null; website: string | null; bewijs: string[]; toelichting: string };

const groepen = new Map<number, Groep>((JSON.parse(readFileSync(groepenPad, "utf8")) as Groep[]).map((g) => [g.nr, g]));
const resultaten = resultaatPaden.flatMap((p) => JSON.parse(readFileSync(p, "utf8")) as Resultaat[]);

const telling: Record<string, number> = {};
const tel = (k: string) => (telling[k] = (telling[k] ?? 0) + 1);
const statements: string[] = [];
const nieuw: string[] = [];
// Twee groepen kunnen dezelfde plek opleveren (bv. besluit en rectificatie); alles wordt pas na de controles geschreven
const gezien: { lat: number; lng: number; host: string | null }[] = [];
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
  if (r.bestaat !== "ja") { tel(`blijft kandidaat (${r.bestaat})`); continue; }
  const naam = r.naam?.trim();
  if (!naam || naam.length < 3 || naam.length > 120) { tel("overgeslagen: geen bruikbare naam"); continue; }
  if (!r.bewijs?.some((u) => /^https:\/\//.test(u))) { tel("overgeslagen: geen bewijs"); continue; }
  // Locatie: het adres van de zoekagent via PDOK, anders het PDOK-adres van de bekendmaking; alleen de plaats is te grof
  const p = (r.adres && r.plaats ? await pdok(r.adres, r.plaats) : null) ?? (g.adres && g.lat != null && g.lng != null ? { lat: g.lat, lng: g.lng } : null);
  if (!p) { tel("overgeslagen: geen precieze locatie"); continue; }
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
  const eerder = gezien.find((x) => dichtbij(x, p) || (host && x.host === host));
  if (dubbel || eerder) {
    tel("al bekend (dubbelcontrole)");
    statements.push(`update public.discovery_candidates set status = 'bekend', decided_at = now() where id in (${g.ids.join(",")}) and status = 'nieuw';`);
    continue;
  }
  const kind = ["camperplaats", "boerderij", "jachthaven", "camping"].includes(r.soort ?? "") ? r.soort! : "camperplaats";
  gezien.push({ ...p, host });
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
