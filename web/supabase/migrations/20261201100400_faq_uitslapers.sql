-- Zonder vertrektijd is opgegaan in Uitslapers (besluit Patrick, 1 december 2026, README 149).
update public.faq
   set question = 'Wat betekenen "Uitslapers" en "Overige plekken"?',
       answer = 'De plekken staan in twee groepen. Bij "Uitslapers" hoef je niet vroeg weg: de website van de plek zegt dat je vertrekt wanneer je wilt, dat je per 24 uur betaalt vanaf je aankomst, of dat je pas om 12:00 of later weg hoeft. Bij elke plek staat welke van de drie het is. Onder "Overige plekken" vertrek je om 11:00 of 11:30, eerder dan 11:00, of weten we de vertrektijd nog niet. Tijden voor chalets, verhuur of de receptie tellen niet mee. Staat er iets tegenstrijdigs op de website, dan laten we het leeg. Regels kunnen veranderen, bijvoorbeeld in het hoogseizoen. Twijfel je, vraag het dan even na bij de plek.',
       updated_at = now()
 where id = '01d29991-4058-48ac-9c2a-0960f3014a78';
