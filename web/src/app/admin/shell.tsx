"use client";

import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Icon, Logo, type IconName } from "@/components/icons";
import { errorMessage } from "@/lib/supabase-browser";
import { supabaseClient as supabase } from "@/lib/supabase-client";
import { ErrorNote, OverviewProvider, input, primary, useOverview, type Overview } from "./ui";

type NavItem = { href: string; label: string; icon: IconName; count?: (c: Overview["support"]) => number };

const GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Werk",
    items: [
      { href: "/admin", label: "Overzicht", icon: "chart" },
      { href: "/admin/inzendingen", label: "Inzendingen", icon: "plus", count: (c) => c.new_submissions },
      { href: "/admin/reviews", label: "Reviews", icon: "star", count: (c) => c.pending_reviews },
      { href: "/admin/support", label: "Support", icon: "inbox", count: (c) => c.open_tickets },
      { href: "/admin/fotos", label: "Foto's", icon: "eye" },
      { href: "/admin/vertrektijden", label: "Vertrektijden", icon: "clock" },
    ],
  },
  {
    title: "Data",
    items: [
      { href: "/admin/plekken", label: "Plekken", icon: "pin" },
      { href: "/admin/dubbelen", label: "Dubbelen", icon: "map" },
      { href: "/admin/faq", label: "FAQ", icon: "help" },
    ],
  },
  {
    title: "Groei",
    items: [
      { href: "/admin/marketing", label: "Marketing", icon: "share" },
      { href: "/admin/statistieken", label: "Statistieken", icon: "eye" },
    ],
  },
  {
    title: "Systeem",
    items: [
      { href: "/admin/mission-control", label: "Mission Control", icon: "shield" },
      { href: "/admin/logs", label: "Logs", icon: "log", count: (c) => c.errors_24h },
      { href: "/admin/instellingen", label: "Instellingen", icon: "settings" },
    ],
  },
];

type State = "laden" | "uit" | "geen-admin" | "admin" | "herstel" | "fout";

export function AdminShell({ children }: { children: ReactNode }) {
  return <AdminGate>{children}</AdminGate>;
}

