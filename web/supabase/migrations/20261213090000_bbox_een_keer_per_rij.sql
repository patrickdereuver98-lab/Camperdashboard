-- Backlog 83 (T2, 13 december 2026): places_in_bbox liep als anon tegen de statement_timeout van 3 s aan.
--
-- Sinds 20261208170000_plekcontact_apart stond er `select (jsonb_populate_record(...)).*`. Postgres rekent zo'n
-- functie dan één keer uit per uitvoerkolom (67 kolommen), en elke keer opnieuw `to_jsonb` van de hele rij. Gemeten op
-- live voor de kaartuitsnede 4.75,51.75,5.75,52.5 (275 plekken): 4.510 ms en 84.000 buffers. De REST-aanroep van de
-- site kreeg code 57014 (statement timeout) en `/api/places?bbox=` viel terug op de momentopname van 9 december
-- (238 plekken, recent gepubliceerde plekken ontbraken op de kaart).
--
-- Nu met `cross join lateral`: één keer per rij, dezelfde kolommen en dezelfde rijen. Gemeten: 124 ms.
-- Alleen de functie verandert; geen data, geen rechten (create or replace houdt de grants, ze staan hieronder toch
-- nog eens, zodat de herbouw niet afhangt van de vorige migratie).
create or replace function public.places_in_bbox(min_lng double precision, min_lat double precision,
                                                 max_lng double precision, max_lat double precision)
returns setof public.places
language sql
stable
security definer
set search_path = ''
as $$
  select r.*
  from public.places p
  cross join lateral jsonb_populate_record(null::public.places, to_jsonb(p) - 'email' - 'phone' - 'sources') r
  where p.status = 'published'
    and p.geom operator(extensions.&&) extensions.st_makeenvelope(min_lng, min_lat, max_lng, max_lat, 4326)
  order by p.slug
  limit 5000;
$$;
revoke all on function public.places_in_bbox(double precision, double precision, double precision, double precision) from public;
grant execute on function public.places_in_bbox(double precision, double precision, double precision, double precision)
  to anon, authenticated, service_role;
