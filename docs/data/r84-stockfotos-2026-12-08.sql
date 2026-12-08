-- R84 (backlog 11, 8 december 2026): stockfoto's uit places.photos en places.image_url halen.
-- Zelfde regex als isStockPhoto in web/src/lib/photos.ts (die de voorkant al filtert en die de pipeline gebruikt, zodat
-- een nieuwe scrape ze niet terugzet). Back-up in private.r84_stockfotos_20261208. Eenmalig; draai niet opnieuw zonder telling.
begin;
create table private.r84_stockfotos_20261208 as
  select id, slug, status, image_url, image_credit, photos, now() as bewaard_op
  from public.places
  where image_url ~* 'unsplash|pexels|pixabay|soloist|shutterstock|istockphoto|gettyimages|depositphotos|adobestock|stock\.adobe|dreamstime|123rf|freepik'
     or photos::text ~* 'unsplash|pexels|pixabay|soloist|shutterstock|istockphoto|gettyimages|depositphotos|adobestock|stock\.adobe|dreamstime|123rf|freepik';

with schoon as (
  select p.id,
    coalesce((select jsonb_agg(e order by o) from jsonb_array_elements(p.photos) with ordinality t(e, o)
              where (e->>'url') !~* 'unsplash|pexels|pixabay|soloist|shutterstock|istockphoto|gettyimages|depositphotos|adobestock|stock\.adobe|dreamstime|123rf|freepik'), '[]'::jsonb) as photos
  from public.places p
  where p.id in (select id from private.r84_stockfotos_20261208)
)
update public.places p
   set photos = s.photos,
       image_url = case
         when p.image_url ~* 'unsplash|pexels|pixabay|soloist|shutterstock|istockphoto|gettyimages|depositphotos|adobestock|stock\.adobe|dreamstime|123rf|freepik'
           then s.photos->0->>'url'
         else p.image_url end
  from schoon s
 where p.id = s.id;
commit;
