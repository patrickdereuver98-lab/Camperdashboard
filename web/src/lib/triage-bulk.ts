/**
 * Afwijzen in één keer in de Triage Inbox (backlog 94). Alleen op een klik van de beheerder, nooit automatisch: de
 * beheerder ziet eerst de lijst met telling, vinkt uit wat hij wil houden en bevestigt. Afwijzen verandert de plek niet;
 * de huidige waarde blijft staan. Het advies "afwijzen" komt alleen voor bij een wis-voorstel (lib/triage-advies.mjs).
 */

export const AFWIJZEN = "afwijzen";
/** Notitie in het auditlog bij elk voorstel dat zo is afgewezen */
export const BULK_NOTITIE = "In één keer afgewezen op advies (beheer, backlog 94)";

/** De voorstellen met advies "afwijzen", in de volgorde van de lijst. Eén id per groep (regel en tijd samen). */
export function metAdviesAfwijzen<T extends { id: string }>(rows: T[], adviesVan: (r: T) => { advies: string } | undefined): T[] {
  const gezien = new Set<string>();
  return rows.filter((r) => adviesVan(r)?.advies === AFWIJZEN && !gezien.has(r.id) && gezien.add(r.id));
}

export type Uitkomst = { afgewezen: string[]; fout: { id: string; melding: string } | null };

/**
 * Wijst de voorstellen één voor één af en stopt bij de eerste fout, zodat de beheerder weet waar het misging.
 * `wijsAf` is één aanroep van admin_reject_update; `voortgang` krijgt het aantal dat al klaar is.
 */
export async function wijsAfInReeks(
  ids: string[],
  wijsAf: (id: string) => Promise<string | null>,
  voortgang: (klaar: number) => void = () => {},
): Promise<Uitkomst> {
  const afgewezen: string[] = [];
  for (const id of ids) {
    let melding: string | null;
    try {
      melding = await wijsAf(id);
    } catch (e) {
      melding = e instanceof Error ? e.message : String(e);
    }
    if (melding) return { afgewezen, fout: { id, melding } };
    afgewezen.push(id);
    voortgang(afgewezen.length);
  }
  return { afgewezen, fout: null };
}

/** Zin na afloop: hoeveel er zijn afgewezen, en waar het stopte */
export function uitkomstTekst(u: Uitkomst, totaal: number): string {
  const n = u.afgewezen.length;
  const wat = `${n} ${n === 1 ? "voorstel" : "voorstellen"}`;
  if (!u.fout) return `${wat} afgewezen.`;
  return `${n} van ${totaal} afgewezen. Gestopt bij het volgende voorstel: ${u.fout.melding} Vernieuw de lijst en probeer het opnieuw.`;
}