function NavList({ isActive, onNavigate }: { isActive: (href: string) => boolean; onNavigate: () => void }) {
  const { overview } = useOverview();
  return (
    <div className="space-y-5">
      {GROUPS.map((g) => (
        <div key={g.title}>
          <p className="mb-1 px-3 text-sm font-semibold text-muted" id={`nav-${g.title}`}>{g.title}</p>
          <ul aria-labelledby={`nav-${g.title}`} className="space-y-0.5">
            {g.items.map((n) => {
              const count = overview && n.count ? n.count(overview.support) : 0;
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    onClick={onNavigate}
                    aria-current={isActive(n.href) ? "page" : undefined}
                    className="flex h-11 items-center gap-3 rounded-lg px-3 font-semibold text-ink-2 hover:bg-sunken aria-[current=page]:bg-forest-tint aria-[current=page]:text-forest"
                  >
                    <Icon name={n.icon} size={20} />
                    <span className="flex-1">{n.label}</span>
                    {count > 0 && (
                      <span className="min-w-6 rounded-full bg-forest px-1.5 text-center text-sm font-semibold tabular-nums text-on-forest">
                        <span className="sr-only">{count} open: </span>
                        <span aria-hidden="true">{count > 99 ? "99+" : count}</span>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function AdminGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>("laden");
  const [session, setSession] = useState<Session | null>(null);
  const [menu, setMenu] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const pathname = usePathname();

  useEffect(() => {
    const sb = supabase();
    async function check(s: Session | null) {
      setSession(s);
      if (!s) return setState("uit");
      // Een netwerk- of serverfout is iets anders dan "geen beheerder": dan tonen we een foutmelding met opnieuw proberen
      // (R32). Ook een verzoek dat helemaal mislukt (geen antwoord) is een fout, geen "geen beheertoegang".
      try {
        const { data, error } = await sb.rpc("is_admin");
        setState(error ? "fout" : data === true ? "admin" : "geen-admin");
      } catch {
        setState("fout");
      }
    }
    void sb.auth.getSession().then(
      ({ data }) => check(data.session),
      () => setState("fout"),
    );
    const { data: sub } = sb.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") return setState("herstel");
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") void check(s);
    });
    return () => sub.subscription.unsubscribe();
  }, [attempt]);

  if (state === "laden") return <p className="px-4 pt-16 text-center text-muted">Beheeromgeving laden…</p>;
  if (state === "fout")
    return (
      <Gate>
        <h1 className="font-display text-2xl font-semibold">Beheer is nu niet bereikbaar</h1>
        <p className="mt-2 text-ink-2">
          We konden niet controleren of je beheerrechten hebt. Controleer je internetverbinding en probeer het opnieuw.
        </p>
        <button
          type="button"
          className={`${primary} mt-6 w-full`}
          onClick={() => {
            setState("laden");
            setAttempt((a) => a + 1);
          }}
        >
          Opnieuw proberen
        </button>
      </Gate>
    );
  if (state === "uit") return <Login />;
  if (state === "herstel") return <NewPassword onDone={() => setState("admin")} />;
  if (state === "geen-admin")
    return (
      <Gate>
        <h1 className="font-display text-2xl font-semibold">Geen beheertoegang</h1>
        <p className="mt-2 text-ink-2">
          Je bent ingelogd als {session?.user.email}, maar dit account heeft geen beheerrechten.
        </p>
        <button className={`${primary} mt-6 w-full`} onClick={() => supabase().auth.signOut()}>
          Uitloggen
        </button>
      </Gate>
    );

  const isActive = (href: string) => (href === "/admin" ? pathname === href : pathname.startsWith(href));
  const nav = (
    <NavList isActive={isActive} onNavigate={() => setMenu(false)} />
  );

  return (
    <OverviewProvider>
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-surface px-4 lg:hidden">
        <button onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label="Menu" className="-ml-2 grid h-11 w-11 place-items-center rounded-lg hover:bg-sunken">
          <Icon name={menu ? "x" : "menu"} size={22} />
        </button>
        <Logo size={28} />
        <span className="font-display font-semibold text-forest">Beheer</span>
        <Link href="/" className="ml-auto text-sm font-semibold text-forest">Naar de site</Link>
      </header>
      {menu && <nav className="max-h-[70dvh] overflow-y-auto border-b border-line bg-surface p-3 lg:hidden" aria-label="Beheermenu">{nav}</nav>}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto border-r border-line bg-surface p-4 lg:flex">
        <Link href="/admin" className="mb-6 flex items-center gap-2.5 px-2">
          <Logo size={30} />
          <span className="font-display text-lg font-semibold text-forest">Beheer</span>
        </Link>
        <nav aria-label="Beheermenu">{nav}</nav>
        <div className="mt-auto pt-6 space-y-2 border-t border-line pt-4 text-sm">
          <p className="truncate px-2 text-muted">{session?.user.email}</p>
          <Link href="/" className="flex h-10 items-center gap-2 rounded-lg px-2 font-semibold hover:bg-sunken">
            <Icon name="external" size={18} /> Naar de site
          </Link>
          <button onClick={() => supabase().auth.signOut()} className="flex h-10 w-full items-center gap-2 rounded-lg px-2 font-semibold hover:bg-sunken">
            <Icon name="logout" size={18} /> Uitloggen
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10">{children}</main>
    </div>
    </OverviewProvider>
  );
}

function Gate({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-sm px-4 pt-14 pb-16">
      <div className="mb-6 flex items-center gap-2.5">
        <Logo />
        <span className="font-display text-xl font-semibold text-forest">VrijStaan beheer</span>
      </div>
      {children}
    </main>
  );
}

function Login() {
  const [mode, setMode] = useState<"inloggen" | "registreren" | "vergeten">("inloggen");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim();
    const password = String(f.get("password") ?? "");
    const redirect = `${location.origin}/admin`;
    setBusy(true);
    setErr(null);
    setNote(null);
    const sb = supabase().auth;
    const res =
      mode === "inloggen"
        ? await sb.signInWithPassword({ email, password })
        : mode === "registreren"
          ? await sb.signUp({ email, password, options: { emailRedirectTo: redirect } })
          : await sb.resetPasswordForEmail(email, { redirectTo: redirect });
    setBusy(false);
    if (res.error) return setErr(res.error.message === "Invalid login credentials" ? "E-mailadres of wachtwoord klopt niet." : errorMessage(res.error));
    if (mode === "registreren") setNote("Account aangemaakt. Bevestig je e-mailadres via de link in je mail en log daarna in.");
    if (mode === "vergeten") setNote("Als dit adres bij ons bekend is, ontvang je een link om een nieuw wachtwoord in te stellen.");
  }

  return (
    <Gate>
      <h1 className="font-display text-2xl font-semibold">
        {mode === "inloggen" ? "Inloggen" : mode === "registreren" ? "Beheeraccount aanmaken" : "Wachtwoord vergeten"}
      </h1>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block">
          <span className="mb-1.5 block font-semibold">E-mailadres</span>
          <input name="email" type="email" required autoComplete="email" className={input} />
        </label>
        {mode !== "vergeten" && (
          <label className="block">
            <span className="mb-1.5 block font-semibold">Wachtwoord</span>
            <input
              name="password"
              type="password"
              required
              minLength={mode === "registreren" ? 10 : 1}
              autoComplete={mode === "registreren" ? "new-password" : "current-password"}
              className={input}
            />
            {mode === "registreren" && <span className="mt-1 block text-sm text-muted">Minimaal 10 tekens.</span>}
          </label>
        )}
        <ErrorNote message={err} />
        {note && <p role="status" className="rounded-lg bg-forest-tint px-4 py-3 font-semibold text-forest">{note}</p>}
        <button disabled={busy} className={`${primary} h-12 w-full`}>
          {busy ? "Bezig…" : mode === "inloggen" ? "Inloggen" : mode === "registreren" ? "Account aanmaken" : "Stuur herstellink"}
        </button>
      </form>
      <div className="mt-6 flex flex-col items-start font-semibold text-forest [&>button]:min-h-11 [&>button]:text-left">
        {mode !== "inloggen" && <button onClick={() => setMode("inloggen")}>Terug naar inloggen</button>}
        {mode === "inloggen" && <button onClick={() => setMode("vergeten")}>Wachtwoord vergeten?</button>}
        {mode === "inloggen" && <button onClick={() => setMode("registreren")}>Nog geen account? Aanmaken met je uitgenodigde e-mailadres</button>}
      </div>
    </Gate>
  );
}

function NewPassword({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const auth = supabase().auth;
    const { error } = await auth.updateUser({ password: String(new FormData(e.currentTarget).get("password")) });
    if (error) {
      setBusy(false);
      return setErr(errorMessage(error));
    }
    // Na een nieuw wachtwoord zijn sessies op andere apparaten niet meer te vertrouwen: die loggen we uit
    await auth.signOut({ scope: "others" });
    setBusy(false);
    onDone();
  }
  return (
    <Gate>
      <h1 className="font-display text-2xl font-semibold">Nieuw wachtwoord</h1>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block">
          <span className="mb-1.5 block font-semibold">Nieuw wachtwoord</span>
          <input name="password" type="password" required minLength={10} autoComplete="new-password" className={input} />
        </label>
        <ErrorNote message={err} />
        <button disabled={busy} className={`${primary} h-12 w-full`}>Opslaan</button>
      </form>
    </Gate>
  );
}
