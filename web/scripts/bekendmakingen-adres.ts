// Plan camperplaatsen, stap 4b (4 december 2026, akkoord Patrick): open kandidaten uit officiële bekendmakingen op het
// adres uit de titel plaatsen (PDOK Locatieserver) en opnieuw vergelijken met onze plekken. De bekendmaking geeft als
// locatie vaak alleen de plaats, waardoor een plek die we al hebben 0,7 tot 1,2 km verderop als "nieuw" telde.
//
//   SUPABASE_ACCESS_TOKEN=… node --import ./tests/register.mjs scripts/bekendmakingen-adres.ts [uit.json]           (proef)
//   SUPABASE_ACCESS_TOKEN=… node --import ./tests/register.mjs scripts/bekendmakingen-adres.ts [uit.json] --write   (schrijft)
//
// Met --write: kandidaten met een gevonden adres krijgen de PDOK-locatie, straat, postcode en plaats; ligt er een plek
// binnen 150 m, dan wordt de status 'bekend'. Negatieve besluiten (opheffen, verbod, geweigerd) worden 'geen_plek'.
// Niets wordt verzonnen: zonder passend PDOK-adres blijft de kandidaat zoals hij was.
import { writeFileSync } from "node:fs";
import { adressenUitTitel, pdokPast, punt, soortBekendmaking, type PdokAdres } from "../src/lib/bekendmaking-adres.ts";

const PROJECT = "qkrmthrhwmmmwswmfgwc";
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) throw new Error("SUPABASE_ACCESS_TOKEN ontbreekt");
const write = process.argv.includes("--write");
const uit = process.argv.slice(2).find((a) => !a.startsWith("--"));
const BEKEND_M = 150;

async function sql<T>(query: string): Promise<T[]> {
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) throw new Error(`SQL ${res.status}: ${await res.text()}`);
  return (await res.json()) as T[];
}

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/^gemeente\s+/, "").replace(/[^a-z]/g, "");
const lit = (s: string | null) => (s == null ? "null" : `'${s.replace(/'/g, "''")}'`);

async function pdok(q: string): Promise<PdokAdres[]> {
  const url = new URL("https://api.pdok.nl/bzk/locatieserver/search/v3_1/free");
  url.searchParams.set("q", q);
  url.searchParams.set("fq", "type:adres");
  url.searchParams.set("rows", "8");
  url.searchParams.set("fl", "straatnaam,huisnummer,huisletter,postcode,woonplaatsnaam,gemeentenaam,centroide_ll");
  for (let poging = 0; poging < 3; poging++) {
    const res = await fetch(url);
    if (res.ok) return ((await res.json()) as { response: { docs: PdokAdres[] } }).response.docs;
    await new Promise((r) => setTimeout(r, 1000 * (poging + 1)));
  }
  throw new Error(`PDOK faalt voor ${q}`);
}

type Kandidaat = { id: number; title: string; authority: string | null; town: string | null; lat: number | null; lng: number | null; nearest_m: number | null };

const rows = await sql<Kandidaat>(`select id, title, authority, town, lat, lng, nearest_m from public.discovery_candidates
  where source = 'officielebekendmakingen' and status = 'nieuw' order by id`);

