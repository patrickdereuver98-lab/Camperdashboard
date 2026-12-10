// Gedeelde vormen van het plekkenscherm in beheer (de lijst, de editor en de reviewregels).

export type Row = {
  id: string;
  slug: string;
  name: string;
  town: string | null;
  province: string | null;
  kind: string;
  completeness: number;
  status: "draft" | "published" | "hidden";
  status_locked: boolean;
  website: string | null;
  departure: string | null;
  updated_at: string;
};

export type Full = Row & Record<string, unknown>;
export type ReviewRow = { place_id: string; reden: string; name: string; town: string | null };
