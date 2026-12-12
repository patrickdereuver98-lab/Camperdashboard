/**
 * A2 (sprintplan 8 december 2026): de statusbalk bovenin de beheer-startpagina. Zes lampjes (site, laatste lezing,
 * back-up, deploy, fouten, alarmmail) met groen, oranje, rood of grijs en altijd een reden. Elke kleur komt uit public.admin_dashboard()
 * (sleutels `apis`, `errors` en `status`, migratie 20261208230000_statusbalk); zonder bron is het lampje grijs met
 * "geen gegevens", nooit groen. Los van React zodat de regels te testen zijn.
 */

export type Toon = "ok" | "warn" | "bad" | "off";

export type StatusLamp = { key: "site" | "lezing" | "backup" | "deploy" | "fouten" | "alarm"; label: string; toon: Toon; waarde: string; reden: string };

type Melding = { at: string; status: string; message: string | null } | null;

export type StatusBron = {
  generated_at: string;
  apis: { source: string; status: "ok" | "failed"; at: string; ms: number | null; message: string | null; failed_24h: number; total_24h: number }[];
  errors: { by_source: { source: string; level: string; count: number }[] };
  jobs: { name: string; active: boolean; failed_24h: number }[];
  status?: {
    web_last: string | null;
    stealth_last: string | null;
    /** D2 (migratie 20261210040000_leeskanalen): werk dat klaarstaat per kanaal en sinds wanneer; ontbreekt bij de oude RPC */
    web_ready?: number;
    web_ready_since?: string | null;
    stealth_ready?: number;
    stealth_ready_since?: string | null;
    scrape_paused: boolean;
    rem_paused_at: string | null;
    backup: Melding;
    deploy: Melding;
    /** Backlog 72 (migratie 20261212120000_alarm_lampje): de alarmmail van de bewaking; ontbreekt bij de oude RPC. Nooit het adres zelf. */
    alarm?: {
      adres_ingesteld: boolean;
      laatste_run: { at: string; mail: "verstuurd" | "niets_nieuw" | "geen_adres" | "mislukt"; nieuw: number; opgelost: number } | null;
      laatste_mail: string | null;
    };
  };
};

/** Termijnen van de balk. Lezing en wachtend werk gelijk aan de bewaking (check-health.mjs: 48 uur, 3 uur en 24 uur zijn een storing). */
export const TERMIJN = {
  /** ops_probe meet elke 10 minuten; zonder meting na dit aantal minuten is de meting zelf het probleem */
  siteMeetMin: 30,
  /** Laatste geslaagde lezing (gewone of stealth-lezer): tot 24 uur groen, tot 48 uur oranje, daarna rood */
  lezingOranjeUur: 24,
  lezingRoodUur: 48,
  /**
   * D2: werk dat klaarstaat en niet wordt opgepakt. Rood gelijk aan de bewaking (check-health.mjs). De gewone lezer
   * pakt elke 15 seconden op; de stealth-lezer start in de praktijk elke 8 tot 14 uur (GitHub), dus oranje pas daarna.
   */
  webWachtOranjeUur: 1,
  webWachtRoodUur: 3,
  stealthWachtOranjeUur: 16,
  stealthWachtRoodUur: 24,
  /** Back-up draait wekelijks (backup.yml, zondag): na 8 dagen is er één gemist, na 15 dagen twee */
  backupOranjeDagen: 8,
  backupRoodDagen: 15,
  /** De bewaker draait elk uur alarm.mjs: na 3 uur zonder run is er een gemist, na 12 uur is de bewaking stil */
  alarmOranjeUur: 3,
  alarmRoodUur: 12,
} as const;

const UUR = 3_600_000;

/** "3 min geleden", "2 uur geleden", "4 dagen geleden" */
export function ago(ts: string | null, now: number): string {
  if (!ts) return "nooit";
  const t = new Date(ts).getTime();
  if (Number.isNaN(t)) return "onbekend";
  const s = Math.max(0, (now - t) / 1000);
  if (s < 90) return "zojuist";
  if (s < 3600) return `${Math.round(s / 60)} min geleden`;
  if (s < 86400 * 2) return `${Math.round(s / 3600)} uur geleden`;
  return `${Math.round(s / 86400)} dagen geleden`;
}

