import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage, Section } from "@/components/prose";
import { CompanyIdentity } from "@/components/company-identity";
import { COMPANY, company } from "@/lib/company";

export const metadata: Metadata = { title: "Gebruiksvoorwaarden", description: "De voorwaarden voor het gebruik van VrijStaan en voor reviews, foto's en meldingen.", alternates: { canonical: "/voorwaarden" } };

export default function TermsPage() {
  const mail = <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>;
  return (
    <ProsePage title="Gebruiksvoorwaarden" intro="Wat je van VrijStaan mag verwachten en wat wij van jou vragen als je de site gebruikt of iets plaatst." updated="1 december 2026">
      <Section title="1. Wie wij zijn">
        <p>
          <CompanyIdentity />
        </p>
        <ul>
          {COMPANY.kvk && <li>KvK-nummer: {company("kvk")}</li>}
          {COMPANY.vat && <li>Btw-nummer: {company("vat")}</li>}
          {/* Een link in een lijst krijgt een tikvlak van 44 px (stijlgids §5, pagina-ronde 34b) */}
          <li>
            E-mail: <a href={`mailto:${COMPANY.email}`} className="inline-flex min-h-11 items-center">{COMPANY.email}</a>
          </li>
          {COMPANY.phone && <li>Telefoon: {company("phone")}</li>}
        </ul>
        <p>
          Als je VrijStaan gebruikt, ga je akkoord met deze voorwaarden. Plaats je een review, foto of melding, dan gelden ze
          als afspraak tussen jou en ons.
        </p>
      </Section>

      <Section title="2. De dienst">
        <p>
          VrijStaan is een gratis gids voor camperplaatsen in Nederland. We geven informatie. We bemiddelen niet, nemen geen
          boekingen aan en verwerken geen betalingen. Een afspraak over een overnachting maak je altijd rechtstreeks met de
          plek.
        </p>
        <p>
          De gegevens komen uit OpenStreetMap, van de openbare website van de plek en van bezoekers en eigenaren. Prijzen tonen
          we zoals de website van de plek ze noemt: de basisprijs en de extra kosten die erbij staan, zoals toeristenbelasting,
          stroom, per persoon of voor een hond. Bovenaan de pagina van een plek staat wanneer we de gegevens voor het laatst
          hebben bijgewerkt. We doen ons best, maar we kunnen niet garanderen dat alles klopt of nog actueel is. Controleer
          belangrijke dingen bij de plek zelf. Zie ook de <Link href="/disclaimer">disclaimer</Link>.
        </p>
      </Section>

      <Section title="3. Gebruik van de site">
        <p>
          Je mag VrijStaan gebruiken voor jezelf, niet voor commerciële doelen. Je mag de site niet op grote schaal automatisch
          uitlezen, de dienst niet verstoren en de beveiliging niet omzeilen. De kaartgegevens komen van OpenStreetMap
          (© OpenStreetMap-bijdragers, ODbL).
        </p>
      </Section>

      <Section title="3a. Een account">
        <p>
          Je hebt geen account nodig om VrijStaan te gebruiken. Met een account bewaar je je reis op al je apparaten, plan je
          samen met anderen en schrijf je reviews. Een account is voor mensen van 16 jaar of ouder.
        </p>
        <p>
          Je kunt je account altijd zelf verwijderen op <Link href="/account">Mijn account</Link>. Wat er dan gebeurt met je
          gegevens, lees je in de <Link href="/privacy">privacyverklaring</Link>. Houd je je niet aan deze voorwaarden, dan
          kunnen we je account blokkeren of verwijderen. We laten je dan weten waarom.
        </p>
      </Section>

      <Section title="4. Regels voor reviews, foto's en meldingen">
        <ul>
          <li>Schrijf alleen over je eigen ervaring op een plek waar je zelf bent geweest.</li>
          <li>Plaats alleen foto&apos;s die je zelf hebt gemaakt.</li>
          <li>Geen persoonsgegevens van anderen, zoals namen, kentekens of herkenbare mensen op foto&apos;s zonder hun toestemming.</li>
          <li>Geen reclame, links naar eigen bedrijven of reviews in ruil voor een beloning.</li>
          <li>Geen haat, discriminatie, bedreigingen of beledigingen.</li>
          <li>Geen inhoud die in strijd is met de wet of met rechten van anderen, zoals auteursrecht.</li>
          <li>Ben je eigenaar van een plek of werk je er, schrijf dan geen review over die plek of over een concurrent.</li>
          <li>Geef bij drukte en vertrektijden alleen door wat je zelf ziet of weet.</li>
        </ul>
      </Section>

      <Section title="5. Jouw toestemming om je bijdrage te tonen">
        <p>
          Je blijft eigenaar van je review en je foto&apos;s. Door ze te plaatsen geef je ons een niet-exclusieve, wereldwijde en
          kosteloze licentie om ze te tonen op VrijStaan en op de sociale kanalen van VrijStaan, met je opgegeven naam. Je kunt
          deze licentie intrekken door je bijdrage te laten verwijderen. Stuur daarvoor een mail naar {mail}.
        </p>
        <p>
          Je verklaart dat je de foto zelf hebt gemaakt of dat je het recht hebt hem zo te delen, en dat er niemand herkenbaar
          op staat die daar geen toestemming voor gaf. Stelt iemand ons aansprakelijk omdat dat niet klopt, dan ben jij daarvoor
          verantwoordelijk.
        </p>
      </Section>

      <Section title="6. Controle en verwijderen">
        <p>
          Reviews komen pas online nadat iemand van ons ze heeft gelezen. Foto&apos;s komen ook pas online na controle,
          behalve van bezoekers met een account van minstens een dag oud, van wie we al minstens drie foto&apos;s hebben
          goedgekeurd en nooit een hebben afgewezen: die staan direct online. Drukte die je doorgeeft, telt direct mee in het totaal van de laatste 3 uur, zonder je naam.
          Wijzigingen in de gegevens van een plek, zoals een prijs of vertrektijd, controleren we voordat ze op
          de site komen. Daarbij en bij het lezen van mail van eigenaren helpt een AI (Google Gemini) ons met een advies;
          die beslist nooit zelf. Bijdragen die niet aan deze regels voldoen of die illegaal zijn, weigeren of verwijderen we.
          We passen een bijdrage niet aan: we plaatsen hem zoals hij is, of niet. Dat besluit neemt altijd een mens, nooit een
          computer. Hoe we reviews controleren en wat we niet controleren, lees je
          op <Link href="/reviews-en-ranking">Reviews en ranking</Link>.
        </p>
        <p>
          Weigeren of verwijderen we je bijdrage en heb je een e-mailadres opgegeven, dan sturen we je een bericht met de reden:
          om welke regel of wet het gaat, wat we hebben gedaan en hoe je bezwaar maakt (art. 17 Digital Services Act). Ben je
          het er niet mee eens, mail dan naar {mail}. Als het kan, kijkt iemand die niet bij het eerste besluit betrokken was er
          opnieuw naar. Je kunt ook naar de rechter.
        </p>
      </Section>

      <Section title="7. Inhoud melden">
        <p>
          Zie je iets op VrijStaan dat volgens jou illegaal is, inbreuk maakt op je rechten of niet klopt, meld het dan via{" "}
          <Link href="/melden">Meld inhoud</Link>. Je krijgt een bevestiging en we laten je weten wat we met je melding doen.
          We reageren zo snel mogelijk, uiterlijk binnen 5 werkdagen.
        </p>
        <p>
          Ons contactpunt voor gebruikers en autoriteiten (art. 11 en 12 Digital Services Act) is {mail}. Je kunt ons schrijven
          in het Nederlands of het Engels.
        </p>
      </Section>

      <Section title="8. Eigenaren van plekken">
        <p>
          Als eigenaar of beheerder van een plek kun je je vermelding claimen, gegevens laten aanpassen of de plek laten
          verwijderen. Gebruik daarvoor <Link href="/plek-aanmelden?soort=eigenaar">het formulier voor eigenaren</Link> of de
          knop &quot;Gegevens corrigeren of aanvullen&quot; onderaan de pagina van de plek. We verwerken dit meestal binnen twee werkdagen. Op
          foto&apos;s van je eigen website staat klein waar ze vandaan komen. Wil je dat een foto verdwijnt, meld het dan via{" "}
          <Link href="/melden">Meld inhoud</Link>. Dan halen we hem weg.
        </p>
        <p>
          Een review van een bezoeker kun je niet laten verwijderen omdat hij negatief is. Bevat een review volgens jou illegale
          inhoud, of breekt hij de regels uit artikel 4, meld hem dan via <Link href="/melden">Meld inhoud</Link>.
        </p>
      </Section>

      <Section title="9. Volgorde van plekken">
        <p>
          Hoe we de volgorde van zoekresultaten bepalen en wat daarbij meetelt, lees je op{" "}
          <Link href="/reviews-en-ranking">Reviews en ranking</Link>. Niemand kan betalen voor een hogere plek.
        </p>
      </Section>

      <Section title="10. Aansprakelijkheid">
        <p>
          VrijStaan is gratis en geeft informatie zonder garantie. We zijn niet aansprakelijk voor schade door het gebruik van
          die informatie, door bijdragen van anderen, door websites waar we naar linken of doordat de site even niet werkt.
          Dit geldt niet bij opzet of bewuste roekeloosheid van onze kant, en ook niet als de wet dat niet toestaat.
        </p>
      </Section>

      <Section title="11. Wijzigingen">
        <p>
          We kunnen deze voorwaarden aanpassen. Aan de datum bovenaan zie je wanneer dat voor het laatst gebeurde. Voor
          bijdragen die je al hebt geplaatst, gelden de voorwaarden van dat moment, behalve als een wijziging in je voordeel is.
        </p>
      </Section>

      <Section title="12. Toepasselijk recht">
        <p>
          Op deze voorwaarden is Nederlands recht van toepassing. Woon je in een ander EU-land, dan houd je de bescherming die
          het recht van dat land je als consument geeft. Een geschil leggen we voor aan de bevoegde rechter in Nederland, behalve
          als de wet een andere rechter aanwijst.
        </p>
      </Section>
    </ProsePage>
  );
}
