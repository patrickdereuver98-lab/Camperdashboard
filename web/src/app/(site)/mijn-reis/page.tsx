import type { Metadata } from "next";
import { Suspense } from "react";
import { TripApp } from "./trip-app";
import { TripSkeleton } from "@/components/place-ui";

export const metadata: Metadata = {
  title: "Route",
  description: "Je route langs camperplaatsen, op volgorde, met echte rijtijden en een kostenoverzicht.",
  alternates: { canonical: "/mijn-reis" },
};

export default function TripPage() {
  return (
    <Suspense
      fallback={
        <>
          {/* Kop voor schermlezers en zoekmachines tot de reis uit je browser is geladen */}
          <h1 className="sr-only">Route</h1>
<<<<<<< HEAD
          <TripSkeleton />
=======
          <p className="px-6 pt-12 text-center text-muted">Je reis laden…</p>
>>>>>>> origin/main
        </>
      }
    >
      <TripApp />
    </Suspense>
  );
}