type Uitkomst = Kandidaat & { soort: string; adres: string | null; plaats: string | null; postcode: string | null; straat: string | null; nieuw_lat: number | null; nieuw_lng: number | null };
const uitkomsten: Uitkomst[] = [];
for (const k of rows) {
  const soort = soortBekendmaking(k.title);
  let gevonden: { d: PdokAdres; p: { lat: number; lng: number } } | null = null;
  if (soort !== "negatief") {
    for (const a of adressenUitTitel(k.title)) {
      const plaats = k.town ?? k.authority ?? "";
      const docs = await pdok(`${a.straat} ${a.nummer}${a.toevoeging ?? ""} ${a.postcode ?? ""} ${plaats}`.replace(/\s+/g, " ").trim());
      for (const d of docs) {
        const p = punt(d.centroide_ll);
        // Zelfde gemeente als de afzender, of de woonplaats staat in de titel: anders kan het dezelfde straat elders zijn
        const zelfdePlek = (k.authority && norm(d.gemeentenaam) === norm(k.authority)) || norm(k.title).includes(norm(d.woonplaatsnaam));
        if (p && zelfdePlek && pdokPast(k.title, a, d)) { gevonden = { d, p }; break; }
      }
      if (gevonden) break;
    }
  }
  const d = gevonden?.d;
  uitkomsten.push({
    ...k, soort,
    adres: d ? `${d.straatnaam} ${d.huisnummer}${d.huisletter ?? ""}` : null,
    straat: d?.straatnaam ?? null, postcode: d?.postcode ?? null, plaats: d?.woonplaatsnaam ?? null,
    nieuw_lat: gevonden?.p.lat ?? null, nieuw_lng: gevonden?.p.lng ?? null,
  });
}

// Dichtstbijzijnde plek bij het PDOK-adres, in één query
const metAdres = uitkomsten.filter((u) => u.nieuw_lat != null);
const near = new Map<number, { place: string; naam: string; m: number }>();
if (metAdres.length) {
  const values = metAdres.map((u) => `(${u.id}, ${u.nieuw_lng}, ${u.nieuw_lat})`).join(",");
  const res = await sql<{ id: number; place: string; naam: string; m: number }>(`
    select v.id, n.id place, n.name naam, n.m from (values ${values}) v(id, lng, lat)
    cross join lateral (
      select p.id, p.name, round(extensions.st_distance(p.geom::extensions.geography,
               extensions.st_setsrid(extensions.st_makepoint(v.lng, v.lat), 4326)::extensions.geography))::int m
        from public.places p where p.merged_into is null and p.geom is not null
       order by p.geom operator(extensions.<->) extensions.st_setsrid(extensions.st_makepoint(v.lng, v.lat), 4326) limit 1) n`);
  for (const r of res) near.set(r.id, r);
}

const telling: Record<string, number> = {};
const tel = (k: string) => (telling[k] = (telling[k] ?? 0) + 1);
const updates: string[] = [];
const lijst = uitkomsten.map((u) => {
  const n = near.get(u.id);
  const status = u.soort === "negatief" ? "geen_plek" : n && n.m <= BEKEND_M ? "bekend" : "nieuw";
  tel(`${u.soort}${u.nieuw_lat != null ? " met adres" : " zonder adres"} → ${status}`);
  if (u.soort === "negatief") {
    updates.push(`update public.discovery_candidates set status = 'geen_plek', decided_at = now() where id = ${u.id} and status = 'nieuw';`);
  } else if (n && u.nieuw_lat != null) {
    updates.push(`update public.discovery_candidates set lat = ${u.nieuw_lat}, lng = ${u.nieuw_lng}, street = ${lit(u.adres)},
      postcode = ${lit(u.postcode)}, town = ${lit(u.plaats)}, nearest_place_id = '${n.place}', nearest_m = ${n.m}
      ${status === "bekend" ? ", status = 'bekend', decided_at = now()" : ""} where id = ${u.id} and status = 'nieuw';`);
  }
  return { id: u.id, soort: u.soort, status, titel: u.title, gemeente: u.authority, adres: u.adres, postcode: u.postcode, plaats: u.plaats,
    lat: u.nieuw_lat ?? u.lat, lng: u.nieuw_lng ?? u.lng, oud_m: u.nearest_m, plek: n?.naam ?? null, m: n?.m ?? null };
});

console.log(JSON.stringify(telling, null, 1));
for (const l of lijst.filter((l) => l.status === "bekend").slice(0, 25)) console.log(`bekend: ${l.adres}, ${l.plaats} → ${l.plek} (${l.m} m, was ${l.oud_m} m)`);
if (uit) writeFileSync(uit, JSON.stringify(lijst, null, 1));
if (write && updates.length) {
  for (let i = 0; i < updates.length; i += 100) await sql(updates.slice(i, i + 100).join("\n"));
  console.log(`geschreven: ${updates.length} kandidaten`);
}
