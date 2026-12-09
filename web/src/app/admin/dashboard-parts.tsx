/** Bouwstenen van de beheer-startpagina (paneel, statusstip, "x geleden"), gedeeld door page.tsx en de zones.
 * Een paneel staat altijd in een zone (h2), dus de paneelkop is een h3 (A1). */

export { ago } from "@/lib/admin-status";

export function Panel({ title, action, children, className = "" }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`flex min-w-0 flex-col rounded-lg border border-line bg-surface ${className}`}>
      <header className="flex min-h-12 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-2">
        <h3 className="font-display text-h3 font-semibold">{title}</h3>
        {action}
      </header>
      <div className="min-w-0 flex-1">{children}</div>
    </section>
  );
}

export function Dot({ tone }: { tone: "ok" | "warn" | "bad" | "off" | "busy" }) {
  const c = { ok: "bg-forest", warn: "bg-ember", bad: "bg-alert", off: "bg-line", busy: "bg-lake" }[tone];
  return <span aria-hidden="true" className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${c}`} />;
}
