import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton } from "@/components/place-ui";
import { formatDate } from "@/lib/format";
import { getStats } from "@/lib/places";
import { filterRobots } from "@/lib/seo-pages";
import { PlacesPreload, Search } from "./search";

// Elke filtercombinatie is een eigen adres: wel volgen, niet indexeren. Zonder parameters gewoon indexeerbaar.
export async function generateMetadata({ searchParams }: PageProps<"/zoeken">): Promise<Metadata> {
  const robots = filterRobots(await searchParams);
  return {
    title: "Camperplaats zoeken",
    description: "Zoek camperplaatsen op plaats, provincie, vertrektijd, voorzieningen en prijs.",
    alternates: { canonical: "/zoeken" },
    ...(robots ? { robots } : {}),
  };
}

export default async function SearchPage({ searchParams }: PageProps<"/zoeken">) {
  const { updatedAt } = await getStats();
  return (
    <>
      <PlacesPreload />
      <Suspense
        fallback={
          <div className="min-h-svh space-y-3 px-3 min-[360px]:px-4 pt-28 sm:px-6 lg:w-[54%]">
            {/* Minstens een schermhoogte: anders staat wat onder de lijst komt (Per provincie, footer) eerst in beeld en schuift
              het weg zodra de lijst binnenkomt (CLS 0,2 tot 0,37 op tablet; ontwerpaudit 1 december 2026) */}
            {[0, 1, 2].map((i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <Search searchParams={searchParams} updated={updatedAt ? formatDate(updatedAt) : undefined} />
      </Suspense>
    </>
  );
}
