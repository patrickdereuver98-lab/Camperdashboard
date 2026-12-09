/**
 * Alle rijen ophalen in pagina's (PostgREST geeft er hooguit 1.000 per verzoek). Met `parallel` > 1 gaan zoveel
 * pagina's tegelijk; daarna de volgende reeks, tot een pagina niet vol is. De volgorde van de rijen blijft die van de
 * offsets. Waarom: op Vercel blijft de in-memory `use cache` niet tussen verzoeken bewaard, dus elke dynamische
 * zoekpagina haalt de ±2.500 plekken opnieuw op. Drie pagina's na elkaar kostten daar ±0,75 s, tegelijk ongeveer één
 * rondgang (taak 8, 9 december 2026).
 */
export async function fetchAllPages<T>(page: (offset: number) => Promise<T[]>, size = 1000, parallel = 1): Promise<T[]> {
  const out: T[] = [];
  const n = Math.max(1, Math.floor(parallel));
  for (let offset = 0; ; offset += size * n) {
    const batch = await Promise.all(Array.from({ length: n }, (_, i) => page(offset + i * size)));
    for (const rows of batch) {
      out.push(...rows);
      if (rows.length < size) return out;
    }
  }
}
