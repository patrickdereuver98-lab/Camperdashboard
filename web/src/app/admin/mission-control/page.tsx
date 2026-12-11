"use client";

import { useState } from "react";
import { ErrorNote, PageTitle, Segmented, db, useQueueCounts, useQuery } from "../ui";
import { TriageInbox } from "./inbox";
import { Candidates } from "./kandidaten";
import { SystemLogs } from "./logboeken";
import { SystemUpdates } from "./updates";

type Tab = "inbox" | "kandidaten" | "logs" | "updates";

/**
 * Mission Control: Triage Inbox (updates van gebruikers en de AI-lezer met AI-advies), Kandidaten (mogelijke nieuwe
 * plekken uit officiële bekendmakingen), Logboeken (API's, cron, scrapers) en de update-radar (Dependabot). Marketing staat apart op /admin/marketing. Alleen voor rol admin: de database (RLS, has_admin_role) geeft anderen lege lijsten.
 */
export default function MissionControl() {
  const [tab, setTab] = useState<Tab>("inbox");
  const role = useQuery(() => db().rpc("has_admin_role"), []);
  // Alleen Kandidaten: de Triage Inbox groepeert voorstellen per inzending, dus het aantal uit admin_dashboard() wijkt af
  const { counts } = useQueueCounts();
  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <PageTitle
        title="Mission Control"
        intro="Voorstellen van bezoekers en de lezer, mogelijke nieuwe plekken uit bekendmakingen, de logboeken van API's en taken, en updates van pakketten. Alleen voor de rol admin."
      />
      {role.data === false && (
        <ErrorNote message="Alleen accounts met de rol admin zien Mission Control. Je rol is support of gebruiker." />
      )}
      <Segmented
        label="Onderdeel"
        value={tab}
        onChange={setTab}
        options={[
          { value: "inbox", label: "Triage Inbox" },
          { value: "kandidaten", label: "Kandidaten", count: counts.kandidaten },
          { value: "logs", label: "Logboeken" },
          { value: "updates", label: "Updates" },
        ]}
      />
      {tab === "inbox" && <TriageInbox />}
      {tab === "kandidaten" && <Candidates />}
      {tab === "logs" && <SystemLogs />}
      {tab === "updates" && <SystemUpdates />}
    </div>
  );
}
