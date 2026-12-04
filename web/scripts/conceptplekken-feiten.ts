// Plan camperplaatsen, stap 4b (4 december 2026, opdracht Patrick): kernfeiten voor de conceptplekken uit bekendmakingen,
// gelezen uit de officiële bekendmaking (tier 1) en één losse gidspagina per plek (tier 3), elk met letterlijk citaat.
//
// Bronnenbeleid §2: een feit uit een bekendmaking (overheid, tier 1) telt met één bron en gaat direct op de plek; een
// feit uit een gids (tier 3) heeft twee vermeldingen nodig en gaat daarom als voorstel naar de Triage Inbox
// (`updates_queue`, met citaat en bronpagina), waar Beheer beslist. Contactgegevens (website, telefoon, e-mail) gaan zoals
// in conceptplekken-contact.ts direct op lege velden. Alleen velden die bij de plek nog leeg zijn.
//
//   SUPABASE_ACCESS_TOKEN=… node --import ./tests/register.mjs scripts/conceptplekken-feiten.ts resultaat.json…           (proef)
//   SUPABASE_ACCESS_TOKEN=… node --import ./tests/register.mjs scripts/conceptplekken-feiten.ts resultaat.json… --write
import { readFileSync } from "node:fs";
import { KERNVELDEN, schoneMail, schoneWebsite, schoonFeit, schoonNummer, type Feit } from "../src/lib/feit-schoon.ts";

const PROJECT = "qkrmthrhwmmmwswmfgwc";
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) throw new Error("SUPABASE_ACCESS_TOKEN ontbreekt");
const write = process.argv.includes("--write");
const paden = process.argv.slice(2).filter((a) => !a.startsWith("--"));

async function sql<T>(query: string): Promise<T[]> {
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) throw new Error(`SQL ${res.status}: ${await res.text()}`);
  return (await res.json()) as T[];
}
const txt = (t: string) => `convert_from(decode('${Buffer.from(t, "utf8").toString("base64")}', 'base64'), 'UTF8')`;
const json = (v: unknown) => `${txt(JSON.stringify(v))}::jsonb`;

type Uit = { id: string; name: string; feiten: (Feit & { bron?: string })[] };
const uit = paden.flatMap((p) => JSON.parse(readFileSync(p, "utf8")) as Uit[]).filter((u) => /^[0-9a-f-]{36}$/.test(u.id));
const plekken = new Map(
  (await sql<Record<string, unknown> & { id: string }>(
    `select * from public.places where id in (${uit.map((u) => `'${u.id}'`).join(",")}) and merged_into is null`,
  )).map((r) => [r.id, r]),
);

const telling: Record<string, number> = {};
const tel = (k: string) => (telling[k] = (telling[k] ?? 0) + 1);
const statements: string[] = [];

for (const u of uit) {
  const p = plekken.get(u.id);
  if (!p) { tel("plek niet gevonden"); continue; }
  const direct: Record<string, unknown> = {};
  const log: unknown[] = [];
  const voorstellen: { field: string; value: unknown; quote: string; url: string }[] = [];
  for (const f of u.feiten ?? []) {
    const officieel = /^https:\/\/(zoek\.)?officielebekendmakingen\.nl\//.test(f.url ?? "") || /^https:\/\/lokaleregelgeving\.overheid\.nl\//.test(f.url ?? "");
    // Contact: direct, alleen lege velden
    if (f.field === "website" || f.field === "phone" || f.field === "email") {
      const v = f.field === "website" ? schoneWebsite(String(f.value ?? "")) : f.field === "phone" ? schoonNummer(String(f.value ?? "")) : schoneMail(String(f.value ?? ""));
      if (!v || p[f.field] != null || direct[f.field] != null) { tel(`${f.field}: overgeslagen`); continue; }
      direct[f.field] = v;
      log.push({ field: f.field, value: v, url: f.url, quote: f.quote?.slice(0, 300) });
      tel(`${f.field}: ingevuld`);
      continue;
    }
    if (!(KERNVELDEN as readonly string[]).includes(f.field)) { tel(`onbekend veld ${f.field}`); continue; }
    const s = schoonFeit(f, { kort: !officieel });
    if (!s) { tel(`${f.field}: geweigerd (formaat of citaat)`); continue; }
    if (p[s.field] != null && !(s.field === "checkout_until" && p.departure == null)) { tel(`${s.field}: al bekend`); continue; }
    if (officieel) {
      if (direct[s.field] != null) continue;
      direct[s.field] = s.value;
      log.push({ field: s.field, value: s.value, url: f.url, quote: f.quote.slice(0, 300) });
      tel(`${s.field}: direct (bekendmaking)`);
    } else {
      if (voorstellen.some((v) => v.field === s.field)) continue;
      voorstellen.push({ field: s.field, value: s.value, quote: f.quote.slice(0, 500), url: f.url.slice(0, 500) });
      tel(`${s.field}: voorstel (gids)`);
    }
  }
  // Een vaste vertrektijd heeft een tijd nodig, en een tijd een vaste vertrekregel: alleen samen
  if (direct.departure === "vast" ? direct.checkout_until == null : direct.checkout_until != null) {
    delete direct.departure; delete direct.checkout_until;
  }
  const vVelden = new Set(voorstellen.map((v) => v.field));
  if (vVelden.has("departure") !== vVelden.has("checkout_until") && !voorstellen.some((v) => v.field === "departure" && v.value !== "vast")) {
    for (let i = voorstellen.length - 1; i >= 0; i--) if (["departure", "checkout_until"].includes(voorstellen[i].field)) voorstellen.splice(i, 1);
  }
  if (!Object.keys(direct).length && !voorstellen.length) { tel("plek zonder bruikbaar feit"); continue; }
  tel("plek met minstens één feit");
  console.log(`${u.name}: direct ${JSON.stringify(direct)}; voorstel ${voorstellen.map((v) => `${v.field}=${v.value}`).join(", ") || "-"}`);
  const sets = Object.entries(direct).map(([k, v]) => `${k} = (jsonb_populate_record(null::public.places, ${json({ [k]: v })})).${k}`);
  if (sets.length) {
    statements.push(`update public.places set ${sets.join(", ")},
      sources = sources || jsonb_build_object('feiten_4dec', jsonb_build_object('at', now(), 'velden', ${json(log)}))
      where id = '${u.id}';`);
    if (direct.website) statements.push(`insert into private.scrape_queue (place_id) values ('${u.id}') on conflict (place_id) do update set next_attempt_at = now(), done_at = null;`);
  }
  for (const v of voorstellen) {
    statements.push(`insert into public.updates_queue (place_id, field_changed, old_value, new_value, source, quote, source_url)
      select '${u.id}', '${v.field}', 'null'::jsonb, ${json(v.value)}, 'pipeline', ${txt(v.quote)}, ${txt(v.url)}
      where not exists (select 1 from public.updates_queue q where q.place_id = '${u.id}' and q.field_changed = '${v.field}' and q.status = 'pending');`);
  }
}

console.log(JSON.stringify(telling, null, 1));
if (write) {
  for (const s of statements) await sql(s);
  console.log(`geschreven: ${statements.length} opdrachten`);
}
