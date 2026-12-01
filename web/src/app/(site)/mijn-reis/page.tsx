import type { Metadata } from "next";
import { Suspense } from "react";
import { TripApp } from "./trip-app";

export const metadata: Metadata = {
  title: "Mijn reis",
  description: "Je bewaarde camperplaatsen op volgorde, met echte rijtijden en een kostenoverzicht.",
  alternates: { canonical: "/mijn-reis" },
};

export default function TripPage() {
  return (
    <Suspense
      fallback={
        <>
          {/* Kop voor schermlezers en zoekmachines tot de reis uit je browser is geladen */}
          <h1 className="sr-only">Mijn reis</h1>
          <p className="px-6 pt-12 text-center text-muted">Je reis laden…</p>
        </>
      }
    >
      <TripApp />
    </Suspense>
  );
}
