-- R75 stap 1 (achterwaarts compatibel): contactgegevens van een plek komen via een eigen functie en een beheerview,
-- zodat stap 2 (20261208170100_contactvelden_dicht.sql) ze voor anon en ingelogde bezoekers uit de tabel kan halen.
-- Veilig om vóór de nieuwe code live te zetten: er verandert niets aan wat bestaande aanroepen zien.

-- 1. Contact van één gepubliceerde plek (telefoon en e-mail die de plekpagina al toont); geen lijst, geen bulk.
create or replace function public.place_contact(p_slug text)
returns table (phone text, email text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.phone, p.email
    from public.places p
   where p.slug = p_slug and p.status = 'published'
   limit 1;
$$;
revoke all on function public.place_contact(text) from public;
grant execute on function public.place_contact(text) to anon, authenticated, service_role;
comment on function public.place_contact(text) is
  'R75: telefoon en e-mail van één gepubliceerde plek, voor de plekpagina. De tabelkolommen zijn dicht voor anon en authenticated.';

-- 2. Beheer leest alle kolommen (ook email, phone, sources, ook concepten) via deze view; alleen voor beheerders.
--    De view draait met de rechten van de eigenaar (bewust): de voorwaarde is_admin() staat in de view zelf.
create or replace view public.places_beheer with (security_barrier = true) as
  select p.*
    from public.places p
   where (select public.is_admin());
-- Alleen lezen: de standaardrechten van Supabase geven authenticated ook insert/update/delete op nieuwe objecten, en een
-- view met eigenaarsrechten slaat de RLS van places over (review R75).
revoke all on public.places_beheer from public, anon, authenticated;
grant select on public.places_beheer to authenticated;
grant all on public.places_beheer to service_role;
comment on view public.places_beheer is
  'R75: alle plekkolommen voor beheer. Leeg voor wie geen beheerder is. Nieuwe kolommen op places komen niet vanzelf mee.';

-- 3. Kaartfunctie: dezelfde rijen, zonder contactvelden en bronnen. Als eigenaar, zodat anon geen leesrecht op die
--    kolommen nodig heeft (stap 2 haalt dat recht weg).
create or replace function public.places_in_bbox(min_lng double precision, min_lat double precision,
                                                 max_lng double precision, max_lat double precision)
returns setof public.places
language sql
stable
security definer
set search_path = ''
as $$
  select (jsonb_populate_record(null::public.places, to_jsonb(p) - 'email' - 'phone' - 'sources')).*
  from public.places p
  where p.status = 'published'
    and p.geom operator(extensions.&&) extensions.st_makeenvelope(min_lng, min_lat, max_lng, max_lat, 4326)
  order by p.slug
  limit 5000;
$$;
revoke all on function public.places_in_bbox(double precision, double precision, double precision, double precision) from public;
grant execute on function public.places_in_bbox(double precision, double precision, double precision, double precision)
  to anon, authenticated, service_role;
