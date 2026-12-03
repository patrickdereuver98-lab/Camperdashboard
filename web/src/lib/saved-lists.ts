// Eigen lijsten binnen Bewaard (zoals verlanglijstjes bij een webwinkel): "Zeeland in mei", "Met de kleinkinderen".
// Besluit Patrick, 3 december 2026. Een lijst is een deel van Bewaard: wie een plek in een lijst zet, bewaart hem ook;
// wie een plek niet meer bewaart, haalt hem uit elke lijst. Alleen op dit toestel, net als Bewaard. Los van React,
// zodat het te testen is; `store.ts` maakt er een hook van.

export type SavedList = { id: string; name: string; slugs: string[] };
export type SavedLists = { v: 1; lists: SavedList[] };

export const MAX_LISTS = 30;
export const MAX_LIST_NAME = 40;
const MAX_SLUGS = 500;

export const EMPTY_LISTS: SavedLists = { v: 1, lists: [] };

const isSlug = (s: unknown): s is string => typeof s === "string" && s.length > 0 && s.length <= 120;

/** Naam opschonen: spaties samen, hoogstens 40 tekens. Leeg = geen geldige naam. */
export function cleanListName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, MAX_LIST_NAME).trim();
}

/** Wat er in de opslag staat terug naar lijsten; ongeldige delen vallen weg, de rest blijft */
export function decodeLists(stored: unknown): SavedLists | undefined {
  if (!stored || typeof stored !== "object" || (stored as { v?: unknown }).v !== 1) return undefined;
  const raw = (stored as { lists?: unknown }).lists;
  if (!Array.isArray(raw)) return undefined;
  const lists: SavedList[] = [];
  for (const l of raw) {
    if (!l || typeof l !== "object") continue;
    const { id, name, slugs } = l as Partial<SavedList>;
    const clean = typeof name === "string" ? cleanListName(name) : "";
    if (typeof id !== "string" || !id || !clean || lists.some((x) => x.id === id)) continue;
    const s = Array.isArray(slugs) ? [...new Set(slugs.filter(isSlug))].slice(0, MAX_SLUGS) : [];
    lists.push({ id, name: clean, slugs: s });
    if (lists.length >= MAX_LISTS) break;
  }
  return { v: 1, lists };
}

export const nameTaken = (all: SavedLists, name: string, exceptId?: string) =>
  all.lists.some((l) => l.id !== exceptId && l.name.toLocaleLowerCase("nl") === cleanListName(name).toLocaleLowerCase("nl"));

export type ListError = "leeg" | "bestaat" | "vol";

/**
 * Nieuwe lijst, eventueel meteen met een plek erin. Geeft de nieuwe stand en de sleutel van de lijst, of een fout:
 * lege naam, naam bestaat al (hoofdletters tellen niet), of al 30 lijsten.
 */
export function createList(all: SavedLists, name: string, id: string, slug?: string): { next: SavedLists; id: string } | { error: ListError } {
  const clean = cleanListName(name);
  if (!clean) return { error: "leeg" };
  if (nameTaken(all, clean)) return { error: "bestaat" };
  if (all.lists.length >= MAX_LISTS) return { error: "vol" };
  return { next: { v: 1, lists: [...all.lists, { id, name: clean, slugs: slug ? [slug] : [] }] }, id };
}

export function renameList(all: SavedLists, id: string, name: string): SavedLists | { error: ListError } {
  const clean = cleanListName(name);
  if (!clean) return { error: "leeg" };
  if (nameTaken(all, clean, id)) return { error: "bestaat" };
  return { v: 1, lists: all.lists.map((l) => (l.id === id ? { ...l, name: clean } : l)) };
}

/** Lijst weg; de plekken blijven bewaard */
export function deleteList(all: SavedLists, id: string): SavedLists {
  return { v: 1, lists: all.lists.filter((l) => l.id !== id) };
}

/** Plek in of uit één lijst (nieuwste vooraan) */
export function toggleInList(all: SavedLists, id: string, slug: string): SavedLists {
  return {
    v: 1,
    lists: all.lists.map((l) =>
      l.id !== id ? l : { ...l, slugs: l.slugs.includes(slug) ? l.slugs.filter((s) => s !== slug) : [slug, ...l.slugs].slice(0, MAX_SLUGS) },
    ),
  };
}

/** Plek uit elke lijst (bij "Niet meer bewaren") */
export function removeEverywhere(all: SavedLists, slug: string): SavedLists {
  if (!all.lists.some((l) => l.slugs.includes(slug))) return all;
  return { v: 1, lists: all.lists.map((l) => ({ ...l, slugs: l.slugs.filter((s) => s !== slug) })) };
}

/** In welke lijsten staat deze plek */
export const listsWith = (all: SavedLists, slug: string) => all.lists.filter((l) => l.slugs.includes(slug)).map((l) => l.id);

/** Korte, unieke sleutel voor een nieuwe lijst */
export function newListId(): string {
  return `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