const nf = new Intl.NumberFormat("nl-NL");
const datum = (ts: string) =>
  new Date(ts).toLocaleDateString("nl-NL", { day: "numeric", month: "long", timeZone: "Europe/Amsterdam" });

function siteLamp(d: StatusBron, now: number): StatusLamp {
  const base = { key: "site", label: "Site" } as const;
  const a = d.apis.find((x) => x.source === "site");
  if (!a || !a.total_24h) return { ...base, toon: "off", waarde: "Geen gegevens", reden: "Geen meting van de site in de laatste 24 uur" };
  const oud = (now - new Date(a.at).getTime()) / 60000 > TERMIJN.siteMeetMin;
  if (a.status === "failed") return { ...base, toon: "bad", waarde: "Storing", reden: a.message ? `Laatste meting mislukt: ${a.message}` : "Laatste meting mislukt" };
  if (oud) return { ...base, toon: "warn", waarde: "Bereikbaar", reden: `Laatste meting ${ago(a.at, now)}; verwacht elke 10 minuten` };
  if (a.failed_24h) return { ...base, toon: "warn", waarde: "Wisselend", reden: `${nf.format(a.failed_24h)} van ${nf.format(a.total_24h)} metingen mislukten in 24 uur` };
  return { ...base, toon: "ok", waarde: "Bereikbaar", reden: `Gemeten ${ago(a.at, now)}${a.ms !== null ? `, ${nf.format(a.ms)} ms` : ""}` };
}

function lezingLamp(d: StatusBron, now: number): StatusLamp {
  const base = { key: "lezing", label: "Laatste lezing" } as const;
  const s = d.status;
  if (!s) return { ...base, toon: "off", waarde: "Geen gegevens", reden: "Statusgegevens ontbreken (migratie 20261208230000 nog niet live)" };
  const laatst =
    [s.web_last, s.stealth_last]
      .filter((x): x is string => !!x && !Number.isNaN(Date.parse(x)))
      .sort((a, b) => Date.parse(a) - Date.parse(b))
      .at(-1) ?? null;
  if (s.scrape_paused) {
    const rem = s.rem_paused_at ? `; de herlees-rem greep in op ${datum(s.rem_paused_at)}` : "";
    return { ...base, toon: "bad", waarde: "Scraper uit", reden: `De taken scrape en scrape-refresh staan uit${rem}` };
  }
  // D2: een kanaal dat klaarstaand werk laat liggen is stil, ook als het andere kanaal net las
  const stil = wachtLamp(s, now);
  if (stil?.toon === "bad") return { ...base, ...stil };
  if (!laatst) return stil ? { ...base, ...stil } : { ...base, toon: "off", waarde: "Geen gegevens", reden: "Nog geen geslaagde lezing in de wachtrijen" };
  const uur = (now - new Date(laatst).getTime()) / UUR;
  const kanaal = laatst === s.web_last ? "gewone lezer" : "stealth-lezer";
  const toon: Toon = uur > TERMIJN.lezingRoodUur ? "bad" : uur > TERMIJN.lezingOranjeUur ? "warn" : "ok";
  if (stil && toon !== "bad") return { ...base, ...stil };
  const extra = toon === "ok" ? "" : ` (meer dan ${toon === "bad" ? TERMIJN.lezingRoodUur : TERMIJN.lezingOranjeUur} uur)`;
  return { ...base, toon, waarde: ago(laatst, now), reden: `Laatste geslaagde lezing door de ${kanaal}${extra}` };
}

/**
 * Het ergste kanaal met werk dat te lang klaarstaat terwijl het kanaal zelf ook zo lang niets las (oranje of rood), of
 * null als elk kanaal bijhoudt of de RPC het niet levert.
 */
