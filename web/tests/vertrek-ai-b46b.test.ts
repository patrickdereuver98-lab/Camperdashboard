// Backlog 46b (12 december 2026): vertrektijden die de AI-lezer op 21 november uit een aankomst-, huur-, tarief- of
// stiltezin voorstelde en die toen zijn aanvaard. Elke zin hieronder staat letterlijk op de site van de plek
// (private.page_texts, gelezen op 12 december); verslag: docs/data/vertrek-ai-citaten-2026-12-12.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { condense, departureTimeProblem, verifyAnswer } from "../supabase/functions/pipeline/ai";

const page = (lines: string[]) => condense([{ url: "https://plek.nl/", html: lines.map((l) => `<p>${l}</p>`).join("") }]);
const voorstel = (lines: string[], quote: string, tijd: string) =>
  verifyAnswer({ vertrekregel: "vast", vertrektijd: tijd, vertrek_citaat: quote }, page(lines));

const FOUT: [string, string[], string, string][] = [
  ["Strandcamping Groede: kort verblijf", ["Op de dag van vertrek kunt u tot 12:00 uur op uw kampeerplaats blijven.", "Camperplaats kort verblijf: beschikbaar van 19:00 tot 10:00 uur, voor maximaal 16 uur tegen een voordelig tarief."], "beschikbaar van 19:00 tot 10:00 uur, voor maximaal 16 uur tegen een voordelig tarief.", "10:00"],
  ["Westerwolde: nachtrust", ["Tussen 22.00 uur en 08.00 uur dient men op de camping stilte in acht te nemen en liever geen gebruik te maken van uw auto, motor of bromfiets."], "Tussen 22.00 uur en 08.00 uur dient men op de camping stilte in acht te nemen en liever geen gebruik te maken van uw auto, motor of bromfiets.", "08:00"],
  ["Het Vogelbos: begin van het tijdvak", ["Check-in : | 14:00", "Check-out : | 08:00 - 11:00"], "Check-out : | 08:00 - 11:00", "08:00"],
  ["Biesboschhoeve: alleen op zondag", ["Aankomst op de camping dagelijks vanaf 10.00 uur tot uiterlijk 20.00 uur.", "Vertrektijd op zondag voor 12.00 uur."], "Vertrektijd op zondag voor 12.00 uur.", "12:00"],
  ["Akkertien: 'vanaf' is aankomst", ["Hoe laat moeten we op de dag van vertrek weer weg?", "Bij een kampeerplaats is dit vanaf 13.15 uur, heb je een accommodatie gehuurd dan is dit vanaf 15.00 uur."], "Bij een kampeerplaats is dit vanaf 13.15 uur", "13:15"],
  ["Wilhelminahoeve: plek blijft gereserveerd", ["Wij accepteren cash geld, maar bedenk wel dat een kampeerplek vaak maar tot een uur of 13.00 is gereserveerd en Vol=Vol!"], "een kampeerplek vaak maar tot een uur of 13.00 is gereserveerd", "13:00"],
  ["Stadspark Groningen: de poort", ["Vrijdag om 12 uur gaat onze poort open, deze sluit om zondag 12 uur."], "Vrijdag om 12 uur gaat onze poort open, deze sluit om zondag 12 uur", "12:00"],
  ["Loosterstee: camperplek met hottub", ["Aankomsttijd voor camperplek met hottub: 14.00 uur, vertrek 11.00 uur.", "Op de dag van vertrek dient u uiterlijk om 17.00 uur de staanplaats te hebben verlaten."], "Aankomsttijd voor camperplek met hottub: 14.00 uur, vertrek 11.00 uur.", "11:00"],
  ["Entourage: begin van het tijdvak", ["Vertrek tussen 10.00 - 12.00 uur."], "Vertrek tussen 10.00 - 12.00 uur.", "10:00"],
  ["De Pallegarste: luxe plaats", ["Kampeerplaats met Privé sanitair (Luxe): voor 10:00 uur"], "Kampeerplaats met Privé sanitair (Luxe): voor 10:00 uur", "10:00"],
];

for (const [naam, lines, quote, tijd] of FOUT) {
  test(`46b weigert: ${naam}`, () => {
    const v = voorstel(lines, quote, tijd);
    assert.deepEqual(v.proposals, [], v.rejected.join("; "));
    assert.ok(v.rejected.some((r) => r.startsWith("vertrek:")));
  });
}

// Goede citaten uit dezelfde ronde (de AI-waarde klopt met de site): die moeten blijven doorkomen
const GOED: [string, string][] = [
  ["Aankomst vanaf 13.30 / Vertrek voor 11.00.", "11:00"],
  ["Voor kampeerplaatsen (ook met privé sanitair) is dit om 12.00 uur", "12:00"],
  ["Op de dag dat u vertrekt, is dat tussen 8.00 en 12.00 uur", "12:00"],
  ["Overnachting (van 12:00 tot 11:00) voor 2 personen met auto en caravan/tent of camper", "11:00"],
  ["U kunt bij ons verblijven vanaf 17:00 uur tot 10:00 uur de volgende ochtend.", "10:00"],
  ["Inchecken is mogelijk vanaf 13.00 uur en uitchecken dient voor 11.30 uur plaats te vinden.", "11:30"],
  ["Je dient vóór 12.00 uur van de plaats te vertrekken.", "12:00"],
  ["Uitrijden kan tot 12 uur.", "12:00"],
  ["U bent vanaf 12 uur welkom en dient op de laatste dag vóór 12 uur vertrokken te zijn.", "12:00"],
  ["De plaats is vanaf 12 uur 's middags tot de volgende dag 12 uur voor u beschikbaar.", "12:00"],
  ["Aankomsttijd kamperen vanaf 13:00 uur en vertrektijd uiterlijk 13:00 uur.", "13:00"],
  ["Vertrek tussen 10.00 - 12.00 uur.", "12:00"],
  ["Bij de receptie kunt u tot 11.00 uur uitchecken.", "11:00"],
  ["Uitchecken om 11 uur, van 1 april tot 1 oktober.", "11:00"],
  ["Uitchecken om 11 uur tot 1 oktober.", "11:00"],
];

test("46b laat goede vertrekzinnen door", () => {
  for (const [quote, tijd] of GOED) {
    assert.equal(departureTimeProblem(quote.toLowerCase(), tijd), null, quote);
  }
  const v = voorstel(["Aankomst vanaf 13.30 / Vertrek voor 11.00."], "Aankomst vanaf 13.30 / Vertrek voor 11.00.", "11:00");
  assert.deepEqual(v.proposals.map((p) => [p.field, p.value]), [["departure", "vast"], ["checkout_until", "11:00"]]);
});
