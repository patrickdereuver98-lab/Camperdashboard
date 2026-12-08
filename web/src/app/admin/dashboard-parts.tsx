/** Bouwstenen van de beheer-startpagina (paneel, statusstip, "x geleden"), gedeeld door page.tsx en de zones. */

/** "3 min geleden", "2 uur geleden", "4 dagen geleden" */
export function ago(ts: string | null, now: number): string {
  if (!ts) return "nooit";
  const s = Math.max(0, (now - new Date(ts).getTime()) / 1000);
  if (s < 90) return "zojuist";
  if (s < 3600) return `${Math.round(s / 60)} min geleden`;
  if (s < 86400 * 2) return `${Math.round(s / 3600)} uur geleden`;
  return `${Math.round(s / 86400)} dagen geleden`;
}

export function Panel({ title, action, children, className = "" }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`flex min-w-0 flex-col rounded-lg border border-line bg-surface ${className}`}>
      <header className="flex min-h-12 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-2">
        <h2 className="font-display text-h3 font-semibold">{title}</h2>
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