function wachtLamp(s: NonNullable<StatusBron["status"]>, now: number): Pick<StatusLamp, "toon" | "waarde" | "reden"> | null {
  const kanalen = [
    { naam: "De gewone lezer", n: s.web_ready, since: s.web_ready_since, last: s.web_last, oranje: TERMIJN.webWachtOranjeUur, rood: TERMIJN.webWachtRoodUur },
    { naam: "De stealth-lezer", n: s.stealth_ready, since: s.stealth_ready_since, last: s.stealth_last, oranje: TERMIJN.stealthWachtOranjeUur, rood: TERMIJN.stealthWachtRoodUur },
  ];
  let ergste: (Pick<StatusLamp, "toon" | "waarde" | "reden"> & { uur: number }) | null = null;
  for (const k of kanalen) {
    if (!k.n || !k.since || Number.isNaN(Date.parse(k.since))) continue;
    const uur = (now - Date.parse(k.since)) / UUR;
    // Las het kanaal zelf binnen de termijn, dan werkt het een opstoot weg en is het niet stil (code-review)
    const sindsLezing = k.last && !Number.isNaN(Date.parse(k.last)) ? (now - Date.parse(k.last)) / UUR : Infinity;
    const toon: Toon | null = uur > k.rood && sindsLezing > k.rood ? "bad" : uur > k.oranje && sindsLezing > k.oranje ? "warn" : null;
    if (!toon) continue;
    const kandidaat = {
      toon,
      uur,
      waarde: toon === "bad" ? "Kanaal stil" : "Loopt achter",
      reden: `${k.naam} laat ${nf.format(k.n)} ${k.n === 1 ? "plek liggen die" : "plekken liggen die"} al ${ago(k.since, now).replace(" geleden", "")} ${k.n === 1 ? "klaarstaat" : "klaarstaan"} (meer dan ${toon === "bad" ? k.rood : k.oranje} uur)`,
    };
    if (!ergste || (toon === "bad" && ergste.toon !== "bad") || (toon === ergste.toon && uur > ergste.uur)) ergste = kandidaat;
  }
  return ergste && { toon: ergste.toon, waarde: ergste.waarde, reden: ergste.reden };
}

function backupLamp(d: StatusBron, now: number): StatusLamp {
  const base = { key: "backup", label: "Back-up" } as const;
  const b = d.status?.backup;
  if (!b) return { ...base, toon: "off", waarde: "Geen gegevens", reden: "Geen back-up gemeld in de laatste 30 dagen" };
  if (b.status === "failed") return { ...base, toon: "bad", waarde: "Mislukt", reden: `Back-up van ${datum(b.at)} mislukt${b.message ? `: ${b.message}` : ""}` };
  if (b.status !== "ok" && b.status !== "warn") return { ...base, toon: "off", waarde: "Onbekend", reden: `Onbekende status "${b.status}" in de melding` };
  const dagen = (now - new Date(b.at).getTime()) / (24 * UUR);
  const toon: Toon = dagen > TERMIJN.backupRoodDagen ? "bad" : dagen > TERMIJN.backupOranjeDagen ? "warn" : b.status === "warn" ? "warn" : "ok";
  const reden =
    dagen > TERMIJN.backupOranjeDagen
      ? `Laatste back-up op ${datum(b.at)}; hij hoort elke week te draaien`
      : b.message ?? `Back-up van ${datum(b.at)} geslaagd`;
  return { ...base, toon, waarde: ago(b.at, now), reden };
}

function deployLamp(d: StatusBron, now: number): StatusLamp {
  const base = { key: "deploy", label: "Deploy" } as const;
  const m = d.status?.deploy;
  if (!m) return { ...base, toon: "off", waarde: "Geen gegevens", reden: "Deploys melden zich nog niet in de database" };
  if (m.status === "failed") return { ...base, toon: "bad", waarde: "Mislukt", reden: `Deploy van ${datum(m.at)} mislukt${m.message ? `: ${m.message}` : ""}` };
  if (m.status !== "ok" && m.status !== "warn") return { ...base, toon: "off", waarde: "Onbekend", reden: `Onbekende status "${m.status}" in de melding` };
  return { ...base, toon: m.status === "warn" ? "warn" : "ok", waarde: ago(m.at, now), reden: m.message ?? `Deploy op ${datum(m.at)}` };
}

function foutenLamp(d: StatusBron): StatusLamp {
  const base = { key: "fouten", label: "Fouten (24 uur)" } as const;
  const fouten = d.errors.by_source.filter((e) => e.level === "error").reduce((a, e) => a + e.count, 0);
  const taken = d.jobs.filter((j) => j.active && j.failed_24h > 0);
  const delen = [
    fouten ? `${nf.format(fouten)} in de logboeken` : "",
    taken.length ? `${taken.length} ${taken.length === 1 ? "geplande taak" : "geplande taken"} met mislukte runs` : "",
  ].filter(Boolean);
  if (!delen.length) return { ...base, toon: "ok", waarde: "Geen", reden: "Geen fouten in de logboeken en geen mislukte taken" };
  const waarde = fouten
    ? `${nf.format(fouten)} ${fouten === 1 ? "fout" : "fouten"}`
    : `${taken.length} ${taken.length === 1 ? "taak" : "taken"} mislukt`;
  return { ...base, toon: "warn", waarde, reden: delen.join(", ") };
}

