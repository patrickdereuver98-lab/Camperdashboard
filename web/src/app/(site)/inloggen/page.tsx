import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Inloggen",
  description: "Log in met Google, Apple, Facebook of je e-mailadres en bewaar je reis op al je apparaten.",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-16 sm:px-6 *:max-w-md">
      <h1 className="font-display text-h1 font-semibold">Inloggen</h1>
      <p className="mt-3 text-lg text-ink-2">Je reis, camper en uitgaven op al je apparaten. Geen wachtwoord nodig.</p>
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
