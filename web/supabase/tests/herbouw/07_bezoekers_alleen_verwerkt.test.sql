-- R77 (20261207090000_bezoekers_alleen_verwerkt): "Volgens n bezoekers" telt alleen verwerkte inzendingen.
\set ON_ERROR_STOP 1
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'bezoeker1-r77@example.nl'),
  ('00000000-0000-0000-0000-0000000000c2', 'bezoeker2-r77@example.nl'),
  ('00000000-0000-0000-0000-0000000000c3', 'bezoeker3-r77@example.nl');

insert into public.places (name, slug, lat, lng, status, status_locked, departure, checkout_until)
values ('Herbouw bezoekers', 'herbouw-bezoekers', 52.5, 5.5, 'published', true, 'vast', '11:00');

insert into public.submissions (kind, place_id, user_id, status, payload)
select 'correctie', p.id, u.id, u.st, '{"onderwerp":"vertrektijd","vertrek":"vast","vertrek_uiterlijk":"11:00"}'::jsonb
  from public.places p
  cross join (values ('00000000-0000-0000-0000-0000000000c1'::uuid, 'verwerkt'),
                     ('00000000-0000-0000-0000-0000000000c2'::uuid, 'nieuw'),
                     ('00000000-0000-0000-0000-0000000000c3'::uuid, 'afgewezen')) as u(id, st)
 where p.slug = 'herbouw-bezoekers';

do $$ declare n int; begin
  select public.departure_visitors((select id from public.places where slug = 'herbouw-bezoekers')) into n;
  assert n = 1, format('alleen de verwerkte inzending telt, nu %s', n);
end $$;

rollback;
select 'bezoekers alleen verwerkt: alle tests geslaagd' as uitkomst;