/**
 * Backlog 72: kan de alarmmail uit? Zonder adres in private.alarm_instelling gaat er geen mail uit, hoe groen de rest
 * ook is (vraag P24). Het adres zelf staat nooit in de uitkomst, alleen of het er is.
 */
function alarmLamp(d: StatusBron, now: number): StatusLamp {
  const base = { key: "alarm", label: "Alarmmail" } as const;
  const a = d.status?.alarm;
  if (!a) return { ...base, toon: "off", waarde: "Geen gegevens", reden: "Statusgegevens van de alarmmail ontbreken (migratie 20261212120000 nog niet live)" };
  if (!a.adres_ingesteld) return { ...base, toon: "warn", waarde: "Geen adres", reden: "Geen adres ingesteld: er gaat geen alarmmail uit" };
  const run = a.laatste_run;
  if (!run || Number.isNaN(Date.parse(run.at))) return { ...base, toon: "off", waarde: "Geen run", reden: "De bewaking heeft nog niet gedraaid" };
  const uur = (now - Date.parse(run.at)) / UUR;
  const mail = a.laatste_mail ? `laatste mail ${ago(a.laatste_mail, now)}` : "nog geen mail verstuurd";
  if (uur > TERMIJN.alarmRoodUur) return { ...base, toon: "bad", waarde: "Bewaking stil", reden: `Laatste run ${ago(run.at, now)}; hij hoort elk uur te draaien` };
  if (run.mail === "mislukt") return { ...base, toon: "bad", waarde: "Mail mislukt", reden: `Laatste run ${ago(run.at, now)}: de mail kon niet worden verstuurd` };
  if (uur > TERMIJN.alarmOranjeUur) return { ...base, toon: "warn", waarde: "Run gemist", reden: `Laatste run ${ago(run.at, now)}; hij hoort elk uur te draaien` };
  if (run.mail === "geen_adres") return { ...base, toon: "warn", waarde: "Geen adres", reden: "Geen adres ingesteld: er gaat geen alarmmail uit" };
  return { ...base, toon: "ok", waarde: ago(run.at, now), reden: `Laatste run ${ago(run.at, now)}, ${mail}` };
}

/** De zes lampjes in vaste volgorde. `now` in ms (de tijd van de meting, niet van de browser). */
export function statusbalk(d: StatusBron, now: number): StatusLamp[] {
  return [siteLamp(d, now), lezingLamp(d, now), backupLamp(d, now), deployLamp(d, now), foutenLamp(d), alarmLamp(d, now)];
}

/** Samenvatting voor de kop: het ergste lampje telt; grijs telt niet als probleem. */
export function statusSamenvatting(lampen: StatusLamp[]): { toon: Toon; tekst: string } {
  const rood = lampen.filter((l) => l.toon === "bad").length;
  const oranje = lampen.filter((l) => l.toon === "warn").length;
  if (rood) return { toon: "bad", tekst: `${rood} ${rood === 1 ? "storing" : "storingen"}` };
  if (oranje) return { toon: "warn", tekst: `${oranje} ${oranje === 1 ? "aandachtspunt" : "aandachtspunten"}` };
  return { toon: "ok", tekst: "Alles in orde" };
}

/** Reden bij een taak die uit staat: alleen wat in de database staat (herlees-rem) of wat bewust is besloten. */
export function jobOffReason(name: string, remPausedAt: string | null | undefined): string | null {
  if (BEWUST_UIT[name]) return BEWUST_UIT[name];
  if (SCRAPE_TAKEN.has(name) && remPausedAt) return `Mogelijk uitgezet door de herlees-rem (laatste ingreep ${datum(remPausedAt)})`;
  return null;
}

const SCRAPE_TAKEN = new Set(["scrape", "scrape-refresh", "stealth-enqueue"]);

// Bewust uit, met de reden uit het implementatieplan (bijgewerkt 8 december 2026)
const BEWUST_UIT: Record<string, string> = {
  "ai-lezer": "Uit tot er een budget op de Gemini-sleutel staat (22 november)",
  "review-lezer": "Uit, besluit Patrick 26 november",
};
