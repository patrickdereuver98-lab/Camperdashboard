/**
 * A4 (sprintplan, backlog taak 18): termijnen in de support-zone van de beheer-startpagina. Los van React zodat de regels
 * te testen zijn. Nooit een verzonnen termijn: alleen wat de site zelf belooft.
 *
 * De enige vastgelegde termijn is die voor meldingen via Meld inhoud: "We reageren zo snel mogelijk, uiterlijk binnen 5
 * werkdagen" (`/melden` en de voorwaarden §7; PRD: verwijderverzoek van een eigenaar via Meld inhoud). Voor de andere
 * soorten (vragen, reviews, foto's, inzendingen, voorstellen) staat nergens een termijn (open vraag P17 in de backlog);
 * daar tonen we alleen het aantal en de oudste.
 *
 * Werkdagen zijn maandag tot en met vrijdag in Nederlandse tijd. Feestdagen tellen we (nog) mee als werkdag: dat maakt de
 * termijn rond Kerst en Nieuwjaar eerder "te laat", nooit later. Strenger is hier veiliger dan te laat zijn.
 */

const TZ = "Europe/Amsterdam";

/** Werkdagen om te reageren op een melding via Meld inhoud (`/melden`, voorwaarden §7) */
export const MELDING_WERKDAGEN = 5;

/** Statussen van een ticket dat nog open staat (zelfde als de wachtrij `support` in admin_dashboard) */
export const OPEN_TICKET = ["open", "in-behandeling", "wacht-op-klant"] as const;

/** Het onderwerp dat het formulier op /melden meegeeft ("Melding over …: <url>", report-form.tsx) */
export const MELDING_PREFIX = "Melding over ";

/** Komt dit ticket van het formulier Meld inhoud? */
export function isMelding(subject: string | null | undefined): boolean {
  return typeof subject === "string" && subject.startsWith(MELDING_PREFIX);
}

/** Kalenderdatum (jjjj-mm-dd) van een tijdstip in Nederlandse tijd */
export function nlDatum(ms: number): string {
  // en-CA geeft jjjj-mm-dd
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
}

/** Een kalenderdatum plus n dagen (rekent op de datum zelf, los van de tijdzone) */
function plusDagen(datum: string, n: number): Date {
  const d = new Date(`${datum}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d;
}

/**
 * De laatste dag (jjjj-mm-dd, Nederlandse tijd) om te reageren: de n-de werkdag na de dag van binnenkomst. Binnen op
 * maandag → de maandag erna; binnen op zaterdag → de vrijdag erna.
 */
export function uitersteDatum(binnenMs: number, werkdagen = MELDING_WERKDAGEN): string {
  const start = nlDatum(binnenMs);
  let teller = 0;
  let stap = 0;
  let d = plusDagen(start, 0);
  while (teller < werkdagen) {
    stap++;
    d = plusDagen(start, stap);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) teller++;
  }
  return d.toISOString().slice(0, 10);
}

/** Te laat: nog geen antwoord en de uiterste dag is voorbij (in Nederlandse tijd) */
export function isTeLaat(binnenMs: number, nowMs: number, beantwoord: boolean, werkdagen = MELDING_WERKDAGEN): boolean {
  if (beantwoord || !Number.isFinite(binnenMs) || !Number.isFinite(nowMs)) return false;
  return nlDatum(nowMs) > uitersteDatum(binnenMs, werkdagen);
}

export type MeldingTicket = {
  created_at: string;
  subject: string | null;
  status: string;
  ticket_messages?: { author: string; internal: boolean }[] | null;
};

export type MeldingStand = {
  /** Open meldingen via Meld inhoud */
  open: number;
  /** Daarvan zonder antwoord */
  onbeantwoord: number;
  /** Daarvan zonder antwoord en over de termijn */
  teLaat: number;
  /** Binnenkomst van de oudste melding zonder antwoord, of null */
  oudsteOnbeantwoord: string | null;
};

/** Een antwoord aan de melder: een bericht van support dat geen interne notitie is */
export function isBeantwoord(t: MeldingTicket): boolean {
  return (t.ticket_messages ?? []).some((m) => m.author === "support" && !m.internal);
}

/** Stand van de meldingen via Meld inhoud op moment `nowMs`. Andere tickets en gesloten tickets tellen niet mee. */
export function meldingStand(tickets: MeldingTicket[], nowMs: number): MeldingStand {
  const open = tickets.filter((t) => isMelding(t.subject) && (OPEN_TICKET as readonly string[]).includes(t.status));
  const zonder = open.filter((t) => !isBeantwoord(t));
  const oudste = zonder.reduce<string | null>((a, t) => (a === null || Date.parse(t.created_at) < Date.parse(a) ? t.created_at : a), null);
  return {
    open: open.length,
    onbeantwoord: zonder.length,
    teLaat: zonder.filter((t) => isTeLaat(Date.parse(t.created_at), nowMs, false)).length,
    oudsteOnbeantwoord: oudste,
  };
}

/** De soorten in de support-zone, in deze volgorde, met de sleutel van de wachtrij in admin_dashboard */
export const SUPPORT_SOORTEN = [
  { key: "support", label: "Vragen en meldingen", hint: "Support-tickets, ook Meld inhoud", href: "/admin/support", icon: "mail" },
  { key: "inzendingen", label: "Inzendingen", hint: "Nieuwe plekken, correcties en claims", href: "/admin/inzendingen", icon: "plus" },
  { key: "reviews", label: "Reviews", hint: "Wachten op moderatie", href: "/admin/reviews", icon: "star" },
  { key: "fotos", label: "Foto's", hint: "Wachten op moderatie", href: "/admin/fotos", icon: "eye" },
  { key: "triage", label: "Voorstellen", hint: "Wijzigingen van lezers, Google en eigenaren", href: "/admin/mission-control", icon: "inbox" },
] as const;
