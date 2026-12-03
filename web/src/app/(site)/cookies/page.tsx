import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage, Section } from "@/components/prose";
import { CookieSettingsLink } from "@/components/cookie-banner";

export const metadata: Metadata = { title: "Cookiebeleid", description: "Welke lokale opslag VrijStaan gebruikt, waarvoor en hoe lang." };

const ROWS = [
  ["vrijstaan:toestemming", "Noodzakelijk", "Je keuze over statistieken, met een willekeurig id, de versie van de melding en het tijdstip", "Tot je hem wijzigt of je browsergegevens wist"],
  ["vrijstaan:bewaarde-plekken", "Noodzakelijk", "De plekken waar je een hartje bij zette. Blijft op je toestel", "Tot je ze weghaalt of je browsergegevens wist"],
  ["vrijstaan:bewaard-lijsten", "Noodzakelijk", "Je eigen lijsten binnen Bewaard, met hun naam en plekken. Blijft op je toestel", "Tot je ze weghaalt of je browsergegevens wist"],
  ["vrijstaan:reis", "Noodzakelijk", "Je routes: de plekken op volgorde, eigen punten, nachten en notities", "Tot je hem wist"],
  ["vrijstaan:reis-plekken", "Noodzakelijk", "Een kopie van de gegevens van de plekken in je route, zodat je route ook zonder bereik werkt", "Tot je je reis wist"],
  ["vrijstaan:reisinstellingen", "Noodzakelijk", "Verbruik, brandstofprijs, personen en toeristenbelasting voor de kostenberekening", "Tot je hem wist"],
  ["vrijstaan:reisdatum", "Noodzakelijk", "De vertrekdatum van je reis, als je die invult", "Tot je hem wist"],
  ["vrijstaan:routevoorkeuren", "Noodzakelijk", "Hoe je wilt rijden: vertrektijd, rijtijd per dag, pauzes en wegen die je wilt mijden", "Tot je hem wist"],
  ["vrijstaan:reispunten", "Noodzakelijk", "Het begin- en eindpunt van je reis, bijvoorbeeld je huisadres. Gaat niet mee naar je account", "Tot je hem wist"],
  ["vrijstaan:camper", "Noodzakelijk", "De gegevens van je camper die je zelf invult: naam, maten, brandstof en verbruik", "Tot je ze wist"],
  ["vrijstaan:uitgaven", "Noodzakelijk", "De uitgaven die je onderweg bijhoudt", "Tot je ze weghaalt"],
  ["vrijstaan:samen", "Noodzakelijk", "Welke reis je samen met anderen plant, als je dat doet", "Tot je stopt met samen plannen"],
  ["vrijstaan:gezocht", "Noodzakelijk", "Je laatste zoekopdrachten, zodat je ze met één tik opnieuw kiest", "Tot je ze wist of je browsergegevens wist"],
  ["vrijstaan:bekeken", "Noodzakelijk", "De plekken die je onlangs bekeek", "Tot je ze wist of je browsergegevens wist"],
  ["vrijstaan:plekpuls", "Noodzakelijk", "Je antwoord op de vraag of de vertrektijd van een plek klopt. Blijft op je toestel", "Tot je je browsergegevens wist"],
  ["vrijstaan-review-concept:…", "Noodzakelijk", "Een review die je aan het schrijven bent, per plek, zodat je niets kwijt bent als je eerst inlogt", "Tot je hem verstuurt, of na een week"],
  ["vrijstaan:welkom", "Noodzakelijk", "Dat je de korte uitleg op de startpagina hebt gezien, zodat hij niet terugkomt", "Tot je je browsergegevens wist"],
  ["vrijstaan:tip-beginscherm", "Noodzakelijk", "Dat je de tip om VrijStaan op je beginscherm te zetten hebt weggeklikt", "Tot je je browsergegevens wist"],
  ["vrijstaan:thema", "Noodzakelijk", "Licht of donker, alleen als je met Donkere modus (in het menu Meer of de zon/maan-knop) iets anders koos dan je toestel", "Tot je weer het thema van je toestel kiest of je browsergegevens wist"],
  ["vrijstaan-auth", "Noodzakelijk, alleen als je inlogt", "Je inlogsessie (Supabase), zodat je ingelogd blijft. Tijdens het inloggen staat er kort ook een controlecode bij", "Tot je uitlogt"],
  ["vrijstaan:laatste-zoekopdracht", "Noodzakelijk (sessieopslag)", "Je laatste zoekopdracht met filters, zodat het tabblad Zoeken je daarheen terugbrengt", "Tot je het tabblad sluit"],
  ["vrijstaan:resultaten", "Noodzakelijk (sessieopslag)", "De volgorde van je zoekresultaten, voor Vorige en Volgende op de pagina van een plek", "Tot je het tabblad sluit"],
  ["vrijstaan:getoond", "Noodzakelijk (sessieopslag)", "Hoeveel plekken je had opengeklapt met Toon meer, zodat je terugkomt waar je was", "Tot je het tabblad sluit"],
  ["vrijstaan:dichtbij-keuzes", "Noodzakelijk (sessieopslag)", "Je filters op Dichtbij", "Tot je het tabblad sluit"],
  ["vrijstaan:sessie", "Statistiek, alleen met toestemming (sessieopslag)", "Willekeurig nummer om paginaweergaven binnen één bezoek te tellen", "Tot je het tabblad sluit"],
  ["vrijstaan:bron", "Statistiek, alleen met toestemming (sessieopslag)", "Via welke link van ons je binnenkwam (bron en campagne), als die erin stond", "Tot je het tabblad sluit"],
];

