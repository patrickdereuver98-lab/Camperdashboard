import type { Metadata } from "next";
import { Suspense } from "react";
import { TripApp } from "./trip-app";
import { TripSkeleton } from "@/components/place-ui";
import { TRIP_PLACES_SCRIPT } from "@/lib/places-by-slug";

export const metadata: Metadata = {
  title: "Route",
  description: "Je route langs camperplaatsen, op volgorde, met echte rijtijden en een kostenoverzicht.",
  alternates: { canonical: "/mijn-reis" },
};

export default function TripPage() {
  return (
    <>
      {/* De plekken van je reis al ophalen terwijl de code laadt (taak 7); in het statische deel, zie lib/places-by-slug.ts */}
      <script dangerouslySetInnerHTML={{ __html: TRIP_PLACES_SCRIPT }} />
      <Suspense
        fallback={
          <>
            {/* Kop voor schermlezers en zoekmachines tot de reis uit je browser is geladen */}
            <h1 className="sr-only">Route</h1>
            <TripSkeleton />
          </>
        }
      >
        <TripApp />
      </Suspense>
    </>
  );
}
