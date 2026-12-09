import { Icon } from "@/components/icons";
import { LIVEGANG, lanceerTekst } from "@/lib/admin-kop";
import { REPO_URL } from "@/lib/autopilot";
import lancering from "@/data/lancering.json";
import { Panel, ZoneLink } from "./dashboard-parts";

/**
 * A6 (sprintplan werkstroom A, backlog taak 25): de Lancering-zone van de beheer-startpagina. Alle getallen komen uit
 * src/data/lancering.json, die scripts/lancering-json.mjs bij elke build maakt uit docs/LANCERING.md (tekens per fase)
 * en docs/backlog.md (open besluiten voor Patrick). Niets is hier handgetypt. De stand is die van de docs in deze versie
 * van de site, niet live.
 */

type Fase = { titel: string; periode: string | null; klaar: number; bezig: number; open: number };
type Besluit = { id: string; vraag: string; voor: string | null };
type Lancering = { bron: string[]; ontbreekt: string[]; fout: string | null; fasen: Fase[]; besluiten: Besluit[]; eerst: string[] };

const nf = new Intl.NumberFormat("nl-NL");

export function LanceringZone({ now, data = lancering as Lancering }: { now: number; data?: Lancering }) {
  const { fasen, besluiten, eerst } = data;
  const totaal = fasen.reduce((a, f) => a + f.klaar + f.bezig + f.open, 0);
  const klaar = fasen.reduce((a, f) => a + f.klaar, 0);
  // Eerst de punten die de backlog vooraan zet; zonder zo'n regel de eerste vijf uit de tabel
  const voorop = eerst.length ? eerst.map((id) => besluiten.find((b) => b.id === id)!).filter(Boolean) : besluiten.slice(0, 5);
  const rest = besluiten.length - voorop.length;
  const datum = new Date(`${LIVEGANG}T12:00:00Z`).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Amsterdam" });

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <Panel title="Livegang" className="lg:col-span-7" action={<span className="text-sm text-muted">{datum}</span>}>
        <p className="flex items-center gap-2 px-4 pt-4 font-semibold">
          <Icon name="flag" size={18} className="shrink-0 text-forest" />
          {lanceerTekst(now)}
        </p>
        {fasen.length ? (
          <>
            <p className="px-4 pb-3 text-sm text-muted">
              {nf.format(klaar)} van {nf.format(totaal)} onderdelen klaar volgens het lanceerplan
            </p>
            <ul className="divide-y divide-line border-t border-line">
              {fasen.map((f) => (
                <FaseRij key={f.titel} f={f} />
              ))}
            </ul>
          </>
        ) : (
          <p className="px-4 pb-4 pt-1 text-sm text-muted">
            {data.fout
              ? `Het lanceerplan is niet te lezen: ${data.fout}.`
              : `Geen voortgang gevonden in ${data.ontbreekt.length ? data.ontbreekt.join(" en ") : "het lanceerplan"}.`}{" "}
            De bouw maakt de zone uit de docs; controleer het bestand en draai <code className="font-mono">npm run lancering</code> in{" "}
            <code className="font-mono">web</code>.
          </p>
        )}
        <ul className="divide-y divide-line border-t border-line">
          <ZoneLink href={`${REPO_URL}/blob/main/docs/LANCERING.md`} label="Lanceerplan" hint="Voorwaarden en voortgang per fase" extern />
        </ul>
      </Panel>

      <Panel title="Wacht op jou" className="lg:col-span-5" action={<span className="text-sm text-muted">{nf.format(besluiten.length)} open</span>}>
        {besluiten.length ? (
          <>
            <p className="px-4 pt-3 text-sm text-muted">{eerst.length ? "Deze houden de livegang of de bouwers op:" : "De eerste uit de backlog:"}</p>
            <ul className="divide-y divide-line">
              {voorop.map((b) => (
                <li key={b.id} className="flex items-start gap-3 px-4 py-2.5">
                  <span className="mt-0.5 w-11 shrink-0 rounded-sm bg-sunken text-center font-mono text-sm font-semibold">{b.id}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words">{b.vraag}</span>
                    {b.voor && <span className="block text-sm text-muted">{/^na /i.test(b.voor) ? `Nodig na ${b.voor.slice(3)}` : `Nodig vóór ${b.voor}`}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="flex items-center gap-2 px-4 py-8 text-muted">
            <Icon name="check" size={18} className="text-forest" />
            {data.ontbreekt.includes("docs/backlog.md") ? "Backlog niet gevonden: geen besluiten te tonen." : "Geen open besluiten in de backlog."}
          </p>
        )}
        <ul className="divide-y divide-line border-t border-line">
          <ZoneLink
            href={`${REPO_URL}/blob/main/docs/backlog.md`}
            label="Besluiten en taken"
            hint={rest > 0 ? `Nog ${nf.format(rest)} ${rest === 1 ? "besluit" : "besluiten"} en de taken van de bouwers` : "Wat de bouwers oppakken"}
            extern
          />
        </ul>
      </Panel>
    </div>
  );
}

/** Eén fase: titel, periode, een balk (klaar, bezig, open) en dezelfde getallen als tekst voor wie de balk niet ziet */
function FaseRij({ f }: { f: Fase }) {
  const n = f.klaar + f.bezig + f.open;
  const deel = (x: number) => `${(100 * x) / n}%`;
  const tekst = [f.klaar && `${f.klaar} klaar`, f.bezig && `${f.bezig} bezig`, f.open && `${f.open} open`].filter(Boolean).join(" · ");
  return (
    <li data-fase className="px-4 py-2.5">
      <span className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="min-w-0 font-semibold">{f.titel}</span>
        <span className="text-sm tabular-nums text-ink-2">{tekst}</span>
      </span>
      {f.periode && <span className="block text-sm text-muted">{f.periode}</span>}
      <span aria-hidden="true" className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-sunken">
        <span className="bg-forest" style={{ width: deel(f.klaar) }} />
        <span className="bg-lake" style={{ width: deel(f.bezig) }} />
      </span>
    </li>
  );
}
