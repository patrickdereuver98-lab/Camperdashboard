/** Reeks voor het dagdiagram op Beheer > Statistieken. Zuiver, zodat het te testen is. */
export type DayRow = { day: string; page_views: number; sessions: number };
export type DayPoint = { day: string; views: number; sessions: number };

/** YYYY-MM-DD, `delta` dagen verschoven (UTC, dus zonder zomertijd-sprongen) */
export function shiftDay(day: string, delta: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/**
 * Precies `days` opeenvolgende dagen eindigend op de laatste dag uit de data (of `today` als die later is).
 * Een dag zonder rij telt als 0: de database geeft alleen dagen met bezoek terug.
 */
export function daySeries(rows: DayRow[], days: number, today: string): DayPoint[] {
  const byDay = new Map(rows.map((r) => [r.day.slice(0, 10), r]));
  const last = rows.reduce((m, r) => (r.day.slice(0, 10) > m ? r.day.slice(0, 10) : m), today);
  return Array.from({ length: Math.max(0, days) }, (_, i) => {
    const day = shiftDay(last, i - days + 1);
    const r = byDay.get(day);
    return { day, views: Number(r?.page_views ?? 0), sessions: Number(r?.sessions ?? 0) };
  });
}
