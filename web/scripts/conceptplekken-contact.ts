// Plan camperplaatsen, stap 4b (4 december 2026, opdracht Patrick): eigen website en contactgegevens voor de conceptplekken
// uit bekendmakingen. Invoer: resultaat van een zoekronde ({ id, website, phone, email, operator, bron[] } per plek).
// Vult alleen lege velden, nooit een gids of sociaal netwerk als website, en zet een plek met nieuwe website in de
// scrape-wachtrij zodat scraper en AI-lezer de kernfeiten van de eigen site halen. Herkomst in sources.contact_zoek.
//
//   SUPABASE_ACCESS_TOKEN=… node --import ./tests/register.mjs scripts/conceptplekken-contact.ts resultaat.json…           (proef)
//   SUPABASE_ACCESS_TOKEN=… node --import ./tests/register.mjs scripts/conceptplekken-contact.ts resultaat.json… --write
import { readFileSync } from "node:fs";

const PROJECT = "qkrmthrhwmmmwswmfgwc";
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) throw new Error("SUPABASE_ACCESS_TOKEN ontbreekt");
const write = process.argv.includes("--write");
const paden = process.argv.slice(2).filter((a) => !a.startsWith("--"));

const GIDS =
  /(park4night|campercontact|camperplaatsen\.|camping\.info|stellplatz|promobil|anwb|acsi|eurocampings|booking\.com|tripadvisor|campspace|pitchup|camperstop|farmcamps|hipcamp|nomady|campertunity|meinwomo|openvan|facebook|instagram|wa\.me|linktr\.ee|google\.|goo\.gl|youtube|tiktok|linkedin|telefoonboek|detelefoongids|kvk\.nl|bedrijvenpagina|opendi|cylex|zoek\.officielebekendmakingen)/i;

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

function schoneWebsite(u: string | null | undefined): string | null {
  if (!u) return null;
  let url: URL;
  try { url = new URL(u.trim().startsWith("http") ? u.trim() : `https://${u.trim()}`); } catch { return null; }
  if (!/^https?:$/.test(url.protocol) || !/\.[a-z]{2,}$/i.test(url.hostname) || GIDS.test(url.hostname + url.pathname)) return null;
  return url.toString();
}
function schoonNummer(t: string | null | undefined): string | null {
  if (!t) return null;
  const cijfers = t.replace(/[^\d+]/g, "").replace(/^\+31/, "0").replace(/^0031/, "0");
  if (!/^0\d{9}$/.test(cijfers) || /^014\d/.test(cijfers)) return null; // 14 0xx is het algemene nummer van een gemeente
  return t.trim();
}
function schoneMail(t: string | null | undefined): string | null {
  const m = t?.trim().toLowerCase();
  return m && /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(m) ? m : null;
}

type Uit = { id: string; name: string; website: string | null; phone: string | null; email: string | null; operator: string | null; bron: string[]; toelichting: string };
const uit = paden.flatMap((p) => JSON.parse(readFileSync(p, "utf8")) as Uit[]).filter((u) => /^[0-9a-f-]{36}$/.test(u.id));
const huidig = new Map(
  (await sql<{ id: string; website: string | null; phone: string | null; email: string | null; operator: string | null }>(
    `select id, website, phone, email, operator from public.places where id in (${uit.map((u) => `'${u.id}'`).join(",")})`,
  )).map((r) => [r.id, r]),
);

const telling: Record<string, number> = {};
const tel = (k: string) => (telling[k] = (telling[k] ?? 0) + 1);
const statements: string[] = [];
for (const u of uit) {
  const h = huidig.get(u.id);
  if (!h) { tel("plek niet gevonden"); continue; }
  const website = h.website ? null : schoneWebsite(u.website);
  if (u.website && !schoneWebsite(u.website)) tel("website geweigerd (gids of ongeldig)");
  // Dezelfde website bij een andere plek: niet invullen, dat is een dubbele plek of een koepelsite (Beheer kijkt)
  if (website) {
    // Een pagina met een pad (gemeente of VVV over deze plek) vergelijken we op de hele URL: het domein van een gemeente
    // hoort bij meer plekken. Een kale domeinnaam vergelijken we op het domein.
    const url = new URL(website);
    const host = url.hostname.replace(/^www\./, "");
    const metPad = url.pathname.replace(/\/+$/, "") !== "";
    const kern = (host + url.pathname).replace(/\/+$/, "").toLowerCase();
    const [ander] = await sql<{ name: string }>(metPad
      ? `select name from public.places where id <> '${u.id}' and merged_into is null
          and lower(regexp_replace(regexp_replace(website, '^https?://(www\\.)?', ''), '[/?#]+$', '')) = ${txt(kern)} limit 1`
      : `select name from public.places where id <> '${u.id}' and merged_into is null
          and lower(regexp_replace(website, '^https?://(www\\.)?([^/?#]+).*$', '\\2')) = ${txt(host)} limit 1`);
    if (ander) { tel("website al bij een andere plek"); console.log(`! ${u.name}: ${kern} hoort ook bij ${ander.name}`); continue; }
    tel("website ingevuld");
  }
  const phone = h.phone ? null : schoonNummer(u.phone);
  const email = h.email ? null : schoneMail(u.email);
  const operator = h.operator ? null : u.operator?.trim().slice(0, 120) || null;
  if (phone) tel("telefoon ingevuld");
  if (email) tel("e-mail ingevuld");
  if (!website && !phone && !email && !operator) { tel("niets nieuws"); continue; }
  const sets = [
    website && `website = ${txt(website)}`, phone && `phone = ${txt(phone)}`, email && `email = ${txt(email)}`, operator && `operator = ${txt(operator)}`,
  ].filter(Boolean);
  const bron = JSON.stringify((u.bron ?? []).filter((b) => /^https:\/\//.test(b)).slice(0, 5));
  statements.push(`update public.places set ${sets.join(", ")},
      sources = sources || jsonb_build_object('contact_zoek', jsonb_build_object('at', now(), 'bron', ${txt(bron)}::jsonb,
        'velden', ${txt(JSON.stringify(Object.keys({ website, phone, email, operator }).filter((k) => ({ website, phone, email, operator } as Record<string, unknown>)[k])))}::jsonb))
    where id = '${u.id}';
    ${website ? `insert into private.scrape_queue (place_id) values ('${u.id}') on conflict (place_id) do update set next_attempt_at = now(), done_at = null;` : ""}`);
  console.log(`+ ${u.name}: ${[website, phone, email, operator].filter(Boolean).join(" · ")}`);
}
console.log(JSON.stringify(telling, null, 1));
if (write) {
  for (const s of statements) await sql(s);
  console.log(`geschreven: ${statements.length} plekken`);
}
