-- Taak T3 (backlog 66, 12 december 2026): negen leesfouten van herlees-portie 4 die parser 51 direct live zette (geen
-- wissen, dus buiten de herlees-rem). Elk veld krijgt een slot in sources.beheer (R61), zodat een volgende lezing er
-- niets overheen zet; zegt de site later iets anders, dan wordt dat een voorstel in de Triage Inbox.
-- Bron per plek: de bewaarde tekst van de lezing van 12 december (private.page_texts); elke update controleert dat het
-- citaat daar staat en dat de foute waarde er nog staat. Verslag: docs/data/herlees-portie-4-2026-12-12.md.
-- Back-up: private.herlees4_correcties_20261212. EENMALIG uitgevoerd op 12 december 2026; niet opnieuw draaien.
-- Terugzetten:
--   update public.places p set season = b.season, open_all_year = b.open_all_year, price_eur = b.price_eur,
--     sources = b.sources from private.herlees4_correcties_20261212 b where p.id = b.id;
-- Let op: dat zet voor de hele plek alle drie de velden en sources terug, ook wat er na 12 december veranderde.
begin;
create table if not exists private.herlees4_correcties_20261212 as
  select id, slug, status, season, open_all_year, price_eur, sources, now() as bewaard_op
    from public.places
   where slug in ('camping-den-tiel-merselo', 'camping-duinoord-nes', 'kindercamping-jan-klaassen-dromenland-braamt',
                  'erfgoed-de-boemerang-meppen', 'camping-waalstrand-gendt', 'elfbergen-oudemirdum',
                  'kaasboerderij-simonehoeve-volendam', 'camping-de-ikeleane-bakkeveen', 'oranjezon-veere');
alter table private.herlees4_correcties_20261212 enable row level security;
revoke all on private.herlees4_correcties_20261212 from anon, authenticated;

create temporary table fix (slug text, veld text, fout jsonb, goed jsonb, citaat text) on commit drop;
insert into fix values
  -- "Openings en aankomsttijden 2027" gaf seizoen 15 maart – 31 oktober en niet het hele jaar open, maar dat is de
  -- camping; voor campers: "het camperveld, is het gehele jaar geopend". Terug naar de stand van vóór de lezing.
  ('camping-den-tiel-merselo', 'open_all_year', 'false', 'true', 'het camperveld, is het gehele jaar geopend'),
  ('camping-den-tiel-merselo', 'season', '"15 maart – 31 oktober"', 'null', 'het camperveld, is het gehele jaar geopend'),
  -- Open hele jaar gelezen terwijl de FAQ zegt dat het park in de winter dicht is
  ('camping-duinoord-nes', 'open_all_year', 'true', 'false', 'het park is gesloten van 1 november t/m 31 maart'),
  -- "24 april t/m 3 mei" is de meivakantie in het rooster van het pretpark; terug naar de waarde van vóór de lezing
  -- (niet zeker: die komt uit hetzelfde rooster, "Ieder weekend vrijdag t/m zondag 3 april t/m 20 september")
  ('kindercamping-jan-klaassen-dromenland-braamt', 'season', '"24 april – 3 mei"', '"3 april – 20 september"', '24 april t/m 3 mei'),
  -- De lezer nam het jaar 2026; de livegang is in 2027
  ('erfgoed-de-boemerang-meppen', 'season', '"3 april – 1 oktober"', '"2 april – 1 oktober"', 'De camping is in 2027 geopend van 2 april tot 1 oktober'),
  -- "Laag(voor)seizoen 02/04 tot 23/04" is een periode van de verhuur; de toeristische plaatsen 2027 lopen van 01-04
  -- ("Seizoensstart … 01-04 tot 22-04") tot 01-10 ("Overnachting vanaf 22-04 tot 01-10")
  ('camping-waalstrand-gendt', 'season', '"2 april – 23 april"', '"1 april – 1 oktober"', 'vanaf 22-04 tot 01-10'),
  -- € 60 is de nachtprijs van de blokhut voor 1 persoon, geen kampeerplek
  ('elfbergen-oudemirdum', 'price_eur', '60', 'null', 'per nacht 1 persoon € 60,00'),
  -- € 7,50 p.p. is een check-in met poffertjes of stroopwafels; overnachten op de camperplaats is gratis
  ('kaasboerderij-simonehoeve-volendam', 'price_eur', '7.5', 'null', 'Overnachten op onze ruime camperparkeerplaats is gratis'),
  -- € 66,53 staat onder "Verblijfsduur Weekend": een prijs voor een weekend, geen nachtprijs
  ('camping-de-ikeleane-bakkeveen', 'price_eur', '66.53', 'null', 'camperplaatsen veld (E) Meer informatie | € 66,53'),
  -- € 22 geldt alleen voor wie met auto of fiets komt en in een klein tentje slaapt
  ('oranjezon-veere', 'price_eur', '22', 'null', 'verblijft u in een klein tentje');

-- Alleen als het citaat in de bewaarde tekst staat en de foute waarde er nog staat
create temporary table doen on commit drop as
  select p.id, f.veld, f.goed
    from fix f join public.places p on p.slug = f.slug
   where exists (select 1 from private.page_texts t where t.place_id = p.id and position(f.citaat in t.text) > 0)
     and to_jsonb(p) -> f.veld = f.fout;

update public.places p set season = d.goed #>> '{}'
  from doen d where d.id = p.id and d.veld = 'season';
update public.places p set open_all_year = (d.goed #>> '{}')::boolean
  from doen d where d.id = p.id and d.veld = 'open_all_year';
update public.places p set price_eur = (d.goed #>> '{}')::numeric
  from doen d where d.id = p.id and d.veld = 'price_eur';
update public.places p
   set sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (
         select jsonb_array_elements_text(coalesce(p.sources -> 'beheer', '[]'::jsonb)) x
         union select d.veld from doen d where d.id = p.id) y))
 where p.id in (select id from doen);
select p.slug, p.status, d.veld, d.goed from doen d join public.places p on p.id = d.id order by 1, 2;
commit;
