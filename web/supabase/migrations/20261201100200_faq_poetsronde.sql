-- Poetsronde 1 december 2026 (plan.md §2 B6): FAQ naast de huidige site gelegd.
-- Publicatieregel (besluit 20 november), lege foto zonder tekening (27 november), icoontjes volgens stijlgids §8,
-- knopnamen uit het woordenboek ("Route openen", "Ja" bij statistieken), account-synchronisatie, de factor
-- "bevestigd zonder vertrektijd" in Aanbevolen, en een nieuwe vraag over account verwijderen (AVG art. 17).
update public.faq set answer = 'Nee. VrijStaan is een gids en neemt geen boekingen aan. Weten we of je kunt reserveren, dan staat dat bij de plek, met de website of het telefoonnummer van de eigenaar.', updated_at = now()
 where id = '585a38cb-f84a-490c-b40a-433083322d9e';

update public.faq set answer = 'Een plek komt pas online als we een manier hebben om contact op te nemen: een website, telefoonnummer, e-mailadres of beheerder. Van de vertrektijd, de openingsperiode, stroom en de prijs moeten we er minstens twee kennen, en de vertrektijd telt dubbel. Weten we de vertrektijd nog niet, dan staat de plek er grijs bij. Mis je een plek, meld hem dan aan via "Plek aanmelden". Wij vullen de gegevens aan.', updated_at = now()
 where id = '62db5f8f-f0ad-4920-b566-54496efb1fdf';

update public.faq set answer = 'We tonen foto''s van Wikimedia Commons, uit onze eigen opslag en van de website van de plek. Op foto''s van Wikimedia en van websites staat klein waar ze vandaan komen. Is er geen foto, dan zie je een rustig vlak met een icoontje van het soort plek. Ben je eigenaar of maker van een foto en wil je dat hij verdwijnt, meld het dan via "Meld inhoud" onderaan de pagina. Dan halen we hem weg.', updated_at = now()
 where id = 'a40eefab-a3c7-4418-bd0e-275910756517';

update public.faq set answer = 'Plekken waarvan iemand van ons op de eigen website heeft nagelezen dat je vertrekt wanneer je wilt, krijgen 10 punten en staan daardoor bovenaan. Daarna krijgt elke plek punten: tot 2 voor hoe volledig de gegevens zijn, tot 1 voor het gemiddelde reviewcijfer (helemaal vanaf 5 reviews), 0,3 voor een foto, en 0,3 als er geen vertrektijd is of 0,15 als je tot 12:00 of later mag blijven. Kies je een bestemming, dan gaan er punten af naarmate een plek verder weg ligt. Plekken die volgens hun seizoen nu dicht zijn, staan altijd onderaan. Niemand kan betalen voor een hogere plek. Je kunt ook sorteren op afstand, laagste prijs of beste score. Meer uitleg staat op de pagina "Reviews en ranking".', updated_at = now()
 where id = '26e2cfe2-5782-42e8-9700-f2e50cc2e0f5';

update public.faq set answer = 'Een groen icoontje betekent dat de voorziening er is. Een grijs icoontje met een rode streep betekent dat hij er niet is. Een lichtgrijs icoontje betekent dat we het nog niet weten. De klok laat de vertrektijd zien. Tik op "Wat betekenen de icoontjes?" voor de uitleg bij alle icoontjes.', updated_at = now()
 where id = '48414827-4ab3-44ea-8ef8-8b2d7df8886a';

update public.faq set answer = 'Zo weinig mogelijk. Zonder account staat je reis alleen op je eigen apparaat. Met een account bewaren we je reis, camper en uitgaven ook bij ons, zodat je ze op al je apparaten ziet. Stuur je een bericht of review, dan bewaren we je naam en e-mailadres, zodat we kunnen reageren. Alles staat in de privacyverklaring.', updated_at = now()
 where id = 'cad84527-a555-4907-b422-79bacce5c78f';

update public.faq set answer = 'Nee, we plaatsen geen cookies bij bezoekers. Je reis, je instellingen en je cookiekeuze staan wel in de lokale opslag van je browser. Kies je bij de vraag over statistieken "Ja", dan tellen we welke pagina''s, zoekopdrachten en plekken worden bekeken. Dat komt in onze eigen database, zonder IP-adres, en we bewaren het 13 maanden. Meer staat in het cookiebeleid.', updated_at = now()
 where id = '9c64a62c-de47-488b-9a35-af0c86370c62';

update public.faq set answer = 'We gebruiken je locatie alleen als je daar zelf om vraagt en je browser het toestaat. Je telefoon rondt je locatie eerst af op ongeveer 1 kilometer. Je precieze locatie verlaat je apparaat dus niet. Onze server stuurt het afgeronde punt en je bestemming naar een routeplanner om de rijtijd uit te rekenen: OpenRouteService (HeiGIT gGmbH, Heidelberg) of routing.openstreetmap.de (FOSSGIS e.V., Duitsland). We gebruiken het alleen daarvoor en zetten het niet in onze database. De knop "Route openen" opent de navigatie-app die je kiest, bijvoorbeeld Google Maps. Daar gelden de regels van die app.', updated_at = now()
 where id = '2b391fdc-ea50-4828-9fdb-dc278664d744';

insert into public.faq (category, position, published, question, answer)
select 'Privacy', 40, true, 'Hoe verwijder ik mijn account?',
       'Log in en ga naar "Mijn account". Tik op "Account verwijderen" en typ VERWIJDEREN ter bevestiging. Je profiel, reis, camper, uitgaven en papieren verdwijnen direct. Reviews en foto''s die online staan blijven staan, zonder je e-mailadres en zonder koppeling aan jou. Wil je ook die weg hebben, mail ons dan.'
 where not exists (select 1 from public.faq where question = 'Hoe verwijder ik mijn account?');
