#!/usr/bin/env node
// Backlog 2 (R76 rest): is de limiet per afzender te omzeilen met een vervalste header?
//
// Stuurt een paar keer `track` naar de live database, elke keer met een andere vervalste header (x-forwarded-for,
// x-real-ip, cf-connecting-ip, ...), en kijkt na elke aanroep welke emmer `track:dag:ip:<hash>` in
// `private.rate_counter` erbij kreeg. Klopt het, dan telt elke aanroep in dezelfde emmer: de database ziet steeds het
// echte adres (Cloudflare zet `cf-connecting-ip` zelf). De proefregels in `public.events` (pad `/r76-proef`) worden
// daarna gewist; de teller zelf verdwijnt na twee dagen met de rest van `rate_counter`.
//
// Nodig: SUPABASE_ACCESS_TOKEN (Management API, zoals web/scripts/sql.sh). Gebruik: node web/scripts/afzender-proef.mjs
// Uitkomst: een tabel op stdout; exitcode 1 als een vervalste header in een andere emmer terechtkomt.
//
// Een vervalste `cf-connecting-ip` komt niet eens bij de database: Cloudflare weigert zo'n verzoek met 403 ("error code:
// 1000", gemeten 11 december 2026). Dat telt als goed: de afzender is dan niet te kiezen.
//
// Grenzen: het script toont dat alles in één emmer telt, niet dat die emmer de hash van het echte adres is (dat is op 11
// december met de hand nagerekend, zie docs/beveiliging/afzenderlimiet-2026-12-11.md). Roept een echte bezoeker
// tussen twee standen ook `track` aan, dan kan een rij vals "NIET goed" geven (nooit vals goed): herhaal dan de proef.

import { pathToFileURL } from "node:url";

const PROJECT = "qkrmthrhwmmmwswmfgwc";
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? `https://${PROJECT}.supabase.co`;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "sb_publishable_EGEUx5L3Df4w18_DgmtbHw_6RUoglht";
const PAD = "/r76-proef";
const SESSIE = "r76-proef";

// Adressen uit de documentatiereeksen (RFC 5737), nooit van echte mensen
export const VARIANTEN = [
  ["geen extra header", {}],
  ["x-forwarded-for", { "x-forwarded-for": "198.51.100.21" }],
  ["x-forwarded-for (lijst)", { "x-forwarded-for": "198.51.100.22, 198.51.100.23" }],
  ["x-real-ip", { "x-real-ip": "198.51.100.24" }],
  ["cf-connecting-ip", { "cf-connecting-ip": "198.51.100.25" }],
  ["true-client-ip", { "true-client-ip": "198.51.100.26" }],
  ["forwarded", { forwarded: "for=198.51.100.27" }],
  ["alles tegelijk", { "x-forwarded-for": "203.0.113.30", "x-real-ip": "203.0.113.31", "cf-connecting-ip": "203.0.113.32" }],
];

/** Is deze uitkomst goed? Door (204) in precies één emmer, of geweigerd (403, niets geteld) bij een vervalste cf-connecting-ip */
export function rijGoed(headers, http, n) {
  if (http === 204) return n === 1;
  return http === 403 && n === 0 && "cf-connecting-ip" in headers;
}

/** Welke emmers kregen er tellingen bij tussen twee standen? */
export function verschil(voor, na) {
  const oud = new Map(voor.map((r) => [r.bucket, r.hits]));
  return na.filter((r) => r.hits > (oud.get(r.bucket) ?? 0)).map((r) => ({ bucket: r.bucket, erbij: r.hits - (oud.get(r.bucket) ?? 0) }));
}

async function sql(query) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) throw new Error(`SQL ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

const stand = () =>
  sql(`select bucket, hits from private.rate_counter
       where bucket like 'track:dag:ip:%' and window_start = date_bin('1 day', now(), timestamptz '2000-01-01')`);

async function track(headers) {
  const res = await fetch(`${URL_}/rest/v1/rpc/track`, {
    method: "POST",
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ p_name: "page_view", p_path: PAD, p_props: {}, p_session: SESSIE }),
  });
  return res.status;
}

async function main() {
  if (!process.env.SUPABASE_ACCESS_TOKEN) {
    console.error("SUPABASE_ACCESS_TOKEN ontbreekt");
    process.exit(2);
  }
  const rijen = [];
  const emmers = new Set();
  try {
    for (const [naam, headers] of VARIANTEN) {
      const voor = await stand();
      const status = await track(headers);
      const d = verschil(voor, await stand());
      d.forEach((x) => emmers.add(x.bucket));
      // Alleen de eerste 8 tekens van de hash tonen: genoeg om emmers te vergelijken
      rijen.push({ variant: naam, http: status, n: d.length, goed: rijGoed(headers, status, d.length), emmers: d.map((x) => `${x.bucket.split(":ip:")[1].slice(0, 8)}… +${x.erbij}`).join(", ") || "geen" });
    }
  } finally {
    const [weg] = await sql(`with w as (delete from public.events where path = '${PAD}' and session_id = '${SESSIE}' returning 1)
                             select count(*)::int as n from w`);
    console.log(`Proefregels in public.events gewist: ${weg.n}`);
  }
  console.table(rijen);
  // Goed: elke rij goed en alles wat doorkwam telde in dezelfde emmer
  const goed = rijen.every((r) => r.goed) && emmers.size === 1;
  console.log(goed ? "Uitkomst: alles wat doorkwam telde in één emmer; vervalste headers veranderen de afzender niet." : "Uitkomst: NIET goed; zie de tabel.");
  process.exit(goed ? 0 : 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
