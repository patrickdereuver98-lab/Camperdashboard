import type { Metadata } from "next";
import { SavedApp } from "./saved-app";

export const metadata: Metadata = {
  title: "Bewaard",
  description: "De camperplaatsen die je hebt bewaard. Zet ze in je route als je gaat rijden.",
  robots: { index: false },
};

export default function SavedPage() {
  return <SavedApp />;
}
