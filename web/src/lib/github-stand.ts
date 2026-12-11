/**
 * A5: momentopname van GitHub in de Updates-zone. Typen en regels los van React, zodat ze te testen zijn. Bron:
 * public.admin_github_stand() (migratie 20261211140000_github_stand), gevuld door web/scripts/github-stand.mjs.
 */

export type GithubPull = {
  nummer: number;
  titel: string;
  branch: string | null;
  basis: string | null;
  concept: boolean;
  dependabot: boolean;
  aangemaakt: string;
  ci: "groen" | "rood" | "bezig" | "geen" | null;
  checks: { groen: number; rood: number; bezig: number } | null;
  mergeable: string | null;
  toegevoegd: number | null;
  verwijderd: number | null;
};
export type GithubDeploy = { omgeving: string; sha: string; at: string; stand: string | null };
export type GithubStand = {
  pulls: GithubPull[] | null;
  deploys: GithubDeploy[] | null;
  dependabot: { meldingen: { open: number; kritiek: number; hoog: number; middel: number; laag: number } | null; reden: string | null } | null;
  fouten: { bron: string; reden: string }[];
};
export type GithubStandData = { generated_at: string; opgehaald_at: string | null; stand: GithubStand | null };

/** De bewaker schrijft elk uur; na drie uur zonder nieuwe momentopname is de stand oud en toont de zone hem grijs. */
export const OUD_NA_MIN = 180;
/** De bewaker merget geen PR boven dit aantal gewijzigde regels (toegevoegd plus verwijderd). */
export const GRENS_REGELS = 800;

/** "bijgewerkt 12 minuten geleden" en of de momentopname oud is, op moment `now` (ms). */
export function standLeeftijd(opgehaald: string, now: number): { tekst: string; oud: boolean } {
  const min = Math.max(0, Math.floor((now - new Date(opgehaald).getTime()) / 60000));
  const u = Math.floor(min / 60);
  const d = Math.floor(u / 24);
  const tekst =
    min < 1 ? "zojuist" : min < 60 ? `${min} ${min === 1 ? "minuut" : "minuten"}` : u < 48 ? `${u} uur` : `${d} dagen`;
  return { tekst: min < 1 ? "bijgewerkt zojuist" : `bijgewerkt ${tekst} geleden`, oud: min > OUD_NA_MIN };
}

/** Gewijzigde regels van een PR, of null als GitHub ze niet gaf */
export function regels(p: Pick<GithubPull, "toegevoegd" | "verwijderd">): number | null {
  return p.toegevoegd === null || p.verwijderd === null ? null : p.toegevoegd + p.verwijderd;
}

export const CI_LABEL: Record<string, { label: string; tone: "ok" | "warn" | "bad" | "busy" | "off" }> = {
  groen: { label: "CI groen", tone: "ok" },
  rood: { label: "CI rood", tone: "bad" },
  bezig: { label: "CI bezig", tone: "busy" },
  geen: { label: "Geen CI", tone: "off" },
};

/** mergeable_state van GitHub in gewone woorden; onbekende waarden letterlijk */
export const MERGE_LABEL: Record<string, string> = {
  clean: "kan gemerged worden",
  unstable: "kan gemerged worden, niet alle checks groen",
  dirty: "conflict met de basis",
  behind: "loopt achter op de basis",
  blocked: "geblokkeerd door regels",
  draft: "concept",
  has_hooks: "kan gemerged worden",
  unknown: "merge-stand nog onbekend",
};