export default function CookiePage() {
  return (
    <ProsePage
      title="Cookiebeleid"
      intro="VrijStaan plaatst geen cookies bij bezoekers en gebruikt geen diensten voor advertenties of tracking. We slaan wel een paar dingen op in je browser. Die staan hieronder."
      updated="1 december 2026"
    >
      <Section title="Wat we opslaan in je browser">
        {/* Mobiel: kaartjes; vanaf sm een tabel */}
        <ul className="space-y-2 sm:hidden">
          {ROWS.map((r) => (
            <li key={r[0]} className="!ml-0 !list-none rounded-lg bg-surface p-3 outline-1 outline-line outline">
              <p className="font-mono text-sm break-all text-ink">{r[0]}</p>
              <dl className="mt-1 space-y-1 text-sm hyphens-auto">
                <div>
                  <dt className="text-muted">Soort</dt>
                  <dd>{r[1]}</dd>
                </div>
                <div>
                  <dt className="text-muted">Doel</dt>
                  <dd>{r[2]}</dd>
                </div>
                <div>
                  <dt className="text-muted">Bewaartermijn</dt>
                  <dd>{r[3]}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-hidden rounded-lg outline-1 outline-line outline sm:block">
          <table className="w-full text-left text-sm hyphens-auto">
            <thead className="bg-sunken">
              <tr>
                {["Naam", "Soort", "Doel", "Bewaartermijn"].map((h) => (
                  <th key={h} className="px-3 py-2 font-semibold text-ink">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {ROWS.map((r) => (
                <tr key={r[0]}>
                  {r.map((c, i) =>
                    i === 0 ? (
                      // Alleen na de dubbele punt of een streepje afbreken, nooit midden in een woord
                      <td key={i} className="px-3 py-2 align-top font-mono text-sm hyphens-none [overflow-wrap:normal] [word-break:keep-all]">
                        {c.split(":").map((part, j) => (
                          <span key={j}>
                            {j > 0 && ":"}
                            {j > 0 && <wbr />}
                            {part}
                          </span>
                        ))}
                      </td>
                    ) : (
                      <td key={i} className="px-3 py-2 align-top">{c}</td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Dit zijn geen cookies, maar lokale opslag (localStorage) en sessieopslag (sessionStorage) in je browser. Voor de wet
          is dat hetzelfde als cookies. Wat hier noodzakelijk heet, is nodig voor iets waar je zelf om vraagt. Het sessienummer
          en de bron voor statistieken maken we pas aan als je daar toestemming voor geeft. Sessieopslag verdwijnt vanzelf als
          je het tabblad sluit.
        </p>
        <p>
          De noodzakelijke opslag blijft op je apparaat. We sturen hem niet naar onze server, behalve je cookiekeuze als bewijs
          en, als je bent ingelogd, je reis, camper en uitgaven, zodat je die op al je apparaten ziet.
        </p>
      </Section>

      <Section title="Offline gebruik">
        <p>
          De site gebruikt een service worker. Die bewaart pagina&apos;s die je hebt bekeken, de gegevens van plekken en
          kaarttegels op je apparaat. Zo werkt VrijStaan ook als je even geen bereik hebt. Dit staat alleen op je eigen
          apparaat. Je wist het door de sitegegevens van vrijstaan.nl in je browser te verwijderen.
        </p>
      </Section>

      <Section title="Statistieken">
        <p>
          Met je toestemming tellen we in onze eigen database welke pagina&apos;s, zoekopdrachten en plekken worden bekeken. We
          slaan daarbij geen IP-adres op, gebruiken geen cookies en delen niets met anderen. We bewaren deze gegevens 13 maanden.
        </p>
        <p>
          Volgens art. 11.7a Telecommunicatiewet mag statistiek met weinig gevolgen voor je privacy soms zonder toestemming. We
          vragen het toch. Je keuze leggen we vast als bewijs, met een willekeurig id, je keuze, de versie van de melding en het
          tijdstip. Dat bewaren we 24 maanden. Meer hierover lees je in de <Link href="/privacy">privacyverklaring</Link>.
        </p>
      </Section>

      <Section title="Externe diensten">
        <p>
          De kaart laadt tegels van OpenFreeMap. Foto&apos;s komen van Wikimedia Commons, uit onze eigen opslag of van de
          website van de plek, meestal verkleind via de beelddienst wsrv.nl. Die servers zien je IP-adres, omdat je browser daar iets ophaalt. Voor zover wij weten plaatsen
          ze geen cookies. De lettertypes staan op onze eigen server. De knop &quot;Route openen&quot; opent de navigatie-app die je kiest, bijvoorbeeld Google Maps.
          Daar gelden de regels van Google.
        </p>
      </Section>

      <Section title="Je keuze wijzigen">
        <p>
          Je wijzigt je keuze net zo makkelijk als je hem gaf: via &quot;Cookie-instellingen&quot; onderaan elke pagina, of
          hieronder.
        </p>
        <CookieSettingsLink className="!font-semibold !text-forest underline" />
      </Section>
    </ProsePage>
  );
}
